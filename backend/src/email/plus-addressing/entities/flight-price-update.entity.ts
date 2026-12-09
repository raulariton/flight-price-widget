import {
  Entity,
  Column,
  PrimaryColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { TrackedFlight } from './tracked-flight.entity.ts';

@Entity()
export class FlightPriceUpdate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => TrackedFlight)
  @JoinColumn()
  flight: TrackedFlight;

  @Column()
  currencyCode: string;

  @Column()
  newPrice: number;

  @Column({ nullable: true })
  oldPrice: number;

  @Column()
  priceLastUpdatedAt: Date;

  @CreateDateColumn()
  processedAt: Date;
}
