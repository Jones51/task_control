import { memberSchema, projectSchema, statusSchema } from "@/types/domain";
import { z } from "zod";

/** Body of POST/PUT /api/members. Derived from the domain schema. */
export const memberInputSchema = memberSchema.pick({ name: true, email: true }).extend({
  name: memberSchema.shape.name.trim(),
  // Emails are stored trimmed and lower-cased (see the members table).
  email: z.string().trim().toLowerCase().pipe(memberSchema.shape.email),
});
export type MemberInput = z.infer<typeof memberInputSchema>;

/** Body of POST/PUT /api/projects. */
export const projectInputSchema = projectSchema.pick({ name: true }).extend({
  name: projectSchema.shape.name.trim(),
});
export type ProjectInput = z.infer<typeof projectInputSchema>;

/** Body of POST/PUT /api/statuses. */
export const statusInputSchema = statusSchema.pick({ name: true, category: true, position: true }).extend({
  name: statusSchema.shape.name.trim(),
});
export type StatusInput = z.infer<typeof statusInputSchema>;
