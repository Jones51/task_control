// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createTokenInputSchema } from "../schemas";
import { rowToToken } from "./repository";
import { displayPrefix, generateToken, hashToken, isTokenFormat, TOKEN_PATTERN } from "./token";

describe("generateToken", () => {
  it("returns tc_pat_ + 43 base64url chars (32 random bytes)", () => {
    const { secret } = generateToken();
    expect(secret).toMatch(TOKEN_PATTERN);
    expect(Buffer.from(secret.slice("tc_pat_".length), "base64url")).toHaveLength(32);
  });

  it("asks the CSPRNG for 32 bytes and derives hash and prefix from the secret", () => {
    const sizes: number[] = [];
    const generated = generateToken((size) => {
      sizes.push(size);
      return Buffer.alloc(size, 0xff);
    });
    expect(sizes).toEqual([32]);
    expect(generated.secret).toBe(`tc_pat_${"_".repeat(42)}8`);
    expect(generated.hash).toBe(hashToken(generated.secret));
    expect(generated.prefix).toBe(`tc_pat_${"_".repeat(4)}`);
  });

  it("produces distinct secrets", () => {
    const secrets = new Set(Array.from({ length: 50 }, () => generateToken().secret));
    expect(secrets.size).toBe(50);
  });
});

describe("hashToken", () => {
  it("is the SHA-256 hex digest the database computes", () => {
    // Same vector as encode(sha256(convert_to('tc_pat_' || repeat('A', 43), 'UTF8')), 'hex') in Postgres.
    expect(hashToken(`tc_pat_${"A".repeat(43)}`)).toBe(
      "0154df3d0e5b3a7829a4901ce6ef02c75536c8bd2cc8cb91fbff4191c149af13",
    );
  });

  it("never returns the token itself", () => {
    const { secret, hash } = generateToken();
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(secret.slice(7));
  });
});

describe("isTokenFormat / displayPrefix", () => {
  it("accepts only well-formed tokens", () => {
    expect(isTokenFormat(generateToken().secret)).toBe(true);
    expect(isTokenFormat(undefined)).toBe(false);
    expect(isTokenFormat("")).toBe(false);
    expect(isTokenFormat(`tc_pat_${"A".repeat(42)}`)).toBe(false);
    expect(isTokenFormat(`tc_pat_${"A".repeat(44)}`)).toBe(false);
    expect(isTokenFormat(`tc_pat_${"A".repeat(42)}=`)).toBe(false);
    expect(isTokenFormat(`TC_PAT_${"A".repeat(43)}`)).toBe(false);
  });

  it("shows the fixed prefix plus 4 characters", () => {
    expect(displayPrefix(`tc_pat_AbCdEf${"x".repeat(37)}`)).toBe("tc_pat_AbCd");
  });
});

describe("createTokenInputSchema", () => {
  it("trims the name and rejects empty, long or extra fields", () => {
    expect(createTokenInputSchema.parse({ name: "  Laptop  " })).toEqual({ name: "Laptop" });
    expect(createTokenInputSchema.safeParse({ name: "   " }).success).toBe(false);
    expect(createTokenInputSchema.safeParse({ name: "x".repeat(61) }).success).toBe(false);
    expect(createTokenInputSchema.safeParse({ name: "ok", token_hash: "f".repeat(64) }).success).toBe(false);
  });
});

describe("rowToToken", () => {
  it("maps columns and never exposes a hash", () => {
    const token = rowToToken({
      id: "11111111-1111-4111-8111-111111111111",
      name: "Laptop",
      prefix: "tc_pat_AbCd",
      created_at: "2026-12-01T10:00:00+00:00",
      last_used_at: null,
      revoked_at: null,
    });
    expect(token).toEqual({
      id: "11111111-1111-4111-8111-111111111111",
      name: "Laptop",
      prefix: "tc_pat_AbCd",
      createdAt: "2026-12-01T10:00:00+00:00",
      lastUsedAt: null,
      revokedAt: null,
    });
  });
});
