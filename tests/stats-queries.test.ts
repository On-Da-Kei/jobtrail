import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { getStatsSource } from "@/features/stats/queries";
import { createUser, resetDb } from "./helpers/db";

const NOW = new Date("2026-12-17T03:00:00Z");

describe("getStatsSource（統計の材料）", () => {
  beforeEach(resetDb);

  it("自分の応募・選考ステップ・完了タスクだけを返す。完了タスクは直近の期間だけ", async () => {
    const a = await createUser();
    const b = await createUser();
    const make = async (userId: string, position: string) => {
      const company = await prisma.company.create({ data: { userId, name: "会社" } });
      return prisma.application.create({
        data: { userId, companyId: company.id, position, status: "INTERVIEWING", source: position },
      });
    };
    const appA = await make(a.id, "自分");
    const appB = await make(b.id, "他人");
    await prisma.interview.createMany({
      data: [
        { applicationId: appA.id, stage: "一次面接", result: "PASSED" },
        { applicationId: appB.id, stage: "他人の面接", result: "FAILED" },
      ],
    });
    await prisma.task.createMany({
      data: [
        { applicationId: appA.id, title: "最近", completedAt: new Date("2026-12-15T00:00:00Z") },
        { applicationId: appA.id, title: "古い", completedAt: new Date("2026-01-01T00:00:00Z") },
        { applicationId: appA.id, title: "未完了" },
        { applicationId: appB.id, title: "他人", completedAt: new Date("2026-12-15T00:00:00Z") },
      ],
    });

    const result = await getStatsSource(a.id, NOW);

    expect(result.apps).toHaveLength(1);
    expect(result.apps[0]).toMatchObject({ source: "自分", status: "INTERVIEWING" });
    expect(result.apps[0].interviews).toEqual([{ stage: "一次面接", result: "PASSED" }]);
    expect(result.completedTaskDates).toEqual([new Date("2026-12-15T00:00:00Z")]);
  });
});
