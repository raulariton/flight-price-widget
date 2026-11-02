import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Auth, gmail_v1, google } from 'googleapis';
import { GoogleTokenStore } from './google-token-store.service.ts';

const HEALTH_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class GmailClientService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GmailClientService.name);
  private healthCheckTimer?: NodeJS.Timeout;

  readonly authClient = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI,
  );

  gmail: gmail_v1.Gmail;

  constructor(private readonly tokenStore: GoogleTokenStore) {}

  async onModuleInit() {
    this.gmail = google.gmail({ version: 'v1', auth: this.authClient });

    // Fired whenever the library obtains new tokens
    this.authClient.on('tokens', (tokens) => {
      if (tokens.refresh_token) {
        this.tokenStore
          .save(tokens.refresh_token)
          .catch((err) =>
            this.logger.error('Failed to persist refresh token', err),
          );
      }
    });

    const refreshToken = await this.tokenStore.load();
    if (!refreshToken) {
      this.logger.warn(
        `No Gmail refresh token stored. Authorize at ${process.env.GOOGLE_REDIRECT_URI?.replace(/\/callback$/, '/auth')}`,
      );
    } else {
      this.authClient.setCredentials({ refresh_token: refreshToken });
      await this.checkToken();
    }

    // Exercising the refresh token regularly keeps it from expiring due to
    // inactivity and surfaces revocation early instead of on the next sync.
    this.healthCheckTimer = setInterval(
      () => void this.checkToken(),
      HEALTH_CHECK_INTERVAL_MS,
    );
    this.healthCheckTimer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.healthCheckTimer);
  }

  async setCredentials(tokens: Auth.Credentials) {
    this.authClient.setCredentials(tokens);
    if (tokens.refresh_token) {
      await this.tokenStore.save(tokens.refresh_token);
    }
  }

  /**
   * Forces an access token refresh. If Google rejects the refresh token
   * (revoked, expired, password change) it is discarded so the app reports
   * that re-authorization is needed instead of failing every request.
   */
  async checkToken(): Promise<boolean> {
    if (!this.authClient.credentials.refresh_token) {
      return false;
    }
    try {
      await this.authClient.refreshAccessToken();
      return true;
    } catch (err) {
      if (isInvalidGrant(err)) {
        this.logger.error(
          'Gmail refresh token was rejected by Google and has been discarded. ' +
            'Re-authorize via /email/google/auth.',
        );
        this.authClient.setCredentials({});
        await this.tokenStore.clear();
      } else {
        this.logger.warn(`Gmail token check failed: ${String(err)}`);
      }
      return false;
    }
  }
}

function isInvalidGrant(err: unknown): boolean {
  const data = (err as { response?: { data?: { error?: string } } })?.response
    ?.data;
  return (
    data?.error === 'invalid_grant' ||
    (err instanceof Error && err.message.includes('invalid_grant'))
  );
}
