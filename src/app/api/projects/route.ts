import { lookupCollectionHandlers } from "@/features/lookups/server/handlers";
import { projectsRepository } from "@/features/lookups/server/repositories";
import { projectInputSchema } from "@/features/lookups/server/schemas";

export const { GET, POST } = lookupCollectionHandlers(projectsRepository, projectInputSchema);
