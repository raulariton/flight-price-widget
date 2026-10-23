import { CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Subscriber } from "./subscriber.entity.ts";
import { TrackedFlight } from "./tracked-flight.entity.ts";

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