import { lookupCollectionHandlers } from "@/features/lookups/server/handlers";
import { statusesRepository } from "@/features/lookups/server/repositories";
import { statusInputSchema } from "@/features/lookups/server/schemas";

export const { GET, POST } = lookupCollectionHandlers(statusesRepository, statusInputSchema);
