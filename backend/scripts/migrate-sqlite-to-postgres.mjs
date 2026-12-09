import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { Client } from 'pg';

const backendDirectory = resolve(fileURLToPath(new URL('..', import.meta.url)));
const envFile = resolve(backendDirectory, '.env');
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL must point to the target PostgreSQL database.');
}

const sqlitePath = resolve(
  process.argv[2] ?? resolve(backendDirectory, 'data', 'db.sqlite'),
);
if (!existsSync(sqlitePath)) {
  throw new Error(`SQLite database not found: ${sqlitePath}`);
}

const tables = [
  {
    name: 'tracked_flight',
    primaryKey: 'id',
    columns: [
      'id',
      'originCityIataCode',
      'destinationCityIataCode',
      'departureTime',
      'arrivalTime',
      'departureDate',
      'returnDate',
      'flightOperator',
      'flightOperatorLogoImageUrl',
      'passengers',
      'createdAt',
    ],
  },
  {
    name: 'subscriber',
    primaryKey: 'id',
    columns: ['id', 'createdAt'],
  },
  {
    name: 'flight_update_subscription',
    primaryKey: 'id',
    columns: ['id', 'firstUpdateReceivedAt', 'subscriberId', 'flightId'],
  },
  {
    name: 'flight_price_update',
    primaryKey: 'id',
    columns: [
      'id',
      'currencyCode',
      'newPrice',
      'oldPrice',
      'priceLastUpdatedAt',
      'processedAt',
      'flightId',
    ],
  },
  {
    name: 'processed_email',
    primaryKey: 'id',
    columns: ['id', 'processedAt'],
  },
  {
    name: 'google_credential',
    primaryKey: 'account',
    columns: ['account', 'encryptedRefreshToken', 'updatedAt'],
  },
];

const sqlite = new Database(sqlitePath, { readonly: true });
const postgres = new Client({ connectionString: databaseUrl });
let postgresConnected = false;
let transactionStarted = false;

try {
  sqlite.pragma('query_only = ON');
  await postgres.connect();
  postgresConnected = true;
  await postgres.query('BEGIN');
  transactionStarted = true;

  for (const table of tables) {
    const quotedColumns = table.columns.map((column) => `"${column}"`);
    const rows = sqlite
      .prepare(`SELECT ${quotedColumns.join(', ')} FROM "${table.name}"`)
      .all();

    for (const row of rows) {
      const placeholders = table.columns.map((_, index) => `$${index + 1}`);
      const values = table.columns.map((column) => row[column]);
      await postgres.query(
        `INSERT INTO "${table.name}" (${quotedColumns.join(', ')}) ` +
          `VALUES (${placeholders.join(', ')}) ` +
          `ON CONFLICT ("${table.primaryKey}") DO NOTHING`,
        values,
      );
    }

    if (rows.length > 0) {
      const ids = rows.map((row) => row[table.primaryKey]);
      const migrated = await postgres.query(
        `SELECT "${table.primaryKey}" FROM "${table.name}" ` +
          `WHERE "${table.primaryKey}" = ANY($1)`,
        [ids],
      );
      if (migrated.rowCount !== rows.length) {
        throw new Error(
          `Could not verify all ${table.name} rows: ` +
            `${migrated.rowCount} of ${rows.length} found.`,
        );
      }
    }

    console.log(`Transferred ${rows.length} rows from ${table.name}.`);
  }

  await postgres.query('COMMIT');
  transactionStarted = false;
} catch (error) {
  if (transactionStarted) {
    try {
      await postgres.query('ROLLBACK');
    } catch (rollbackError) {
      throw new AggregateError(
        [error, rollbackError],
        'Data transfer failed and the PostgreSQL transaction could not be rolled back.',
      );
    }
  }
  throw error;
} finally {
  sqlite.close();
  if (postgresConnected) {
    await postgres.end();
  }
}
