import { lookupItemHandlers } from "@/features/lookups/server/handlers";
import { projectsRepository } from "@/features/lookups/server/repositories";
import { projectInputSchema } from "@/features/lookups/server/schemas";

export const { PUT, DELETE } = lookupItemHandlers(projectsRepository, projectInputSchema);
