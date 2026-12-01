import { digestSubject, renderDigestHtml } from "./email/DigestEmail";
import type { Digest } from "./lib/digest";

/**
 * A delivery channel for digests.
 *
 * To add a real provider (email via SES/Resend/SMTP, Slack, Teams):
 *  1. Implement `NotificationChannel`; `send` receives the finished digest.
 *  2. For email, reuse `renderDigestHtml(digest)` and `digestSubject(digest)`.
 *     For Slack/Teams, map `digest.insights` and `digest.tasks` to blocks/cards.
 *  3. Keep credentials server-side: call the channel from a route handler or
 *     scheduled job, never from client components.
 *  4. Handle recipient consent and failures; throw so callers can retry.
 */
export interface NotificationChannel {
  readonly name: string;
  send(digest: Digest): Promise<void>;
}

export interface RenderedPreview {
  subject: string;
  html: string;
}

/** Preview-only channel: renders the email and keeps it for display. Sends nothing. */
export class PreviewChannel implements NotificationChannel {
  readonly name = "preview";
  readonly previews = new Map<string, RenderedPreview>();

  async send(digest: Digest): Promise<void> {
    this.previews.set(digest.member.id, { subject: digestSubject(digest), html: renderDigestHtml(digest) });
  }
}
