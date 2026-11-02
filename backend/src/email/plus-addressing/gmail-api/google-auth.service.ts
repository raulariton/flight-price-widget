import { ForbiddenException, Injectable } from '@nestjs/common';
import { google } from 'googleapis';
import { GmailClientService } from './gmail-client.service.ts';

const OAUTH_SCOPES = ['https://www.googleapis.com/auth/gmail.readonly'];

@Injectable()
export class GoogleAuthService {
  constructor(private readonly gmailClient: GmailClientService) {}

  // Separate from the shared client so tokens are only persisted after the
  // account has been verified (the shared client saves on every 'tokens' event).
  private readonly exchangeClient = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI,
  );

  getAuthUrl(): string {
    return this.exchangeClient.generateAuthUrl({
      access_type: 'offline',
      scope: OAUTH_SCOPES,
      prompt: 'consent',
      login_hint: process.env.BASE_EMAIL,
    });
  }

  async handleCallback(authorizationCode: string) {
    const { tokens } = await this.exchangeClient.getToken(authorizationCode);
    this.exchangeClient.setCredentials(tokens);

    // Only accept tokens for the mailbox the app is configured to read,
    // otherwise anyone hitting /auth could swap in their own account.
    const { data } = await google
      .gmail({ version: 'v1', auth: this.exchangeClient })
      .users.getProfile({ userId: 'me' });
    this.exchangeClient.setCredentials({});
    if (
      data.emailAddress?.toLowerCase() !==
      process.env.BASE_EMAIL?.toLowerCase()
    ) {
      throw new ForbiddenException(
        `Authorized account must be ${process.env.BASE_EMAIL}`,
      );
    }

    await this.gmailClient.setCredentials(tokens);
    return {
      account: data.emailAddress,
      refreshTokenStored: !!tokens.refresh_token,
    };
  }
}
