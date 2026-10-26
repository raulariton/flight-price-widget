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
    'departureTime',
    'arrivalTime',
    'departureDate',
    'returnDate',
    'passengers',
    'flightOperator',
  ],
  { unique: true, where: '"returnDate" IS NOT NULL' },
)
@Index(
  [
    'originCityIataCode',
    'destinationCityIataCode',
    'departureTime',
    'arrivalTime',
    'departureDate',
    'passengers',
    'flightOperator',
  ],
  { unique: true, where: '"returnDate" IS NULL' },
)
export class TrackedFlight {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  originCityIataCode: string;

  @Column()
  destinationCityIataCode: string;

  @Column({ type: 'time' })
  departureTime: string;

  @Column({ type: 'time' })
  arrivalTime: string;

  @Column({ type: 'date' })
  departureDate: string;

  @Column({ type: 'date', nullable: true })
  returnDate: string | null;

  @Column()
  flightOperator: string;

  @Column()
  flightOperatorLogoImageUrl: string;

  @Column()
  passengers: number;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;
}
