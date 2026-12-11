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
    const getHtmlParts = async (
      part: gmail_v1.Schema$MessagePart,
      htmlParts: { data: string; transferEncoding?: string }[] = [],
    ): Promise<{ data: string; transferEncoding?: string }[]> => {
      const mimeType = part.mimeType?.split(';', 1)[0].trim().toLowerCase();
      if (mimeType === 'text/html') {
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
          htmlParts.push({ data, transferEncoding });
        }
      }

      for (const child of part.parts ?? []) {
        await getHtmlParts(child, htmlParts);
      }

      return htmlParts;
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

    const htmlParts = await getHtmlParts(payload);
    if (htmlParts.length === 0) {
      throw new Error(
        `Message ${messageId} contains no readable HTML part. MIME structure: ${JSON.stringify(describeMimeStructure(payload))}`,
      );
    }

    const htmlBody = htmlParts
      .map(({ data, transferEncoding }) => {
        const decoded = Buffer.from(data, 'base64url');
        return (
          transferEncoding === 'quoted-printable'
            ? decodeQuotedPrintable(decoded)
            : decoded
        ).toString('utf8');
      })
      .join('');

    const $ = cheerio.load(htmlBody);
    if (!this.findPricesUpdatedText($) && internalDate) {
      this.logger.warn(
        `Message ${messageId} has no "Prices updated" timestamp; using Gmail's received time.`,
      );
    }

    return FlightUpdateEmailSchema.parse(
      this.parseFlightUpdateEmail($, internalDate),
    );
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
    const bodyText = this.normalizeSpaces($('body').text());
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

    for (const year of [referenceDate.year, referenceDate.year + 1]) {
      const parsed = DateTime.fromFormat(
        `${normalizedText} ${year}`,
        'ccc, LLL d yyyy',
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

    throw new Error(
      `Could not parse upcoming travel date ${text} relative to ${referenceDate.toISODate()}`,
    );
  }
}
