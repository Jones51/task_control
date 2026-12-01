import { describe, expect, it } from "vitest";
import { taskSchema, taskInputSchema } from "@/types/domain";
import { inputToColumns, rowToTask, type TaskRow } from "./repository";

const U1 = "11111111-1111-4111-8111-111111111111";
const U2 = "22222222-2222-4222-8222-222222222222";
const U3 = "33333333-3333-4333-8333-333333333333";

const row: TaskRow = {
  id: U1,
  title: "Write docs",
  details: null,
  priority: 2,
  flag_color: "#EF4444",
  deadline: "2026-12-24",
  link: "https://example.com",
  created_at: "2026-12-01T10:00:00+00:00",
  updated_at: "2026-12-01T11:00:00+00:00",
  project: { id: U2, name: "Docs" },
  status: { id: U3, name: "Doing", category: "in_progress" },
  assignees: [
    { member: { id: U3, name: "Zed" } },
    { member: { id: U2, name: "Ana" } },
    { member: null },
  ],
};

describe("rowToTask", () => {
  it("maps snake_case rows to the Task domain shape", () => {
    const task = rowToTask(row);
    expect(taskSchema.safeParse(task).success).toBe(true);
    expect(task).toMatchObject({
      flagColor: "#EF4444",
      createdAt: row.created_at,
      project: { id: U2, name: "Docs" },
      status: { id: U3, name: "Doing", category: "in_progress" },
    });
  });

  it("sorts assignees by name and drops dangling members", () => {
    expect(rowToTask(row).assignees.map((a) => a.name)).toEqual(["Ana", "Zed"]);
  });

  it("keeps nullable relations null", () => {
    const task = rowToTask({ ...row, project: null, status: null, assignees: [], priority: null });
    expect(task.project).toBeNull();
    expect(task.status).toBeNull();
    expect(task.assignees).toEqual([]);
    expect(task.priority).toBeNull();
  });

  it("rejects an unknown status category", () => {
    expect(() => rowToTask({ ...row, status: { id: U3, name: "X", category: "weird" } })).toThrow();
  });
});

describe("inputToColumns", () => {
  it("maps camelCase input to columns and leaves out assignees", () => {
    const input = taskInputSchema.parse({ title: "  Hi ", projectId: U2, assigneeIds: [U1] });
    expect(inputToColumns(input)).toEqual({
      title: "Hi",
      details: null,
      project_id: U2,
      status_id: null,
      priority: null,
      flag_color: null,
      deadline: null,
      link: null,
    });
  });
});
