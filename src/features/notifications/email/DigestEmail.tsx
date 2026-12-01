import { renderToStaticMarkup } from "react-dom/server";
import { formatDate } from "@/lib/dates";
import type { InsightType } from "@/types/domain";
import type { Digest } from "../lib/digest";

/**
 * Email-safe template: table layout and inline styles only. All text goes
 * through React children, which escapes it; never concatenate HTML strings.
 */

const FONT = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const INSIGHT_COLORS: Record<InsightType, { bg: string; bar: string }> = {
  danger: { bg: "#fef2f2", bar: "#dc2626" },
  warn: { bg: "#fffbeb", bar: "#d97706" },
  info: { bg: "#f0f9ff", bar: "#0284c7" },
  success: { bg: "#f0fdf4", bar: "#16a34a" },
};
const BADGE_COLORS = {
  overdue: { bg: "#fee2e2", fg: "#991b1b" },
  today: { bg: "#fef3c7", fg: "#92400e" },
  tomorrow: { bg: "#fef9c3", fg: "#854d0e" },
  soon: { bg: "#e0f2fe", fg: "#075985" },
} as const;

export function digestSubject(digest: Digest): string {
  const overdue = digest.tasks.filter((t) => t.badge?.kind === "overdue").length;
  const base = `Task Control: ${digest.tasks.length + digest.hiddenTaskCount} open tasks`;
  return overdue > 0 ? `${base}, ${overdue} overdue` : base;
}

export function DigestEmail({ digest }: { digest: Digest }) {
  return (
    <html lang="en">
      {/* eslint-disable-next-line @next/next/no-head-element -- standalone email document, not a Next page */}
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{digestSubject(digest)}</title>
      </head>
      <body style={{ margin: 0, padding: 0, backgroundColor: "#f4f4f5", fontFamily: FONT }}>
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ backgroundColor: "#f4f4f5" }}>
          <tbody>
            <tr>
              <td align="center" style={{ padding: "24px 12px" }}>
                <table role="presentation" width="600" cellPadding={0} cellSpacing={0} style={{ width: "100%", maxWidth: 600, backgroundColor: "#ffffff", borderRadius: 8, border: "1px solid #e4e4e7" }}>
                  <tbody>
                    <tr>
                      <td style={{ padding: "16px 24px", borderBottom: "1px solid #e4e4e7", fontSize: 16, fontWeight: 700, color: "#18181b" }}>
                        Task Control
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: "24px 24px 8px", fontSize: 20, fontWeight: 600, color: "#18181b" }}>{digest.greeting}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: "0 24px 16px", fontSize: 14, color: "#52525b" }}>
                        Here is your summary for {formatDate(digest.generatedOn)}.
                      </td>
                    </tr>
                    {digest.insights.map((insight, i) => {
                      const c = INSIGHT_COLORS[insight.type];
                      return (
                        <tr key={i}>
                          <td style={{ padding: "0 24px 8px" }}>
                            <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}>
                              <tbody>
                                <tr>
                                  <td style={{ backgroundColor: c.bg, borderLeft: `4px solid ${c.bar}`, padding: "10px 12px", fontSize: 14, color: "#27272a" }}>
                                    <div style={{ fontWeight: 600 }}>{insight.title}</div>
                                    <div style={{ marginTop: 2, color: "#3f3f46" }}>{insight.body}</div>
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </td>
                        </tr>
                      );
                    })}
                    <tr>
                      <td style={{ padding: "16px 24px 8px", fontSize: 14, fontWeight: 600, color: "#18181b" }}>Your open tasks</td>
                    </tr>
                    {digest.tasks.length === 0 && (
                      <tr>
                        <td style={{ padding: "0 24px 16px", fontSize: 14, color: "#52525b" }}>Nothing open. Enjoy the quiet.</td>
                      </tr>
                    )}
                    {digest.tasks.map((t) => (
                      <tr key={t.id}>
                        <td style={{ padding: "8px 24px", borderTop: "1px solid #f4f4f5", fontSize: 14, color: "#27272a" }}>
                          <div style={{ fontWeight: 500 }}>{t.title}</div>
                          <div style={{ marginTop: 2, fontSize: 12, color: "#71717a" }}>
                            {[t.project, t.status, t.deadline ? `Due ${formatDate(t.deadline)}` : "No deadline"].filter(Boolean).join(" · ")}
                            {t.badge && (
                              <span style={{ marginLeft: 8, padding: "1px 6px", borderRadius: 4, fontWeight: 600, backgroundColor: BADGE_COLORS[t.badge.kind].bg, color: BADGE_COLORS[t.badge.kind].fg }}>
                                {t.badge.label}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {digest.hiddenTaskCount > 0 && (
                      <tr>
                        <td style={{ padding: "8px 24px", fontSize: 12, color: "#71717a" }}>+ {digest.hiddenTaskCount} more open tasks</td>
                      </tr>
                    )}
                    <tr>
                      <td style={{ padding: "16px 24px", borderTop: "1px solid #e4e4e7", fontSize: 12, color: "#a1a1aa" }}>
                        Sent by Task Control to {digest.member.email}.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  );
}

/** Renders the digest to a complete static HTML document. */
export function renderDigestHtml(digest: Digest): string {
  return `<!doctype html>${renderToStaticMarkup(<DigestEmail digest={digest} />)}`;
}
