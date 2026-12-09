import { DataSource, type DataSourceOptions } from 'typeorm';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { FlightPriceUpdate } from './email/plus-addressing/entities/flight-price-update.entity.ts';
import { FlightUpdateSubscription } from './email/plus-addressing/entities/flight-update-subscription.entity.ts';
import { ProcessedEmail } from './email/plus-addressing/entities/processed-email.entity.ts';
import { Subscriber } from './email/plus-addressing/entities/subscriber.entity.ts';
import { TrackedFlight } from './email/plus-addressing/entities/tracked-flight.entity.ts';
import { GoogleCredential } from './email/plus-addressing/gmail-api/entities/google-credential.entity.ts';

const envFile = join(process.cwd(), '.env');
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const entities = [
  FlightPriceUpdate,
  FlightUpdateSubscription,
  ProcessedEmail,
  Subscriber,
  TrackedFlight,
  GoogleCredential,
];

// Keep the SQLite migration history isolated from the PostgreSQL schema.
export function createDataSourceOptions(
  databaseUrl = process.env.DATABASE_URL,
  sqliteDatabase = process.env.SQLITE_DATABASE ?? 'data/db.sqlite',
): DataSourceOptions {
  return (
    databaseUrl
      ? {
          type: 'postgres',
          url: databaseUrl,
          entities,
          migrations: [
            join(import.meta.dirname, 'migrations', 'postgres', '*.js'),
          ],
          synchronize: false,
        }
      : {
          type: 'better-sqlite3',
          database: sqliteDatabase,
          entities,
          migrations: [join(import.meta.dirname, 'migrations', '*.js')],
          synchronize: false,
        }
  ) satisfies DataSourceOptions;
}

export const dataSourceOptions = createDataSourceOptions();

export default new DataSource(dataSourceOptions);
