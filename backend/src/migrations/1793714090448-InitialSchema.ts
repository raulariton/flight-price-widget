import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1793714090448 implements MigrationInterface {
  name = 'InitialSchema1793714090448';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "tracked_flight" (
                "id" varchar PRIMARY KEY NOT NULL,
                "originCityIataCode" varchar NOT NULL,
                "destinationCityIataCode" varchar NOT NULL,
                "departureTime" time NOT NULL,
                "arrivalTime" time NOT NULL,
                "departureDate" date NOT NULL,
                "returnDate" date,
                "flightOperator" varchar NOT NULL,
                "flightOperatorLogoImageUrl" varchar NOT NULL,
                "passengers" integer NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now'))
            )
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_72d74434c8567f853c23140ac0" ON "tracked_flight" (
                "originCityIataCode",
                "destinationCityIataCode",
                "departureTime",
                "arrivalTime",
                "departureDate",
                "passengers",
                "flightOperator"
            )
            WHERE "returnDate" IS NULL
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_948c833515ccd226d5b8efc101" ON "tracked_flight" (
                "originCityIataCode",
                "destinationCityIataCode",
                "departureTime",
                "arrivalTime",
                "departureDate",
                "returnDate",
                "passengers",
                "flightOperator"
            )
            WHERE "returnDate" IS NOT NULL
        `);
    await queryRunner.query(`
            CREATE TABLE "flight_price_update" (
                "id" varchar PRIMARY KEY NOT NULL,
                "currencyCode" varchar NOT NULL,
                "newPrice" integer NOT NULL,
                "oldPrice" integer,
                "priceLastUpdatedAt" datetime NOT NULL,
                "processedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "flightId" varchar
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "subscriber" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now'))
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "flight_update_subscription" (
                "id" varchar PRIMARY KEY NOT NULL,
                "firstUpdateReceivedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "subscriberId" varchar,
                "flightId" varchar
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "processed_email" (
                "id" varchar PRIMARY KEY NOT NULL,
                "processedAt" datetime NOT NULL DEFAULT (datetime('now'))
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "google_credential" (
                "account" varchar PRIMARY KEY NOT NULL,
                "encryptedRefreshToken" text NOT NULL,
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now'))
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "temporary_flight_price_update" (
                "id" varchar PRIMARY KEY NOT NULL,
                "currencyCode" varchar NOT NULL,
                "newPrice" integer NOT NULL,
                "oldPrice" integer,
                "priceLastUpdatedAt" datetime NOT NULL,
                "processedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "flightId" varchar,
                CONSTRAINT "FK_fd86548169d650fcf277448cc9b" FOREIGN KEY ("flightId") REFERENCES "tracked_flight" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION
            )
        `);
    await queryRunner.query(`
            INSERT INTO "temporary_flight_price_update"(
                    "id",
                    "currencyCode",
                    "newPrice",
                    "oldPrice",
                    "priceLastUpdatedAt",
                    "processedAt",
                    "flightId"
                )
            SELECT "id",
                "currencyCode",
                "newPrice",
                "oldPrice",
                "priceLastUpdatedAt",
                "processedAt",
                "flightId"
            FROM "flight_price_update"
        `);
    await queryRunner.query(`
            DROP TABLE "flight_price_update"
        `);
    await queryRunner.query(`
            ALTER TABLE "temporary_flight_price_update"
                RENAME TO "flight_price_update"
        `);
    await queryRunner.query(`
            CREATE TABLE "temporary_flight_update_subscription" (
                "id" varchar PRIMARY KEY NOT NULL,
                "firstUpdateReceivedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "subscriberId" varchar,
                "flightId" varchar,
                CONSTRAINT "FK_4c8ae6a5561069dbc8f577add51" FOREIGN KEY ("subscriberId") REFERENCES "subscriber" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION,
                CONSTRAINT "FK_9cea321abfc94c07abd84970ea7" FOREIGN KEY ("flightId") REFERENCES "tracked_flight" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION
            )
        `);
    await queryRunner.query(`
            INSERT INTO "temporary_flight_update_subscription"(
                    "id",
                    "firstUpdateReceivedAt",
                    "subscriberId",
                    "flightId"
                )
            SELECT "id",
                "firstUpdateReceivedAt",
                "subscriberId",
                "flightId"
            FROM "flight_update_subscription"
        `);
    await queryRunner.query(`
            DROP TABLE "flight_update_subscription"
        `);
    await queryRunner.query(`
            ALTER TABLE "temporary_flight_update_subscription"
                RENAME TO "flight_update_subscription"
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "flight_update_subscription"
                RENAME TO "temporary_flight_update_subscription"
        `);
    await queryRunner.query(`
            CREATE TABLE "flight_update_subscription" (
                "id" varchar PRIMARY KEY NOT NULL,
                "firstUpdateReceivedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "subscriberId" varchar,
                "flightId" varchar
            )
        `);
    await queryRunner.query(`
            INSERT INTO "flight_update_subscription"(
                    "id",
                    "firstUpdateReceivedAt",
                    "subscriberId",
                    "flightId"
                )
            SELECT "id",
                "firstUpdateReceivedAt",
                "subscriberId",
                "flightId"
            FROM "temporary_flight_update_subscription"
        `);
    await queryRunner.query(`
            DROP TABLE "temporary_flight_update_subscription"
        `);
    await queryRunner.query(`
            ALTER TABLE "flight_price_update"
                RENAME TO "temporary_flight_price_update"
        `);
    await queryRunner.query(`
            CREATE TABLE "flight_price_update" (
                "id" varchar PRIMARY KEY NOT NULL,
                "currencyCode" varchar NOT NULL,
                "newPrice" integer NOT NULL,
                "oldPrice" integer,
                "priceLastUpdatedAt" datetime NOT NULL,
                "processedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "flightId" varchar
            )
        `);
    await queryRunner.query(`
            INSERT INTO "flight_price_update"(
                    "id",
                    "currencyCode",
                    "newPrice",
                    "oldPrice",
                    "priceLastUpdatedAt",
                    "processedAt",
                    "flightId"
                )
            SELECT "id",
                "currencyCode",
                "newPrice",
                "oldPrice",
                "priceLastUpdatedAt",
                "processedAt",
                "flightId"
            FROM "temporary_flight_price_update"
        `);
    await queryRunner.query(`
            DROP TABLE "temporary_flight_price_update"
        `);
    await queryRunner.query(`
            DROP TABLE "google_credential"
        `);
    await queryRunner.query(`
            DROP TABLE "processed_email"
        `);
    await queryRunner.query(`
            DROP TABLE "flight_update_subscription"
        `);
    await queryRunner.query(`
            DROP TABLE "subscriber"
        `);
    await queryRunner.query(`
            DROP TABLE "flight_price_update"
        `);
    await queryRunner.query(`
            DROP INDEX "IDX_948c833515ccd226d5b8efc101"
        `);
    await queryRunner.query(`
            DROP INDEX "IDX_72d74434c8567f853c23140ac0"
        `);
    await queryRunner.query(`
            DROP TABLE "tracked_flight"
        `);
  }
}
