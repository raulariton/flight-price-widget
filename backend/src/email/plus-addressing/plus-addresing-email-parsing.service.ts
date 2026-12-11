import { createHash } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FlightPriceUpdate } from './entities/flight-price-update.entity.ts';
import { Repository } from 'typeorm';
import { GmailClientService } from './gmail-api/gmail-client.service.ts';
import { gmail_v1 } from 'googleapis';
import * as cheerio from 'cheerio';
import { z } from 'zod';
import {
  FlightUpdateEmail,
  FlightUpdateEmailSchema,
} from './flight-update-email.schema.ts';
import { DateTime } from 'luxon';
import parseCurrency from 'parsecurrency';

const localeConfig = {
  locale: 'en',
  to: 'to',
  at: 'at',
  pricesUpdated: 'Prices updated',
};

const GOOGLE_FLIGHTS_LOGO_URL =
  'https://www.gstatic.com/travel-booking/2x/google_flights_logo_28dp.png';

type EncodedTextPart = {
  mimeType: 'text/html' | 'text/plain';
  data: string;
  transferEncoding?: string;
  bodySize?: number | null;
};

function decodeQuotedPrintable(input: Buffer): Buffer {
  const output: number[] = [];

  for (let index = 0; index < input.length; index += 1) {
    const byte = input[index];
    if (byte !== 0x3d) {
      output.push(byte);
      continue;
    }

    if (input[index + 1] === 0x0d && input[index + 2] === 0x0a) {
      index += 2;
      continue;
    }
    if (input[index + 1] === 0x0a) {
      index += 1;
      continue;
    }

    const hex = input.subarray(index + 1, index + 3).toString('ascii');
    if (!/^[\da-f]{2}$/i.test(hex)) {
      throw new Error('Invalid quoted-printable email body.');
    }

    output.push(Number.parseInt(hex, 16));
    index += 2;
  }

  return Buffer.from(output);
}

@Injectable()
export class PlusAddressingEmailParsingService {
  private readonly logger = new Logger(PlusAddressingEmailParsingService.name);

  constructor(
    private readonly gmailClient: GmailClientService,
    @InjectRepository(FlightPriceUpdate)
    private mailRepository: Repository<FlightPriceUpdate>,
  ) {}

  private baseEmail: string = process.env.BASE_EMAIL as string;

  /**
   * Fetches the complete contents
   * of a Google email using the given messageId and parses into
   * a FlightUpdateEmail object.
   * @param messageId
   * @returns
   */
  async getMessageData(messageId: string): Promise<void | FlightUpdateEmail> {
    const {
      data: { internalDate, payload },
    } = await this.gmailClient.gmail.users.messages.get({
      userId: `${this.baseEmail}`,
      id: messageId,
      format: 'full',
    });

    if (!payload) {
      return;
    }

    // Recursive extraction
    const getTextParts = async (
      part: gmail_v1.Schema$MessagePart,
      textParts: EncodedTextPart[] = [],
    ): Promise<EncodedTextPart[]> => {
      const mimeType = part.mimeType?.split(';', 1)[0].trim().toLowerCase();
      if (mimeType === 'text/html' || mimeType === 'text/plain') {
        let data = part.body?.data;
        if (!data && part.body?.attachmentId) {
          const attachment =
            await this.gmailClient.gmail.users.messages.attachments.get({
              userId: this.baseEmail,
              messageId,
              id: part.body.attachmentId,
            });
          data = attachment.data.data;
        }

        const transferEncoding = part.headers
          ?.find(
            (header) =>
              header.name?.toLowerCase() === 'content-transfer-encoding',
          )
          ?.value?.trim()
          .toLowerCase();
        if (data) {
          textParts.push({
            mimeType,
            data,
            transferEncoding,
            bodySize: part.body?.size,
          });
        }
      }

      for (const child of part.parts ?? []) {
        await getTextParts(child, textParts);
      }

      return textParts;
    };

    function describeMimeStructure(part: gmail_v1.Schema$MessagePart): {
      mimeType: string | null;
      bodyDataLength: number;
      attachmentIdPresent: boolean;
      bodySize: number | null;
      childPartsCount: number;
    }[] {
      const details = [
        {
          mimeType: part.mimeType ?? null,
          bodyDataLength: part.body?.data?.length ?? 0,
          attachmentIdPresent: Boolean(part.body?.attachmentId),
          bodySize: part.body?.size ?? null,
          childPartsCount: part.parts?.length ?? 0,
        },
      ];

      for (const child of part.parts ?? []) {
        details.push(...describeMimeStructure(child));
      }

      return details;
    }

    const textParts = await getTextParts(payload);
    if (textParts.length === 0) {
      throw new Error(
        `Message ${messageId} contains no readable text part. MIME structure: ${JSON.stringify(describeMimeStructure(payload))}`,
      );
    }

    const decodedParts = textParts.map(
      ({ mimeType, data, transferEncoding, bodySize }) => {
        const decoded = Buffer.from(data, 'base64url');
        const content =
          transferEncoding === 'quoted-printable'
            ? decodeQuotedPrintable(decoded)
            : decoded;
        return {
          mimeType,
          transferEncoding,
          encodedDataLength: data.length,
          decodedByteLength: content.length,
          gmailReportedSize: bodySize,
          text: content.toString('utf8'),
        };
      },
    );
    if (process.env.EMAIL_BODY_DEBUG_MESSAGE_ID === messageId) {
      this.logger.warn(
        `[EMAIL_BODY_DEBUG] ${JSON.stringify({
          messageId,
          internalDate,
          parts: decodedParts.map(
            ({
              mimeType,
              transferEncoding,
              encodedDataLength,
              decodedByteLength,
              gmailReportedSize,
              text,
            }) => ({
              mimeType,
              transferEncoding,
              encodedDataLength,
              decodedByteLength,
              gmailReportedSize,
              text,
            }),
          ),
        })}`,
      );
    }

    const htmlBody = decodedParts
      .filter(({ mimeType }) => mimeType === 'text/html')
      .map(({ text }) => text)
      .join('');
    const plainTextBody = decodedParts
      .filter(({ mimeType }) => mimeType === 'text/plain')
      .map(({ text }) => text)
      .join('\n');

    let htmlParsingError: unknown;
    let htmlParsingFailed = false;
    if (htmlBody) {
      const $ = cheerio.load(htmlBody);
      if (!this.findPricesUpdatedText($) && internalDate) {
        this.logger.warn(
          `Message ${messageId} has no "Prices updated" timestamp; using Gmail's received time.`,
        );
      }

      try {
        return FlightUpdateEmailSchema.parse(
          this.parseFlightUpdateEmail($, internalDate),
        );
      } catch (error) {
        if (!plainTextBody.trim()) {
          throw error;
        }

        htmlParsingError = error;
        htmlParsingFailed = true;
        this.logger.warn(
          `Could not parse the HTML body of message ${messageId}; trying its plain-text body: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    if (plainTextBody.trim()) {
      if (!this.findPricesUpdatedTextInText(plainTextBody) && internalDate) {
        this.logger.warn(
          `Message ${messageId} has no "Prices updated" timestamp; using Gmail's received time.`,
        );
      }

      try {
        return this.parsePlainTextFlightUpdateEmail(
          plainTextBody,
          internalDate,
        );
      } catch (error) {
        if (htmlParsingFailed) {
          throw new AggregateError(
            [htmlParsingError, error],
            `Could not parse the HTML or plain-text body of message ${messageId}.`,
          );
        }

        throw error;
      }
    }

    throw new Error(`Message ${messageId} has an empty readable text part.`);
  }

  parseFlightUpdateEmail(
    $: cheerio.CheerioAPI,
    internalDate?: string | null,
  ): z.infer<typeof FlightUpdateEmailSchema> {
    // "Prices updated October 22, 2026 at 05:44 GMT" -> reference for missing years
    const pricesUpdatedText = this.findPricesUpdatedText($);
    const priceLastUpdatedDate = pricesUpdatedText
      ? this.parseWithFormat(
          pricesUpdatedText,
          `'${localeConfig.pricesUpdated}' DDD '${localeConfig.at}' HH:mm 'GMT'`,
        )
      : this.parseInternalDate(internalDate);
    const priceLastUpdatedDateTime = priceLastUpdatedDate.toISO();
    // TODO:

    const destinationEl = $('div.origin-destination-wrapper').first();
    const titleEl = destinationEl.length
      ? destinationEl
      : $('div[style*="font-weight:700"]').first();
    const summaryRow = titleEl.closest('tr');
    const summaryDivs = titleEl.parent().children('div');

    const [originCityFullLocalized, destinationCityFullLocalized] = titleEl
      .text()
      .split(new RegExp(`\\s+${localeConfig.to}\\s+`, 'i'))
      .map((s) => s.trim());

    const datesText =
      summaryRow.find('.simple-dates-wrapper').first().text() ||
      summaryDivs.eq(1).text();
    const [departureFormatted, returnFormatted] = datesText
      .split(/[–-]/)
      .map((s) => s.trim());
    if (!departureFormatted) {
      const diagnostics = {
        receivedDate: priceLastUpdatedDate.toISODate(),
        bodyTextLength: this.normalizeSpaces($('body').text()).length,
        destinationWrappers: $('div.origin-destination-wrapper').length,
        dateWrappers: $('.simple-dates-wrapper').length,
        dateWrappersInSummary: summaryRow.find('.simple-dates-wrapper').length,
        marketRows: $('tr.travelReengagementTemplatesFlightsBaseMarket').length,
        legacyTitleCandidates: $('div[style*="font-weight:700"]').length,
        airlineLogoImages: $('img[src*="airline_logos"]').length,
      };
      throw new Error(
        `Could not find departure date in Google Flights summary: ${JSON.stringify(diagnostics)}`,
      );
    }

    const departureDate = this.parseTravelDate(
      departureFormatted,
      priceLastUpdatedDate,
    ).toISODate();
    const returnDate = returnFormatted
      ? this.parseTravelDate(returnFormatted, priceLastUpdatedDate).toISODate()
      : undefined;

    const passengerText =
      summaryRow.find('.filters-wrapper').first().text() ||
      summaryDivs.eq(2).text();
    const passengers = Number(/(\d+)\s+adults?/i.exec(passengerText)?.[1] ?? 1);

    // First flight row in the table
    const logoEl = $('img[src*="airline_logos"]').first();

    const flightRow = logoEl.closest('tr');
    const details = flightRow.find('td').eq(2);
    const newPriceText =
      flightRow
        .find('td.price-change-wrapper span[style*="font-weight:700"]')
        .first()
        .text() ||
      summaryRow.find('span[style*="font-weight:700"]').first().text();
    const newPrice = parseCurrency(this.normalizeSpaces(newPriceText));
    const currencyCode =
      newPrice.currency || (newPrice.symbol === '€' ? 'EUR' : undefined);
    if (!currencyCode) {
      throw new Error(`Could not determine currency for price ${newPriceText}`);
    }

    const oldPriceText =
      this.normalizeSpaces(
        flightRow.find('[style*="line-through"]').first().text(),
      ) ||
      this.normalizeSpaces(
        summaryRow.find('[style*="line-through"]').first().text(),
      );
    const oldPrice = oldPriceText ? parseCurrency(oldPriceText) : undefined;

    const [departureTime, arrivalTime] = details
      .find('div')
      .first()
      .text()
      .split('–')
      .map((text) =>
        this.parseWithFormat(text, `h:mm a`).toISOTime({
          includeOffset: false,
          suppressMilliseconds: true,
        }),
      );
    const [flightOperator, , route] = details
      .find('span')
      .map((_, el) => $(el).text().replace(/·/g, '').trim())
      .get();
    const [originCityIataCode, destinationCityIataCode] = (route ?? '').split(
      /[–-]/,
    );

    return FlightUpdateEmailSchema.parse({
      originCityFullLocalized,
      originCityIataCode,
      destinationCityFullLocalized,
      destinationCityIataCode,
      departureTime,
      arrivalTime,
      departureDate,
      returnDate,
      passengers,
      currencyCode,
      newPrice: newPrice.value,
      oldPrice: oldPrice?.value,
      flightOperator,
      flightOperatorLogoImageUrl: logoEl.attr('src'),
      priceLastUpdatedDateTime: priceLastUpdatedDateTime,
    });
  }

  private parsePlainTextFlightUpdateEmail(
    text: string,
    internalDate?: string | null,
  ): z.infer<typeof FlightUpdateEmailSchema> {
    const lines = text
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((line) => this.normalizeSpaces(line))
      .filter(Boolean);
    const pricesUpdatedText = this.findPricesUpdatedTextInText(text);
    const priceLastUpdatedDate = pricesUpdatedText
      ? this.parseWithFormat(
          pricesUpdatedText,
          `'${localeConfig.pricesUpdated}' DDD '${localeConfig.at}' HH:mm 'GMT'`,
        )
      : this.parseInternalDate(internalDate);

    const routeIndex = lines.findIndex(
      (line) =>
        /\s+to\s+/i.test(line) &&
        !/^(?:from|date|subject|to):\s*/i.test(line) &&
        !/^fwd?:\s*/i.test(line),
    );
    const [originCityFullLocalized, destinationCityFullLocalized] = (
      lines[routeIndex] ?? ''
    )
      .split(/\s+to\s+/i)
      .map((value) => value.trim());
    if (
      routeIndex < 0 ||
      !originCityFullLocalized ||
      !destinationCityFullLocalized
    ) {
      throw new Error('Could not find route in plain-text flight email.');
    }

    const weekday = '(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),?\\s+)?';
    const month =
      '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
    const monthDay = `${weekday}${month}\\.?\\s+\\d{1,2}`;
    const travelDatePattern = new RegExp(
      `(${monthDay})(?:\\s*[\\u2013\\u2014-]\\s*(${monthDay}))?`,
      'i',
    );
    const textAfterRoute = this.normalizeSpaces(
      lines.slice(routeIndex + 1).join(' '),
    );
    const travelDates = textAfterRoute.match(travelDatePattern);
    if (!travelDates) {
      const monthDayCandidates =
        textAfterRoute.match(new RegExp(`${month}\\.?\\s+\\d{1,2}`, 'gi')) ??
        [];
      const diagnostic = {
        plainTextBytes: Buffer.byteLength(text, 'utf8'),
        plainTextSha256: createHash('sha256')
          .update(text, 'utf8')
          .digest('hex'),
        textAfterRouteBytes: Buffer.byteLength(textAfterRoute, 'utf8'),
        monthDayCandidates,
      };
      throw new Error(
        `Could not find travel dates in plain-text flight email. Diagnostics: ${JSON.stringify(diagnostic)}`,
      );
    }

    const departureDate = this.parseTravelDate(
      travelDates[1],
      priceLastUpdatedDate,
    ).toISODate();
    const returnDate = travelDates[2]
      ? this.parseTravelDate(travelDates[2], priceLastUpdatedDate).toISODate()
      : undefined;
    const passengerLine = lines
      .slice(routeIndex + 1)
      .find((line) => /(\d+)\s+adults?/i.test(line));
    const passengers = Number(
      /(\d+)\s+adults?/i.exec(passengerLine ?? '')?.[1] ?? 1,
    );

    const trackedFlightIndex = lines.findIndex((line) =>
      /^Your tracked flight$/i.test(line),
    );
    if (trackedFlightIndex < 0) {
      throw new Error('Could not find tracked flight in plain-text email.');
    }

    const trackedFlightLines = lines.slice(trackedFlightIndex + 1);
    const timesLine = trackedFlightLines.find((line) =>
      /^\d{1,2}:\d{2}\s*[AP]M\s*[–—-]\s*\d{1,2}:\d{2}\s*[AP]M$/i.test(line),
    );
    const times = timesLine?.match(
      /^(\d{1,2}:\d{2}\s*[AP]M)\s*[–—-]\s*(\d{1,2}:\d{2}\s*[AP]M)$/i,
    );
    if (!times) {
      throw new Error('Could not find flight times in plain-text email.');
    }

    const detailsLine = trackedFlightLines.find((line) =>
      /[A-Z]{3}\s*[–—-]\s*[A-Z]{3}/.test(line),
    );
    const route = detailsLine?.match(/([A-Z]{3})\s*[–—-]\s*([A-Z]{3})/);
    const flightOperator = detailsLine
      ?.split(/[·•]/)
      .map((part) => part.trim())
      .filter(Boolean)[0];
    if (!route || !flightOperator) {
      throw new Error(
        'Could not find airline and airport codes in plain-text email.',
      );
    }

    const priceLine = trackedFlightLines.find((line) =>
      /[€$£¥₹]\s*\d/.test(line),
    );
    const priceTexts = priceLine?.match(/[€$£¥₹]\s*\d[\d,.]*/g) ?? [];
    if (priceTexts.length === 0) {
      throw new Error('Could not find flight price in plain-text email.');
    }

    const newPrice = parseCurrency(priceTexts[0]);
    const oldPrice = priceTexts[1] ? parseCurrency(priceTexts[1]) : undefined;
    const currencyCode =
      newPrice.currency || (newPrice.symbol === '€' ? 'EUR' : undefined);
    if (!currencyCode) {
      throw new Error(
        `Could not determine currency for price ${priceTexts[0]}`,
      );
    }

    const parseTime = (time: string) =>
      this.parseWithFormat(time, 'h:mm a').toISOTime({
        includeOffset: false,
        suppressMilliseconds: true,
      });

    return FlightUpdateEmailSchema.parse({
      originCityFullLocalized,
      originCityIataCode: route[1],
      destinationCityFullLocalized,
      destinationCityIataCode: route[2],
      departureTime: parseTime(times[1]),
      arrivalTime: parseTime(times[2]),
      departureDate,
      returnDate,
      passengers,
      currencyCode,
      newPrice: newPrice.value,
      oldPrice: oldPrice?.value,
      flightOperator,
      // Plain-text email parts don't include carrier logo URLs.
      flightOperatorLogoImageUrl: GOOGLE_FLIGHTS_LOGO_URL,
      priceLastUpdatedDateTime: priceLastUpdatedDate.toISO(),
    });
  }

  /**
   * Removes invisible unicode spaces from strings
   */
  private normalizeSpaces(text: string) {
    return text.replace(/[\s\u00a0\u202f]+/g, ' ').trim();
  }

  private parseWithFormat(text: string, format: string) {
    const parsed = DateTime.fromFormat(this.normalizeSpaces(text), format, {
      locale: localeConfig.locale,
      zone: 'UTC',
    });

    if (!parsed.isValid) {
      throw new Error(`Could not parse ${text}`);
    }

    return parsed;
  }

  private findPricesUpdatedText($: cheerio.CheerioAPI): string {
    return this.findPricesUpdatedTextInText($('body').text());
  }

  private findPricesUpdatedTextInText(text: string): string {
    const bodyText = this.normalizeSpaces(text);
    return (
      bodyText.match(/Prices updated\s+.+?\s+at\s+\d{1,2}:\d{2}\s+GMT/i)?.[0] ??
      ''
    );
  }

  private parseInternalDate(internalDate?: string | null): DateTime {
    const timestamp = Number(internalDate);
    if (!Number.isFinite(timestamp) || timestamp <= 0) {
      throw new Error(
        'Email has no parseable "Prices updated" timestamp or Gmail received time.',
      );
    }

    return DateTime.fromMillis(timestamp, { zone: 'UTC' });
  }

  private parseTravelDate(text: string, referenceDate: DateTime): DateTime {
    const normalizedText = this.normalizeSpaces(text);
    const formats = normalizedText.includes(',')
      ? ['ccc, LLL d yyyy', 'ccc, LLLL d yyyy']
      : ['LLL d yyyy', 'LLLL d yyyy'];

    for (const year of [referenceDate.year, referenceDate.year + 1]) {
      for (const format of formats) {
        const parsed = DateTime.fromFormat(
          `${normalizedText} ${year}`,
          format,
          {
            locale: localeConfig.locale,
            zone: 'UTC',
          },
        );

        if (
          parsed.isValid &&
          parsed.startOf('day').toMillis() >=
            referenceDate.startOf('day').toMillis()
        ) {
          return parsed;
        }
      }
    }

    throw new Error(
      `Could not parse upcoming travel date ${text} relative to ${referenceDate.toISODate()}`,
    );
  }
}
