import { CompactEncrypt, compactDecrypt } from 'jose';

/**
 * Encrypts secrets at rest as compact JWE (direct AES-256-GCM). The key never
 * touches the database, so a leaked db.sqlite alone does not expose the token.
 */
export class TokenCipher {
  private readonly key: Uint8Array;

  constructor(base64Key: string | undefined) {
    const key = Buffer.from(base64Key ?? '', 'base64');
    if (key.length !== 32) {
      throw new Error(
        'GOOGLE_TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key. ' +
          'Generate one with: openssl rand -base64 32',
      );
    }
    this.key = key;
  }

  encrypt(plaintext: string): Promise<string> {
    return new CompactEncrypt(new TextEncoder().encode(plaintext))
      .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
      .encrypt(this.key);
  }

  async decrypt(jwe: string): Promise<string> {
    const { plaintext } = await compactDecrypt(jwe, this.key, {
      keyManagementAlgorithms: ['dir'],
      contentEncryptionAlgorithms: ['A256GCM'],
    });
    return new TextDecoder().decode(plaintext);
  }
}
