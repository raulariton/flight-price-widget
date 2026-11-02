import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { gmail_v1 } from 'googleapis';
import { FlightPriceUpdate } from './entities/flight-price-update.entity.ts';
import { Repository } from 'typeorm';
import { GmailClientService } from './gmail-api/gmail-client.service.ts'; // move to same plus-addressing feature folder
import { ProcessedEmail } from './entities/processed-email.entity.ts';

@Injectable()
export class PlusAddressingEmailObserverService {
  constructor(
    private readonly gmailClient: GmailClientService,
    @InjectRepository(FlightPriceUpdate)
    private mailRepository: Repository<FlightPriceUpdate>,
    @InjectRepository(ProcessedEmail)
    private processedEmailRepository: Repository<ProcessedEmail>,
  ) {}

  private baseEmail: string = process.env.BASE_EMAIL as string;

  /**
   * Checks for any unprocessed flight price alert emails sent to
   * the plus-addressed email with the given id alias
   * @param id
   * @returns a list of emails to be processed
   */
  async checkForNewMail(id: string) {
    const {
      data: { messages },
    } = await this.gmailClient.gmail.users.messages.list({
      userId: `${this.baseEmail}`,
      q: `to:${this.baseEmail.split('@')[0]}+${id}@${this.baseEmail.split('@')[1]}`,
    });

    if (!messages) {
      console.log('No email found!');
      return [];
    }

    const unprocessed: gmail_v1.Schema$Message[] = [];

    for (const message of messages) {
      if (!message.id) {
        continue;
      }

      const emailProcessed = await this.processedEmailRepository.findOneBy({
        id: message.id,
      });

      if (emailProcessed) {
        continue;
      }

      unprocessed.push(message);
    }

    return unprocessed;
  }
}
