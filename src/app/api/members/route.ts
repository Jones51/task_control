import { lookupCollectionHandlers } from "@/features/lookups/server/handlers";
import { membersRepository } from "@/features/lookups/server/repositories";
import { memberInputSchema } from "@/features/lookups/server/schemas";

export const { GET, POST } = lookupCollectionHandlers(membersRepository, memberInputSchema);
