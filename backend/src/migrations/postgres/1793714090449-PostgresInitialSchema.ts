import { MigrationInterface, QueryRunner } from 'typeorm';

export class PostgresInitialSchema1793714090449 implements MigrationInterface {
  name = 'PostgresInitialSchema1793714090449';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "tracked_flight" (
        "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
        "originCityIataCode" varchar NOT NULL,
        "destinationCityIataCode" varchar NOT NULL,
        "departureTime" time NOT NULL,
        "arrivalTime" time NOT NULL,
        "departureDate" date NOT NULL,
        "returnDate" date,
        "flightOperator" varchar NOT NULL,
        "flightOperatorLogoImageUrl" varchar NOT NULL,
        "passengers" integer NOT NULL,
        "createdAt" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP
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
      ) WHERE "returnDate" IS NULL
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
      ) WHERE "returnDate" IS NOT NULL
    `);
    await queryRunner.query(`
      CREATE TABLE "subscriber" (
        "id" varchar PRIMARY KEY NOT NULL,
        "createdAt" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "flight_price_update" (
        "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
        "currencyCode" varchar NOT NULL,
        "newPrice" integer NOT NULL,
        "oldPrice" integer,
        "priceLastUpdatedAt" timestamp without time zone NOT NULL,
        "processedAt" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "flightId" uuid,
        CONSTRAINT "FK_fd86548169d650fcf277448cc9b"
          FOREIGN KEY ("flightId") REFERENCES "tracked_flight" ("id")
          ON DELETE NO ACTION ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "flight_update_subscription" (
        "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
        "firstUpdateReceivedAt" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "subscriberId" varchar,
        "flightId" uuid,
        CONSTRAINT "FK_4c8ae6a5561069dbc8f577add51"
          FOREIGN KEY ("subscriberId") REFERENCES "subscriber" ("id")
          ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT "FK_9cea321abfc94c07abd84970ea7"
          FOREIGN KEY ("flightId") REFERENCES "tracked_flight" ("id")
          ON DELETE NO ACTION ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "processed_email" (
        "id" varchar PRIMARY KEY NOT NULL,
        "processedAt" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "google_credential" (
        "account" varchar PRIMARY KEY NOT NULL,
        "encryptedRefreshToken" text NOT NULL,
        "updatedAt" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "google_credential"`);
    await queryRunner.query(`DROP TABLE "processed_email"`);
    await queryRunner.query(`DROP TABLE "flight_update_subscription"`);
    await queryRunner.query(`DROP TABLE "flight_price_update"`);
    await queryRunner.query(`DROP TABLE "subscriber"`);
    await queryRunner.query(`DROP INDEX "IDX_948c833515ccd226d5b8efc101"`);
    await queryRunner.query(`DROP INDEX "IDX_72d74434c8567f853c23140ac0"`);
    await queryRunner.query(`DROP TABLE "tracked_flight"`);
  }
}
