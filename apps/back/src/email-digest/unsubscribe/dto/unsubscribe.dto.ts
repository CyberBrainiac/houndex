import { IsUUID } from 'class-validator';

/** The body of POST /email-digests/unsubscribe (openspec change 261226-1416, UN2). */
export class UnsubscribeDto {
  /** The ID of a digest of the customer. */
  @IsUUID(4)
  token!: string;
}
