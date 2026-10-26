import { Module } from '@nestjs/common';
import { EmailController } from './plus-addressing-email.controller.ts';
import { PlusAddressingEmailGenerationService } from './plus-addressing-email-generation.service.ts';
import { PlusAddressingEmailObserverService } from './plus-addressing-email-observer.service.ts';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FlightPriceUpdate } from './entities/flight-price-update.entity.ts';
import { GmailApiModule } from './gmail-api/gmail-api.module.ts';
import { PlusAddressingEmailParsingService } from './plus-addresing-email-parsing.service.ts';
import { FlightUpdateEmailSchema } from './flight-update-email.schema.ts';
import { ProcessedEmail } from './entities/processed-email.entity.ts';
import { TrackedFlight } from './entities/tracked-flight.entity.ts';
import { Subscriber } from './entities/subscriber.entity.ts';
import { FlightUpdateSubscription } from './entities/flight-update-subscription.entity.ts';
import { PlusAdressingEmailService } from './plus-addressing-email.service.ts';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      FlightPriceUpdate,
      ProcessedEmail,
      TrackedFlight,
      Subscriber,
      FlightUpdateSubscription,
    ]),
    GmailApiModule,
  ],
  controllers: [EmailController],
  providers: [
    PlusAddressingEmailGenerationService,
    PlusAddressingEmailObserverService,
    PlusAddressingEmailParsingService,
    PlusAdressingEmailService,
  ],
})
export class PlusAddressingModule {}
