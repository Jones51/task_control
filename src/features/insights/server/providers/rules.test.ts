// @vitest-environment node
import { describe, expect, it } from "vitest";
import { insightSchema, type InsightType } from "@/types/domain";
import { MEMBER, overloadedMemberTasks, task, TODAY } from "../test-fixtures";
import { buildRuleInsights, rulesProvider } from "./rules";

const ORDER: InsightType[] = ["danger", "warn", "info", "success"];

const run = (tasks = overloadedMemberTasks()) => buildRuleInsights({ tasks, today: TODAY });
const byType = (type: InsightType, tasks = overloadedMemberTasks()) => run(tasks).filter((i) => i.type === type);

function expectWellFormed(insights: ReturnType<typeof run>) {
  for (const item of insights) {
    expect(insightSchema.safeParse(item).success).toBe(true);
    expect(item.title.split(/\s+/).length).toBeLessThanOrEqual(6);
  }
  const ranks = insights.map((i) => ORDER.indexOf(i.type));
  expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
}

describe("buildRuleInsights · overloaded member (seed scenario)", () => {
  it("returns 3-5 well-formed insights ordered danger → warn → info → success", () => {
    const insights = run();
    expect(insights.length).toBeGreaterThanOrEqual(3);
    expect(insights.length).toBeLessThanOrEqual(5);
    expectWellFormed(insights);
    expect(insights.map((i) => i.type)).toEqual(["danger", "warn", "info", "success"]);
  });

  it("reports overdue count, the worst lateness and the high-priority ones", () => {
    const [overdue] = byType("danger");
    expect(overdue.title).toBe("4 overdue tasks");
    expect(overdue.body).toContain('"Replace legacy map SDK on tracking screen", 20 days late');
    expect(overdue.body).toContain('"Add offline mode to task list"');
    expect(overdue.body).toContain('"Fix crash when opening attachments on Android 14"');
    expect(overdue.body).toMatch(/High priority/);
  });

  it("reports tasks due in the next 7 days", () => {
    const [soon] = byType("warn");
    expect(soon.title).toBe("1 task due this week");
    expect(soon.body).toBe('"Prepare offline sync load test" is due in 4 days.');
  });

  it("flags project concentration", () => {
    const [focus] = byType("info");
    expect(focus.title).toBe("Workload focused on Mobile App");
    expect(focus.body).toContain("All 9 open tasks are in Mobile App");
  });

  it("acknowledges recent completions", () => {
    const [done] = byType("success");
    expect(done.title).toBe("1 task completed recently");
    expect(done.body).toContain('"Ship biometric login on iOS"');
  });

  it("is exposed through the provider interface", async () => {
    const insights = await rulesProvider.generate({ member: MEMBER, tasks: overloadedMemberTasks(), today: TODAY });
    expect(rulesProvider.name).toBe("rules");
    expect(insights).toEqual(run());
  });
});

describe("buildRuleInsights · individual rules", () => {
  it("ignores done tasks when counting overdue", () => {
    const tasks = [task({ due: -3, status: "done" }), task({ due: -1, title: "Late one", priority: 3 })];
    const [overdue] = byType("danger", tasks);
    expect(overdue.title).toBe("1 overdue task");
    expect(overdue.body).toBe('"Late one" is 1 day late.');
  });

  it("treats a task without status as open", () => {
    const [overdue] = byType("danger", [task({ status: null, due: -2, title: "No status" })]);
    expect(overdue.body).toContain('"No status"');
  });

  it("puts a single high-priority overdue task first", () => {
    const [overdue] = byType("danger", [task({ due: -6, priority: 1, title: "Urgent" })]);
    expect(overdue.body).toBe('"Urgent" is 6 days late. It is high priority, so tackle it first.');
  });

  it("counts today and +7 as due this week, but not +8", () => {
    const tasks = [
      task({ due: 0, title: "Today" }),
      task({ due: 7, title: "Edge" }),
      task({ due: 8, title: "Next week" }),
      task({ due: 1, title: "Tomorrow", status: "done" }),
    ];
    const [soon] = byType("warn", tasks);
    expect(soon.title).toBe("2 tasks due this week");
    expect(soon.body).toBe('Next up: "Today", due today. Also coming: "Edge".');
  });

  it("only flags concentration above 50% of open tasks", () => {
    const even = [
      task({ project: "Website" }),
      task({ project: "Website" }),
      task({ project: "Onboarding" }),
      task({ project: "Onboarding" }),
    ];
    expect(run(even).some((i) => i.title.startsWith("Workload focused"))).toBe(false);

    const skewed = [...even, task({ project: "Website" })];
    const focus = run(skewed).find((i) => i.title.startsWith("Workload focused"));
    expect(focus?.body).toBe("3 of 5 open tasks (60%) are in Website. Consider whether some of that work can be shared.");
  });

  it("needs at least 3 open tasks before flagging concentration", () => {
    const tasks = [task({ project: "Website" }), task({ project: "Website" })];
    expect(run(tasks).some((i) => i.title.startsWith("Workload focused"))).toBe(false);
  });

  it("flags under-defined open tasks (no deadline and no status, or no priority and no deadline)", () => {
    const tasks = [
      task({ title: "No date no status", due: null, status: null }),
      task({ title: "No date no priority", due: null, priority: null }),
      task({ title: "No date but defined", due: null }),
      task({ title: "Done and vague", due: null, status: "done", priority: null }),
    ];
    const vague = run(tasks).find((i) => i.title.endsWith("need more detail"));
    expect(vague?.title).toBe("2 tasks need more detail");
    expect(vague?.body).toContain('"No date no status" and "No date no priority" are missing');
    expect(vague?.body).not.toContain("No date but defined");
    expect(vague?.body).not.toContain("Done and vague");
  });

  it("lists at most 3 titles and summarises the rest", () => {
    const tasks = Array.from({ length: 5 }, (_, i) => task({ title: `T${i}`, due: -1 - i }));
    const [overdue] = byType("danger", tasks);
    expect(overdue.body).toContain('"T4", 5 days late');
  });

  it("falls back to all completed tasks when none are recent", () => {
    const tasks = [task({ status: "done", updated: -40, title: "Old win" })];
    const done = run(tasks).find((i) => i.title === "1 task completed");
    expect(done?.body).toBe('Completed so far: "Old win".');
  });
});

describe("buildRuleInsights · quiet and empty workloads", () => {
  it("says all clear and adds a workload summary when nothing needs attention", () => {
    const tasks = [
      task({ project: "Website", due: 20, status: "in_progress", title: "Later A" }),
      task({ project: "Onboarding", due: 30, title: "Later B" }),
      task({ status: "done", updated: -2, title: "Shipped" }),
    ];
    const insights = run(tasks);
    expectWellFormed(insights);
    expect(insights.map((i) => i.title)).toEqual(["2 open tasks", "1 task completed recently", "All clear"]);
    expect(insights[0].body).toBe('1 in progress, 1 not started, 0 blocked. Next deadline: "Later A" in 20 days.');
    expect(insights[2].body).toBe("Nothing is overdue, due this week or missing key details.");
  });

  it("handles a member whose work is all done", () => {
    const insights = run([task({ status: "done", updated: 0, title: "Finished" })]);
    expect(insights.map((i) => i.type)).toEqual(["success", "success"]);
    expect(insights[1].body).toBe("No open tasks. Everything assigned is done.");
  });

  it("handles a member with no tasks", () => {
    expect(run([])).toEqual([
      { type: "info", title: "No tasks assigned yet", body: expect.any(String) as string },
    ]);
  });

  it("never returns more than 5 insights", () => {
    const tasks = [
      ...overloadedMemberTasks(),
      task({ title: "Vague", due: null, status: null, priority: null }),
    ];
    const insights = run(tasks);
    expect(insights).toHaveLength(5);
    expectWellFormed(insights);
  });

  it("clips very long titles so bodies stay within the schema", () => {
    const long = "x".repeat(300);
    const tasks = Array.from({ length: 4 }, () => task({ title: long, due: -1, priority: 1 }));
    expectWellFormed(run(tasks));
  });

  it("rejects an invalid today date", () => {
    expect(() => buildRuleInsights({ tasks: [], today: "not-a-date" })).toThrow();
  });
});
