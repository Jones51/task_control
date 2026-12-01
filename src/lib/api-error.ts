import { NextResponse } from "next/server";
import type { ApiError } from "@/types/domain";

export type ApiErrorCode = ApiError["error"]["code"];

/** Default HTTP status for each error code. */
export const API_ERROR_STATUS: Record<ApiErrorCode, number> = {
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  invalid_input: 400,
  rate_limited: 429,
  internal: 500,
};

/** Builds the `ApiError` body. Pure, so it is easy to test and reuse. */
export function apiErrorBody(code: ApiErrorCode, message: string, details?: unknown): ApiError {
  return { error: details === undefined ? { code, message } : { code, message, details } };
}

/**
 * JSON error response with the `ApiError` shape (`{ error: { code, message } }`).
 * `status` defaults to the conventional status for `code`.
 */
export function apiError(
  code: ApiErrorCode,
  message: string,
  status: number = API_ERROR_STATUS[code],
  details?: unknown,
): NextResponse<ApiError> {
  return NextResponse.json(apiErrorBody(code, message, details), { status });
}
