import { lookupItemHandlers } from "@/features/lookups/server/handlers";
import { statusesRepository } from "@/features/lookups/server/repositories";
import { statusInputSchema } from "@/features/lookups/server/schemas";

export const { PUT, DELETE } = lookupItemHandlers(statusesRepository, statusInputSchema);
