import { Injectable } from '@nestjs/common';
import { PlusAddressingEmailObserverService } from './plus-addressing-email-observer.service.ts';
import { InjectRepository } from '@nestjs/typeorm';
import { TrackedFlight } from './entities/tracked-flight.entity.ts';
import { Between, DataSource, IsNull, Repository } from 'typeorm';
import { PlusAddressingEmailParsingService } from './plus-addresing-email-parsing.service.ts';
import {
  FlightUpdateEmail,
  FlightUpdateEmailSchema,
} from './flight-update-email.schema.ts';
import { FlightUpdateSubscription } from './entities/flight-update-subscription.entity.ts';
import { Subscriber } from './entities/subscriber.entity.ts';
import { FlightPriceUpdate } from './entities/flight-price-update.entity.ts';
import { DateTime } from 'luxon';
import { ProcessedEmail } from './entities/processed-email.entity.ts';
import { EmailSyncResponseDTO } from './dto/email-sync.dto.ts';
import {
  EmailFlightsResponseDTO,
  FlightResponse,
} from './dto/email-flights.dto.ts';

// TODO: A lot of business logic and long functions
// TODO: findByOrFail

@Injectable()
export class PlusAdressingEmailService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly observer: PlusAddressingEmailObserverService,
    private readonly parser: PlusAddressingEmailParsingService,
  ) {}

  async syncWithGmail(plusAddressingAliasId: string) {
    const messagesToBeProcessed = await this.observer.checkForNewMail(
      plusAddressingAliasId,
    );

    const results: EmailSyncResponseDTO = {
      new: 0,
      processed: 0,
      failed: 0,
    };

    for (const message of messagesToBeProcessed) {
      try {
        const outcome = await this.processMessage(
          plusAddressingAliasId,
          message.id!,
        );
        results.processed++;
        if (outcome === 'new') results.new++;
      } catch (error) {
        results.failed++;
        console.error(`Failed to process message ${message.id}`, error);
      }
    }

    return results;
  }

  /**
   * Fetches the latest price information on the flights tracked by the user identified by
   * the given plus addressing email alias id.
   * @param plusAddressingAliasId
   */
  async getFlightUpdates(
    plusAddressingAliasId: string,
  ): Promise<EmailFlightsResponseDTO> {
    const response: EmailFlightsResponseDTO = {
      flights: [],
    };

    const subscriber: Subscriber | null = await this.dataSource
      .getRepository(Subscriber)
      .findOneBy({
        id: plusAddressingAliasId,
      });

    if (!subscriber) {
      throw new Error(
        `Could not find subscriber identified by alias ${plusAddressingAliasId}`,
      );
    }

    const flightSubscriptions: FlightUpdateSubscription[] =
      await this.dataSource.getRepository(FlightUpdateSubscription).find({
        where: { subscriber: { id: subscriber.id } },
        relations: { flight: true },
      });

    console.log(flightSubscriptions);

    if (!flightSubscriptions) {
      console.log('No subscriptions found!')
    }

    // Subscriber cannot exist without having a tracked flight
    // (currently tracking or past tracking)

    // TODO: Promise.all
    for (const subscription of flightSubscriptions) {
      // Fetch latest data on flight
      const latestUpdate = await this.dataSource
        .getRepository(FlightPriceUpdate)
        .findOne({
          where: {
            flight: { id: subscription.flight.id },
          },
          order: {
            priceLastUpdatedAt: 'DESC',
          },
        });

      response.flights.push({
        originCityIataCode: subscription.flight.originCityIataCode,
        destinationCityIataCode: subscription.flight.destinationCityIataCode,
        departureTime: subscription.flight.departureTime,
        arrivalTime: subscription.flight.arrivalTime,
        departureDate: subscription.flight.departureDate,
        returnDate: subscription.flight.returnDate ?? undefined,
        currencyCode: latestUpdate?.currencyCode!,
        price: latestUpdate?.newPrice!,
        flightOperator: subscription.flight.flightOperator,
        flightOperatorLogoImageUrl:
          subscription.flight.flightOperatorLogoImageUrl,
        priceLastUpdatedDateTime:
          latestUpdate?.priceLastUpdatedAt.toISOString()!,
      } as FlightResponse);
    }

    return response;
  }

  async processMessage(
    plusAddressingAliasId: string,
    messageId: string,
  ): Promise<'new' | 'existing'> {
    const content: FlightUpdateEmail | void =
      await this.parser.getMessageData(messageId);

    if (!content) {
      throw new Error(
        `Payload of message ${messageId} sent to ${plusAddressingAliasId} is empty.`,
      );
    }

    const flightRepository = this.dataSource.getRepository(TrackedFlight);

    const flight = await flightRepository.findOneBy({
      originCityIataCode: content.originCityIataCode,
      destinationCityIataCode: content.destinationCityIataCode,
      departureDate: content.departureDate,
      returnDate: content.returnDate ?? IsNull(),
      departureTime: content.departureTime,
      arrivalTime: content.arrivalTime,
      flightOperator: content.flightOperator,
      passengers: content.passengers,
    });

    if (!flight) {
      await this.recordFirstEmailReceived(
        plusAddressingAliasId,
        messageId,
        content,
      );
      return 'new';
    }

    const flightPriceUpdateRepository =
      this.dataSource.getRepository(FlightPriceUpdate);

    // Find an existing flight price update received by another user at most one hour ago
    const recordedUpdate = await flightPriceUpdateRepository.findOneBy({
      flight: { id: flight.id },
      currencyCode: content.currencyCode,
      oldPrice: content.oldPrice,
      newPrice: content.newPrice,
      priceLastUpdatedAt: Between(
        DateTime.fromISO(content.priceLastUpdatedDateTime)
          .minus({ hour: 1 })
          .toJSDate(),
        DateTime.fromISO(content.priceLastUpdatedDateTime).toJSDate(),
      ),
    });

    if (!recordedUpdate) {
      await this.recordFlightPriceUpdate(
        plusAddressingAliasId,
        flight,
        content,
        messageId,
      );
      return 'new';
    }

    // Otherwise, the flight update is already recorded
    await this.dataSource
      .getRepository(ProcessedEmail)
      .create({ id: messageId });

    return 'existing';
  }

  async recordFirstEmailReceived(
    plusAddressingAliasId: string,
    messageId: string,
    update: FlightUpdateEmail,
  ) {
    await this.dataSource.transaction(async (manager) => {
      // Check if subscriber is new or already in the system
      let subscriber = await manager.getRepository(Subscriber).findOneBy({
        id: plusAddressingAliasId,
      });

      if (!subscriber) {
        subscriber = manager.create(Subscriber, {
          id: plusAddressingAliasId,
        });
        await manager.save(Subscriber, subscriber);
      }

      // Create tracked flight entity
      const flight = manager.create(TrackedFlight, {
        originCityIataCode: update.originCityIataCode,
        destinationCityIataCode: update.destinationCityIataCode,
        departureDate: update.departureDate,
        returnDate: update.returnDate,
        departureTime: update.departureTime,
        arrivalTime: update.arrivalTime,
        flightOperator: update.flightOperator,
        flightOperatorLogoImageUrl: update.flightOperatorLogoImageUrl,
        passengers: update.passengers,
      });
      await manager.save(TrackedFlight, flight);

      // Create flight subscription entity
      const flightUpdateSubscription = manager.create(
        FlightUpdateSubscription,
        {
          flight,
          subscriber,
        },
      );
      console.log('Created subscription entry', subscriber, 'to', flight);
      await manager.save(FlightUpdateSubscription, flightUpdateSubscription);

      // Create flight price update entity
      const flightPriceUpdate = manager.create(FlightPriceUpdate, {
        flight,
        currencyCode: update.currencyCode,
        newPrice: update.newPrice,
        oldPrice: update.oldPrice,
        priceLastUpdatedAt: new Date(update.priceLastUpdatedDateTime),
      });
      await manager.save(FlightPriceUpdate, flightPriceUpdate);

      // Create processed email entity
      const processedEmail = manager.create(ProcessedEmail, {
        id: messageId,
      });
      await manager.save(ProcessedEmail, processedEmail);
    });
  }

  async recordFlightPriceUpdate(
    plusAddressingAliasId,
    flight: TrackedFlight,
    update: FlightUpdateEmail,
    messageId: string,
  ) {
    await this.dataSource.transaction(async (manager) => {
      const subscriber = (await manager.findOneBy(Subscriber, {
        id: plusAddressingAliasId,
      }))!;

      console.log('subscriber:', subscriber);

      // Create flight subscription entity if it does not exist
      const subscriberIsSubscribed = await manager.existsBy(
        FlightUpdateSubscription,
        {
          subscriber: { id: plusAddressingAliasId },
          flight: { id: flight.id },
        },
      );
      console.log(subscriberIsSubscribed);

      if (!subscriberIsSubscribed) {
        console.log('Subscriber is not subscribed, creating subscription entry');
        const subscription = manager.create(FlightUpdateSubscription, {
          subscriber,
          flight,
        });
        await manager.save(FlightUpdateSubscription, subscription);
      }

      // Create flight price update entity
      const flightPriceUpdate = manager.create(FlightPriceUpdate, {
        flight,
        currencyCode: update.currencyCode,
        newPrice: update.newPrice,
        oldPrice: update.oldPrice,
        priceLastUpdatedAt: new Date(update.priceLastUpdatedDateTime),
      });
      await manager.save(FlightPriceUpdate, flightPriceUpdate);

      // Create processed email entity
      const processedEmail = manager.create(ProcessedEmail, {
        id: messageId,
      });
      await manager.save(ProcessedEmail, processedEmail);
    });
  }
}
