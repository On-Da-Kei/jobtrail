import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db";
import {
  DEMO_APPLICATIONS,
  DEMO_COMPANIES,
  DEMO_INTERVIEWS,
  DEMO_TASKS,
  type DemoAt,
} from "./demo-data";

/** ゲストの寿命。作ってからこの時間がたったら、ログインできなくなり、データも消す */
export const GUEST_TTL_MS = 24 * 60 * 60 * 1000;

export function isGuestExpired(createdAt: Date, now: Date): boolean {
  return now.getTime() - createdAt.getTime() >= GUEST_TTL_MS;
}

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** now の日本時間の日付を基準に、相対日を Date に直す関数を作る */
function relativeDates(now: Date) {
  const jst = new Date(now.getTime() + JST_OFFSET_MS);
  const [y, m, d] = [jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate()];
  return {
    /** 日付だけの列（@db.Date）用：日本時間の日付を UTC の0時で表す（アプリ全体の決まり） */
    date: (day: number) => new Date(Date.UTC(y, m, d + day)),
    /** 日時の列用：日本時間の day 日後の time を、UTC の時刻に直す */
    at: ({ day, time }: DemoAt) => {
      const [hh, mm] = time.split(":").map(Number);
      return new Date(Date.UTC(y, m, d + day, hh, mm) - JST_OFFSET_MS);
    },
  };
}

/**
 * ゲストのユーザー・デモデータ・セッションを1つのトランザクションで作る。
 * 途中で失敗しても、データのない半端なゲストが残らないようにするため。
 */
export async function createGuest(now: Date) {
  const { date, at } = relativeDates(now);
  const userId = randomUUID();
  const companyIds = DEMO_COMPANIES.map(() => randomUUID());
  const applicationIds = DEMO_APPLICATIONS.map(() => randomUUID());
  // Auth.js が DB セッションを作るときと同じ作り方（@auth/core の generateSessionToken）
  const sessionToken = randomUUID();
  const expires = new Date(now.getTime() + GUEST_TTL_MS);

  await prisma.$transaction([
    prisma.user.create({ data: { id: userId, name: "ゲスト", isGuest: true, createdAt: now } }),
    prisma.company.createMany({
      data: DEMO_COMPANIES.map((c, i) => ({
        id: companyIds[i],
        userId,
        name: c.name,
        industry: c.industry,
        memo: c.memo,
        createdAt: date(c.created),
      })),
    }),
    prisma.application.createMany({
      data: DEMO_APPLICATIONS.map((a, i) => ({
        id: applicationIds[i],
        userId,
        companyId: companyIds[a.company],
        position: a.position,
        status: a.status,
        source: a.source,
        appliedAt: a.applied === undefined ? null : date(a.applied),
        salaryMin: a.salary?.[0],
        salaryMax: a.salary?.[1],
        priority: a.priority,
        createdAt: date((a.applied ?? a.updated.day) - 1),
        updatedAt: at(a.updated),
      })),
    }),
    prisma.interview.createMany({
      data: DEMO_INTERVIEWS.map((iv) => ({
        applicationId: applicationIds[iv.application],
        stage: iv.stage,
        scheduledAt: at(iv.at),
        result: iv.result,
        memo: iv.memo,
      })),
    }),
    prisma.task.createMany({
      data: DEMO_TASKS.map((t) => ({
        applicationId: applicationIds[t.application],
        title: t.title,
        dueAt: t.due ? at(t.due) : null,
        completedAt: t.done ? at(t.done) : null,
      })),
    }),
    prisma.session.create({ data: { sessionToken, userId, expires } }),
  ]);

  return { userId, sessionToken, expires };
}

/** 作ってから24時間を過ぎたゲストを消す。データとセッションは外部キーの cascade で一緒に消える */
export async function deleteExpiredGuests(now: Date): Promise<number> {
  const { count } = await prisma.user.deleteMany({
    where: { isGuest: true, createdAt: { lte: new Date(now.getTime() - GUEST_TTL_MS) } },
  });
  return count;
}
