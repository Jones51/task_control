import { z } from "zod";

/** Max active (non-revoked) tokens per user. Mirrors the trigger in the migration. */
export const MAX_ACTIVE_TOKENS = 20;

/** Body of POST /api/tokens. */
export const createTokenInputSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(60, "Max 60 characters."),
  })
  .strict();
export type CreateTokenInput = z.infer<typeof createTokenInputSchema>;

/** A token as listed in Settings. Never contains the secret or its hash. */
export const personalAccessTokenSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  /** First characters of the token, e.g. "tc_pat_Ab3x", for recognising it. */
  prefix: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
  lastUsedAt: z.iso.datetime({ offset: true }).nullable(),
  revokedAt: z.iso.datetime({ offset: true }).nullable(),
});
export type PersonalAccessToken = z.infer<typeof personalAccessTokenSchema>;

/** Response of POST /api/tokens: the only time the full token is returned. */
export interface CreatedToken {
  token: PersonalAccessToken;
  secret: string;
}
