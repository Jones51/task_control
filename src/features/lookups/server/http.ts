import { NextResponse } from "next/server";
import type { z } from "zod";
import { apiError, type ApiErrorCode } from "@/lib/api-error";

/** Subset of PostgrestError that the mapping needs. */
export interface PostgresErrorLike {
  code?: string;
  message?: string;
}

/** Thrown by repositories when a row addressed by id does not exist. */
export class NotFoundError extends Error {
  constructor(what = "Resource") {
    super(`${what} not found.`);
    this.name = "NotFoundError";
  }
}

/** Thrown when the request body is invalid; carries the Zod issues. */
export class InvalidInputError extends Error {
  constructor(
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "InvalidInputError";
  }
}

export interface MappedError {
  code: ApiErrorCode;
  status: number;
  message: string;
  details?: unknown;
  /** Unexpected errors are logged server-side and never leak their message. */
  log: boolean;
}

export type Operation = "read" | "write" | "delete";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

/**
 * Maps any thrown value to an API error.
 * Postgres codes: 23505 unique, 23503 FK (restrict on delete / unknown id on
 * write), 23514 check, P0002 not found (raised by set_task_assignees).
 */
export function mapError(error: unknown, operation: Operation = "write"): MappedError {
  if (error instanceof NotFoundError) {
    return { code: "not_found", status: 404, message: error.message, log: false };
  }
  if (error instanceof InvalidInputError) {
    return { code: "invalid_input", status: 400, message: error.message, details: error.details, log: false };
  }
  const code = (error as PostgresErrorLike | null)?.code;
  switch (code) {
    case "23505":
      return { code: "invalid_input", status: 400, message: "A record with these values already exists.", log: false };
    case "23503":
      return operation === "delete"
        ? { code: "invalid_input", status: 400, message: "This record is in use and cannot be deleted.", log: false }
        : { code: "invalid_input", status: 400, message: "A referenced record does not exist.", log: false };
    case "23514":
      return { code: "invalid_input", status: 400, message: "A value violates a database constraint.", log: false };
    case "42501":
      return { code: "forbidden", status: 403, message: "This is a read-only demo. Only the workspace owner can make changes.", log: false };
    case "P0002":
      return { code: "not_found", status: 404, message: "Resource not found.", log: false };
    default:
      return { code: "internal", status: 500, message: "Something went wrong.", log: true };
  }
}

export function errorResponse(error: unknown, operation: Operation = "write"): NextResponse {
  const mapped = mapError(error, operation);
  if (mapped.log) console.error("[api] unexpected error", error);
  return apiError(mapped.code, mapped.message, mapped.status, mapped.details);
}

/** Validates already-parsed input; throws InvalidInputError with Zod issues. */
export function parseInput<S extends z.ZodType>(schema: S, raw: unknown): z.output<S> {
  const result = schema.safeParse(raw);
  if (!result.success) throw new InvalidInputError("Invalid request body.", result.error.issues);
  return result.data;
}

/** Reads the JSON body and validates it. */
export async function parseBody<S extends z.ZodType>(request: Request, schema: S): Promise<z.output<S>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new InvalidInputError("Request body must be valid JSON.");
  }
  return parseInput(schema, raw);
}

/** Path ids that are not UUIDs can never match a row: 404. */
export function parseId(id: string): string {
  if (!isUuid(id)) throw new NotFoundError();
  return id;
}

/** Returns `data`, or throws the Postgres error (callers map it with `mapError`). */
export function unwrap<T>(result: { data: T; error: PostgresErrorLike | null }): T {
  if (result.error) throw result.error;
  return result.data;
}
