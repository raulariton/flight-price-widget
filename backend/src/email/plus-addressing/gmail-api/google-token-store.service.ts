import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GoogleCredential } from './entities/google-credential.entity.ts';
import { TokenCipher } from './token-cipher.ts';

/**
 * Persists the Gmail refresh token encrypted in the database.
 */
@Injectable()
export class GoogleTokenStore {
  private readonly cipher = new TokenCipher(
    process.env.GOOGLE_TOKEN_ENCRYPTION_KEY,
  );
  private readonly account = process.env.BASE_EMAIL as string;
  private current?: string;

  constructor(
    @InjectRepository(GoogleCredential)
    private readonly credentialRepository: Repository<GoogleCredential>,
  ) {}

  async load(): Promise<string | undefined> {
    const credential = await this.credentialRepository.findOneBy({
      account: this.account,
    });
    this.current = credential
      ? await this.cipher.decrypt(credential.encryptedRefreshToken)
      : undefined;
    return this.current;
  }

  async save(refreshToken: string): Promise<void> {
    if (refreshToken === this.current) {
      return;
    }
    await this.credentialRepository.save({
      account: this.account,
      encryptedRefreshToken: await this.cipher.encrypt(refreshToken),
    });
    this.current = refreshToken;
  }

  async clear(): Promise<void> {
    await this.credentialRepository.delete({ account: this.account });
    this.current = undefined;
  }
}
