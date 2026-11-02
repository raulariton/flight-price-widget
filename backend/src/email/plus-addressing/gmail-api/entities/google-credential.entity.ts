import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity()
export class GoogleCredential {
  /** Gmail address the credential belongs to */
  @PrimaryColumn()
  account: string;

  /** AES-256-GCM encrypted refresh token, see TokenCipher */
  @Column('text')
  encryptedRefreshToken: string;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt: Date;
}
