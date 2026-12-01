import type { Db } from "@/features/lookups/server/handlers";
import { InvalidInputError, NotFoundError, unwrap } from "@/features/lookups/server/http";
import { MAX_ACTIVE_TOKENS, type CreatedToken, type PersonalAccessToken } from "../schemas";
import { generateToken } from "./token";

/** Never select token_hash: it is not granted to API roles anyway. */
const TOKEN_COLUMNS = "id, name, prefix, created_at, last_used_at, revoked_at";

export interface TokenRow {
  id: string;
  name: string;
  prefix: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

export function rowToToken(row: TokenRow): PersonalAccessToken {
  return {
    id: row.id,
    name: row.name,
    prefix: row.prefix,
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
    revokedAt: row.revoked_at,
  };
}

/** The caller's tokens (RLS limits rows to their own), active first, newest first. */
export async function listTokens(db: Db): Promise<PersonalAccessToken[]> {
  const rows = unwrap(
    await db
      .from("personal_access_tokens")
      .select(TOKEN_COLUMNS)
      .order("revoked_at", { ascending: false, nullsFirst: true })
      .order("created_at", { ascending: false }),
  ) as TokenRow[];
  return rows.map(rowToToken);
}

/**
 * Creates a token for the caller (user_id defaults to auth.uid() in the
 * database). Returns the secret once; only its hash is stored.
 */
export async function createToken(db: Db, name: string): Promise<CreatedToken> {
  const { count, error } = await db
    .from("personal_access_tokens")
    .select("id", { count: "exact", head: true })
    .is("revoked_at", null);
  if (error) throw error;
  if ((count ?? 0) >= MAX_ACTIVE_TOKENS) {
    throw new InvalidInputError(`You can have at most ${MAX_ACTIVE_TOKENS} active tokens. Revoke one first.`);
  }

  const generated = generateToken();
  const row = unwrap(
    await db
      .from("personal_access_tokens")
      .insert({ name, token_hash: generated.hash, prefix: generated.prefix })
      .select(TOKEN_COLUMNS)
      .single(),
  ) as TokenRow;
  return { token: rowToToken(row), secret: generated.secret };
}

/** Revokes one of the caller's active tokens. 404 for unknown, foreign or already revoked tokens. */
export async function revokeToken(db: Db, id: string): Promise<PersonalAccessToken> {
  const row = unwrap(
    await db
      .from("personal_access_tokens")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id)
      .is("revoked_at", null)
      .select(TOKEN_COLUMNS)
      .maybeSingle(),
  ) as TokenRow | null;
  if (!row) throw new NotFoundError("Token");
  return rowToToken(row);
}
