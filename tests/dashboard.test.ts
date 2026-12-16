import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { getStatusCounts, getUpcomingInterviews } from "@/features/dashboard/queries";
import { createUser, resetDb } from "./helpers/db";

const NOW = new Date("2026-12-16T03:00:00Z"); // 日本時間 12/16 12:00

async function createApp(userId: string, status: "APPLIED" | "INTERVIEWING" | "OFFERED", position = "職種") {
  const company = await prisma.company.create({ data: { userId, name: `${position}の会社` } });
  return prisma.application.create({
    data: { userId, companyId: company.id, position, status },
  });
}

describe("getStatusCounts（選考状況ごとの応募数）", () => {
  beforeEach(resetDb);

  it("自分の応募だけを数え、0件の選考状況も 0 として返す", async () => {
    const a = await createUser();
    const b = await createUser();
    await createApp(a.id, "INTERVIEWING");
    await createApp(a.id, "INTERVIEWING");
    await createApp(a.id, "OFFERED");
    await createApp(b.id, "INTERVIEWING");

    expect(await getStatusCounts(a.id)).toEqual({
      CONSIDERING: 0,
      APPLIED: 0,
      DOCUMENT_SCREENING: 0,
      INTERVIEWING: 2,
      OFFERED: 1,
      REJECTED: 0,
      DECLINED: 0,
    });
  });
});

describe("getUpcomingInterviews（直近の面接）", () => {
  beforeEach(resetDb);

  it("現在以降の自分の面接だけを、近い順に返す（過去・日時未定・他人の面接は含まない）", async () => {
    const a = await createUser();
    const b = await createUser();
    const appA = await createApp(a.id, "INTERVIEWING", "自分の応募");
    const appB = await createApp(b.id, "INTERVIEWING", "他人の応募");

    await prisma.interview.createMany({
      data: [
        { applicationId: appA.id, stage: "過去", scheduledAt: new Date("2026-12-15T01:00:00Z") },
        { applicationId: appA.id, stage: "最終面接", scheduledAt: new Date("2026-12-25T01:00:00Z") },
        { applicationId: appA.id, stage: "二次面接", scheduledAt: new Date("2026-12-18T01:00:00Z") },
        { applicationId: appA.id, stage: "日時未定", scheduledAt: null },
        { applicationId: appB.id, stage: "他人", scheduledAt: new Date("2026-12-17T01:00:00Z") },
      ],
    });

    const result = await getUpcomingInterviews(a.id, NOW);

    expect(result.map((i) => i.stage)).toEqual(["二次面接", "最終面接"]);
    expect(result[0].application.position).toBe("自分の応募");
    expect(result[0].application.company.name).toBe("自分の応募の会社");
  });

  it("件数は limit まで（既定は5件）", async () => {
    const a = await createUser();
    const app = await createApp(a.id, "INTERVIEWING");
    await prisma.interview.createMany({
      data: Array.from({ length: 7 }, (_, i) => ({
        applicationId: app.id,
        stage: `面接${i + 1}`,
        scheduledAt: new Date(NOW.getTime() + (i + 1) * 86_400_000),
      })),
    });

    expect(await getUpcomingInterviews(a.id, NOW)).toHaveLength(5);
    expect(await getUpcomingInterviews(a.id, NOW, 2)).toHaveLength(2);
  });
});
