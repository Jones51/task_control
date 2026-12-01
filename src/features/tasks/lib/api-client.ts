import type { ApiError } from "@/types/domain";

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: ApiError["error"]["code"],
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

/** Typed fetch wrapper: throws ApiRequestError carrying the server's `error.message`. */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers },
    });
  } catch {
    throw new ApiRequestError("Network error. Check your connection and try again.", 0);
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let code: ApiError["error"]["code"] | undefined;
    try {
      const body = (await res.json()) as Partial<ApiError>;
      if (body.error?.message) message = body.error.message;
      code = body.error?.code;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiRequestError(message, res.status, code);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}
