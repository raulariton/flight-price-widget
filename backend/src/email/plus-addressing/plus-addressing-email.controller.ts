import { Controller, Get, Post, Query } from '@nestjs/common';
import { PlusAddressingEmailGenerationService } from './plus-addressing-email-generation.service.ts';
import { PlusAddressingEmailObserverService } from './plus-addressing-email-observer.service.ts';
import { PlusAddressingEmailParsingService } from './plus-addresing-email-parsing.service.ts';
import { EmailSyncRequestDTO, EmailSyncResponseDTO } from './dto/email-sync.dto.ts';
import { EmailFlightsRequestDTO, EmailFlightsResponseDTO } from './dto/email-flights.dto.ts';
import { PlusAdressingEmailService } from './plus-addressing-email.service.ts';

@Controller('email')
export class EmailController {
  constructor(
    private readonly plusAddressingEmailGeneration: PlusAddressingEmailGenerationService,
    private readonly plusAddressingEmailService: PlusAdressingEmailService,
  ) {}

  @Get()
  getEmail(): string {
    return this.plusAddressingEmailGeneration.generatePlusAddressingEmail();
  }

  @Post('sync')
  async syncEmails(@Query({ schema: EmailSyncRequestDTO }) query: EmailSyncRequestDTO): Promise<EmailSyncResponseDTO> {
    return this.plusAddressingEmailService.syncWithGmail(query.plusAddressingAliasId);
  }

  @Get('flights')
  async getFlights(@Query({ schema: EmailFlightsRequestDTO }) query: EmailFlightsRequestDTO): Promise<EmailFlightsResponseDTO> {
    return this.plusAddressingEmailService.getFlightUpdates(query.plusAddressingAliasId);
  }
}
