/**
 * Domain contract shared by every feature (tasks, my-tasks, settings,
 * insights, notifications, mcp). The database schema in
 * supabase/migrations must match these shapes.
 *
 * Changes to this file go through the orchestrator, not feature branches.
 */
import { z } from "zod";

// ── Primitives ──────────────────────────────────────────────────────────────

/** Calendar date as stored in Postgres `date`: "YYYY-MM-DD". */
export const isoDateSchema = z.iso.date();

/** Hex color used for the visual flag on a task, e.g. "#EF4444". */
export const flagColorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

/**
 * External link on a task. Only http(s), so a stored link can never be a
 * `javascript:` URL. Mirrors the CHECK constraint on tasks.link.
 */
export const linkSchema = z.url({ protocol: /^https?$/i }).max(2048);

/** 1 = high, 2 = medium, 3 = low. */
export const prioritySchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type Priority = z.infer<typeof prioritySchema>;

/**
 * Every status belongs to a category, so the app never has to guess
 * "is this done?" from a free-text status name.
 */
export const statusCategorySchema = z.enum(["todo", "in_progress", "blocked", "done"]);
export type StatusCategory = z.infer<typeof statusCategorySchema>;

// ── Lookup entities ─────────────────────────────────────────────────────────

/**
 * A person tasks can be assigned to. `userId` links to auth.users once the
 * person signs in; members can exist before they ever log in.
 */
export const memberSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(120),
  email: z.email(),
  userId: z.uuid().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});
export type Member = z.infer<typeof memberSchema>;

export const projectSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(80),
  createdAt: z.iso.datetime({ offset: true }),
});
export type Project = z.infer<typeof projectSchema>;

export const statusSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(40),
  category: statusCategorySchema,
  position: z.number().int(),
});
export type Status = z.infer<typeof statusSchema>;

// ── Task ────────────────────────────────────────────────────────────────────

/** Task as returned by the API, with lookups resolved. */
export const taskSchema = z.object({
  id: z.uuid(),
  title: z.string().min(1).max(300),
  details: z.string().max(5000).nullable(),
  project: projectSchema.pick({ id: true, name: true }).nullable(),
  status: statusSchema.pick({ id: true, name: true, category: true }).nullable(),
  assignees: z.array(memberSchema.pick({ id: true, name: true })),
  priority: prioritySchema.nullable(),
  flagColor: flagColorSchema.nullable(),
  deadline: isoDateSchema.nullable(),
  link: linkSchema.nullable(),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});
export type Task = z.infer<typeof taskSchema>;

/** Payload accepted by POST /api/tasks and PUT /api/tasks/:id. */
export const taskInputSchema = z.object({
  title: z.string().trim().min(1).max(300),
  details: z.string().trim().max(5000).nullable().default(null),
  projectId: z.uuid().nullable().default(null),
  statusId: z.uuid().nullable().default(null),
  assigneeIds: z.array(z.uuid()).max(20).default([]),
  priority: prioritySchema.nullable().default(null),
  flagColor: flagColorSchema.nullable().default(null),
  deadline: isoDateSchema.nullable().default(null),
  link: linkSchema.nullable().default(null),
});
export type TaskInput = z.infer<typeof taskInputSchema>;

// ── Insights ────────────────────────────────────────────────────────────────

export const insightTypeSchema = z.enum(["danger", "warn", "info", "success"]);
export type InsightType = z.infer<typeof insightTypeSchema>;

export const insightSchema = z.object({
  type: insightTypeSchema,
  title: z.string().min(1).max(80),
  body: z.string().min(1).max(600),
});
export type Insight = z.infer<typeof insightSchema>;

export const insightsResultSchema = z.object({
  insights: z.array(insightSchema).min(1).max(6),
  /** Which provider produced the result: "rules", "gemini", "anthropic"... */
  source: z.string(),
});
export type InsightsResult = z.infer<typeof insightsResultSchema>;

// ── API errors ──────────────────────────────────────────────────────────────

/** Every API route returns this shape on failure. */
export const apiErrorSchema = z.object({
  error: z.object({
    code: z.enum(["unauthorized", "forbidden", "not_found", "invalid_input", "rate_limited", "internal"]),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
