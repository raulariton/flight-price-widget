import { CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity()
export class Subscriber {
  @PrimaryColumn()
  id: string;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;
}
