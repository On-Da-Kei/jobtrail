import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { getCalendarEvents } from "@/features/calendar/queries";
import { createUser, resetDb } from "./helpers/db";

const START = new Date("2026-11-29T15:00:00Z");
const END = new Date("2027-01-03T15:00:00Z");

describe("getCalendarEvents（カレンダーの予定）", () => {
  beforeEach(resetDb);

  it("自分の選考ステップとタスクのうち、範囲内（start を含み end を含まない）だけを返す", async () => {
    const a = await createUser();
    const b = await createUser();
    const make = async (userId: string, name: string) => {
      const company = await prisma.company.create({ data: { userId, name } });
      return prisma.application.create({ data: { userId, companyId: company.id, position: "職種" } });
    };
    const appA = await make(a.id, "自分の会社");
    const appB = await make(b.id, "他人の会社");

    await prisma.interview.createMany({
      data: [
        { applicationId: appA.id, stage: "一次面接", scheduledAt: START },
        { applicationId: appA.id, stage: "範囲外", scheduledAt: END },
        { applicationId: appA.id, stage: "日時なし" },
        { applicationId: appB.id, stage: "他人の面接", scheduledAt: new Date("2026-12-10T01:00:00Z") },
      ],
    });
    await prisma.task.createMany({
      data: [
        { applicationId: appA.id, title: "ES 提出", dueAt: new Date("2026-12-20T14:59:00Z") },
        { applicationId: appA.id, title: "完了済み", dueAt: new Date("2026-12-05T00:00:00Z"), completedAt: new Date() },
        { applicationId: appA.id, title: "締め切りなし" },
        { applicationId: appB.id, title: "他人のタスク", dueAt: new Date("2026-12-10T01:00:00Z") },
      ],
    });

    const events = await getCalendarEvents(a.id, START, END);

    expect(events.map((e) => [e.kind, e.title, e.company, e.done]).sort()).toEqual(
      [
        ["interview", "一次面接", "自分の会社", false],
        ["task", "ES 提出", "自分の会社", false],
        ["task", "完了済み", "自分の会社", true],
      ].sort(),
    );
    expect(events.every((e) => e.applicationId === appA.id)).toBe(true);
  });
});
