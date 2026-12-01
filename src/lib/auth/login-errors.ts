/**
 * Error codes passed to `/login?error=<code>`. Only known codes are shown, so
 * the query string cannot be used to put arbitrary text on the page.
 */
export const LOGIN_ERROR_MESSAGES = {
  oauth_denied: "Sign-in was cancelled or denied. Please try again.",
  missing_code: "The sign-in link is incomplete. Please try again.",
  exchange_failed: "We couldn't complete sign-in. Please try again.",
  session_expired: "Your session has expired. Please sign in again.",
} as const;

export type LoginErrorCode = keyof typeof LOGIN_ERROR_MESSAGES;

const GENERIC_MESSAGE = "Something went wrong while signing in. Please try again.";

export function loginErrorMessage(code: string | null | undefined): string | null {
  if (!code) return null;
  return Object.hasOwn(LOGIN_ERROR_MESSAGES, code)
    ? LOGIN_ERROR_MESSAGES[code as LoginErrorCode]
    : GENERIC_MESSAGE;
}
