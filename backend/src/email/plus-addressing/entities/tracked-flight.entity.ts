import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity()
@Index(
  [
    'originCityIataCode',
    'destinationCityIataCode',
    'departureDate',
    'returnDate',
    'passengers',
  ],
  { unique: true },
)
export class TrackedFlight {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  originCityIataCode: string;

  @Column()
  destinationCityIataCode: string;

  @Column({ type: 'date' })
  departureDate: string;

  @Column({ type: 'date', nullable: true })
  returnDate: string;

  @Column()
  flightOperator: string;

  @Column()
  flightOperatorLogoImageUrl: string;

  @Column()
  passengers: number;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;
}
