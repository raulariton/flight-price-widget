import { DataSource, type DataSourceOptions } from 'typeorm';
import { FlightPriceUpdate } from './email/plus-addressing/entities/flight-price-update.entity.ts';
import { FlightUpdateSubscription } from './email/plus-addressing/entities/flight-update-subscription.entity.ts';
import { ProcessedEmail } from './email/plus-addressing/entities/processed-email.entity.ts';
import { Subscriber } from './email/plus-addressing/entities/subscriber.entity.ts';
import { TrackedFlight } from './email/plus-addressing/entities/tracked-flight.entity.ts';
import { GoogleCredential } from './email/plus-addressing/gmail-api/entities/google-credential.entity.ts';

// All entities must be included
export const dataSourceOptions = {
  type: 'better-sqlite3',
  database: 'data/db.sqlite',
  entities: [
    FlightPriceUpdate,
    FlightUpdateSubscription,
    ProcessedEmail,
    Subscriber,
    TrackedFlight,
    GoogleCredential,
  ],
  migrations: [`${import.meta.dirname}/migrations/*.js`],
  synchronize: false,
} satisfies DataSourceOptions;

export default new DataSource(dataSourceOptions);
