import { z } from "zod";

/** Body of POST /api/insights. Task data is never accepted from the client. */
export const insightsRequestSchema = z.object({ memberId: z.uuid() }).strict();
export type InsightsRequest = z.infer<typeof insightsRequestSchema>;
