import { CreateDateColumn, Entity, PrimaryColumn } from "typeorm";

@Entity()
export class ProcessedEmail {
    @PrimaryColumn({ unique: true })
    id: string;

    @CreateDateColumn({ type: 'datetime' })
    processedAt: Date;
}