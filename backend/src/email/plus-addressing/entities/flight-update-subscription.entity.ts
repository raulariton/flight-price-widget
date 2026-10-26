import { CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Subscriber } from "./subscriber.entity.ts";
import { TrackedFlight } from "./tracked-flight.entity.ts";

/**
 * Links a Subscriber entity to a TrackedFlight entity (many to one).
 */
@Entity()
export class FlightUpdateSubscription {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ManyToOne(() => Subscriber)
    @JoinColumn()
    subscriber: Subscriber;

    @ManyToOne(() => TrackedFlight)
    @JoinColumn()
    flight: TrackedFlight;

    @CreateDateColumn({ type: 'datetime' })
    firstUpdateReceivedAt: Date;
}