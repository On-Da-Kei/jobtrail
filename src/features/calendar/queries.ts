import "server-only";
import { prisma } from "@/lib/db";

export type CalendarEvent = {
  id: string;
  kind: "interview" | "task";
  at: Date;
  title: string;
  company: string;
  applicationId: string;
  done: boolean; // タスクは完了済みか。選考ステップは結果が出ているか
};

/**
 * start〜end（end は含まない）の、自分の選考ステップ（日時あり）とタスク（締め切りあり）。
 * どちらも user_id を持たないので、親の応募をたどって持ち主を確かめる
 */
export async function getCalendarEvents(userId: string, start: Date, end: Date): Promise<CalendarEvent[]> {
  const application = { select: { id: true, company: { select: { name: true } } } } as const;
  const [interviews, tasks] = await Promise.all([
    prisma.interview.findMany({
      where: { application: { userId }, scheduledAt: { gte: start, lt: end } },
      select: { id: true, stage: true, scheduledAt: true, result: true, application },
    }),
    prisma.task.findMany({
      where: { application: { userId }, dueAt: { gte: start, lt: end } },
      select: { id: true, title: true, dueAt: true, completedAt: true, application },
    }),
  ]);

  return [
    ...interviews.flatMap((i) =>
      i.scheduledAt
        ? [{ id: i.id, kind: "interview" as const, at: i.scheduledAt, title: i.stage, company: i.application.company.name, applicationId: i.application.id, done: i.result !== "PENDING" }]
        : [],
    ),
    ...tasks.flatMap((t) =>
      t.dueAt
        ? [{ id: t.id, kind: "task" as const, at: t.dueAt, title: t.title, company: t.application.company.name, applicationId: t.application.id, done: t.completedAt !== null }]
        : [],
    ),
  ];
}
