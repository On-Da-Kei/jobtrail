import "server-only";
import { prisma } from "@/lib/db";
import { dueSoonLimit } from "./due";
import type { TaskInput } from "./schema";

// tasks テーブルは user_id を持たない。選考ステップと同じく、親の application をたどって
// 所有者を確かめる。他人のデータは「存在しない」のと同じ結果（false）を返す。

const withApplication = {
  application: {
    select: { id: true, position: true, company: { select: { name: true } } },
  },
} as const;

/** 自分の応募にタスクを追加する。他人の応募・存在しない応募なら false */
export async function createTask(
  userId: string,
  applicationId: string,
  input: TaskInput,
): Promise<boolean> {
  const owned = await prisma.application.count({ where: { id: applicationId, userId } });
  if (owned === 0) return false;
  await prisma.task.create({ data: { ...input, applicationId } });
  return true;
}

export async function updateTask(userId: string, id: string, input: TaskInput): Promise<boolean> {
  const { count } = await prisma.task.updateMany({
    where: { id, application: { userId } },
    data: input,
  });
  return count > 0;
}

/** 完了にする（完了日時を now にする）／未完了に戻す（null にする） */
export async function setTaskCompleted(
  userId: string,
  id: string,
  completed: boolean,
  now: Date,
): Promise<boolean> {
  const { count } = await prisma.task.updateMany({
    where: { id, application: { userId } },
    data: { completedAt: completed ? now : null },
  });
  return count > 0;
}

export async function deleteTask(userId: string, id: string): Promise<boolean> {
  const { count } = await prisma.task.deleteMany({ where: { id, application: { userId } } });
  return count > 0;
}

/**
 * タスクの一覧。
 * - open（未完了）：締め切りの近い順、締め切りなしは最後、同じなら作成順
 * - done（完了）：完了にした日時の新しい順
 */
export async function listTasks(userId: string, view: "open" | "done") {
  return prisma.task.findMany({
    where: {
      application: { userId },
      completedAt: view === "open" ? null : { not: null },
    },
    orderBy:
      view === "open"
        ? [{ dueAt: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }]
        : [{ completedAt: "desc" }],
    include: withApplication,
  });
}

/** 期限が近いタスク：未完了で、期限切れか、now から days 日以内に締め切りがあるもの */
export async function getDueSoonTasks(userId: string, now: Date, days?: number) {
  return prisma.task.findMany({
    where: {
      application: { userId },
      completedAt: null,
      // lt の条件は NULL に当てはまらないので、締め切りなしのタスクは自然に除かれる
      dueAt: { lt: dueSoonLimit(now, days) },
    },
    orderBy: { dueAt: "asc" },
    include: withApplication,
  });
}
