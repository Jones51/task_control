import { statusCategorySchema, type Member, type Project, type Status } from "@/types/domain";
import type { Db, LookupRepository } from "./handlers";
import { NotFoundError, unwrap } from "./http";
import type { MemberInput, ProjectInput, StatusInput } from "./schemas";

interface MemberRow {
  id: string;
  name: string;
  email: string;
  user_id: string | null;
  created_at: string;
}
interface ProjectRow {
  id: string;
  name: string;
  created_at: string;
}
interface StatusRow {
  id: string;
  name: string;
  category: string;
  position: number;
}

export const rowToMember = (r: MemberRow): Member => ({
  id: r.id,
  name: r.name,
  email: r.email,
  userId: r.user_id,
  createdAt: r.created_at,
});
export const rowToProject = (r: ProjectRow): Project => ({ id: r.id, name: r.name, createdAt: r.created_at });
export const rowToStatus = (r: StatusRow): Status => ({
  id: r.id,
  name: r.name,
  category: statusCategorySchema.parse(r.category),
  position: r.position,
});

/**
 * Builds the CRUD repository for a lookup table. The three lookups differ only
 * in table name, ordering, row mapping and the columns written.
 */
function createLookupRepository<Row, T, I>(config: {
  table: string;
  order: string[];
  map: (row: Row) => T;
  toColumns: (input: I) => Record<string, unknown>;
  label: string;
}): LookupRepository<T, I> {
  const { table, order, map, toColumns, label } = config;
  return {
    async list(db: Db) {
      let query = db.from(table).select("*");
      for (const column of order) query = query.order(column, { ascending: true });
      return (unwrap(await query) as Row[]).map(map);
    },
    async create(db: Db, input: I) {
      const row = unwrap(await db.from(table).insert(toColumns(input)).select("*").single());
      return map(row as Row);
    },
    async update(db: Db, id: string, input: I) {
      const row = unwrap(await db.from(table).update(toColumns(input)).eq("id", id).select("*").maybeSingle());
      if (!row) throw new NotFoundError(label);
      return map(row as Row);
    },
    async remove(db: Db, id: string) {
      const rows = unwrap(await db.from(table).delete().eq("id", id).select("id"));
      if (!rows || rows.length === 0) throw new NotFoundError(label);
    },
  };
}

export const membersRepository = createLookupRepository<MemberRow, Member, MemberInput>({
  table: "members",
  order: ["name"],
  map: rowToMember,
  toColumns: ({ name, email }) => ({ name, email }),
  label: "Member",
});

export const projectsRepository = createLookupRepository<ProjectRow, Project, ProjectInput>({
  table: "projects",
  order: ["name"],
  map: rowToProject,
  toColumns: ({ name }) => ({ name }),
  label: "Project",
});

export const statusesRepository = createLookupRepository<StatusRow, Status, StatusInput>({
  table: "statuses",
  order: ["position", "name"],
  map: rowToStatus,
  toColumns: ({ name, category, position }) => ({ name, category, position }),
  label: "Status",
});
