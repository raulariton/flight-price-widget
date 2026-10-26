import { z } from 'zod';

export const EmailSyncRequestDTO = z.object({
  plusAddressingAliasId: z.string().min(1),
});

export type EmailSyncRequestDTO = z.infer<typeof EmailSyncRequestDTO>;

const EmailSyncResponse = z.object({
  new: z.number().nonnegative(),
  processed: z.number().nonnegative(),
  failed: z.number().nonnegative(),
});

export type EmailSyncResponseDTO = z.infer<typeof EmailSyncResponse>;
