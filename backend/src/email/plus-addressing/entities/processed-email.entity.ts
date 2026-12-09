import { CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity()
export class ProcessedEmail {
  @PrimaryColumn({ unique: true })
  id: string;

  @CreateDateColumn()
  processedAt: Date;
}
