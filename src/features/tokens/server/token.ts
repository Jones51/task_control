import { createHash, randomBytes } from "node:crypto";

/**
 * Personal access token format: `tc_pat_` + 43 base64url characters
 * (32 bytes from the OS CSPRNG = 256 bits of entropy).
 *
 * Only `hashToken(token)` is stored. The database computes the same digest
 * (`encode(sha256(convert_to(token, 'UTF8')), 'hex')`) when verifying, so the
 * two must stay identical.
 */
export const TOKEN_PREFIX = "tc_pat_";
export const TOKEN_BYTES = 32;
export const TOKEN_PATTERN = /^tc_pat_[A-Za-z0-9_-]{43}$/;
/** Characters shown in the UI to recognise a token: "tc_pat_" + 4 random chars. */
export const DISPLAY_PREFIX_LENGTH = TOKEN_PREFIX.length + 4;

export interface GeneratedToken {
  /** Full secret. Shown to the user once, never stored or logged. */
  secret: string;
  /** SHA-256 hex digest, stored in `personal_access_tokens.token_hash`. */
  hash: string;
  /** Non-secret display prefix. */
  prefix: string;
}

export function isTokenFormat(value: string | null | undefined): value is string {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function displayPrefix(token: string): string {
  return token.slice(0, DISPLAY_PREFIX_LENGTH);
}

export function generateToken(random: (size: number) => Buffer = randomBytes): GeneratedToken {
  const secret = TOKEN_PREFIX + random(TOKEN_BYTES).toString("base64url");
  return { secret, hash: hashToken(secret), prefix: displayPrefix(secret) };
}
