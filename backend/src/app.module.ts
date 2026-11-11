import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlusAddressingModule } from './email/plus-addressing/plus-addresing.module.ts';
import { dataSourceOptions } from './data-source.ts';

// Each feature receives its own route and its own module
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        ...dataSourceOptions,
        // Applies pending migrations on boot, the schema is never synchronized
        migrationsRun: true,
      }),
    }),
    PlusAddressingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
