import "server-only";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import type { ListParams } from "./list-params";
import type { ApplicationInput } from "./schema";
import { IN_PROGRESS, IN_PROGRESS_STATUSES } from "./status";

// すべての関数が第1引数に userId を受け取り、必ず where 条件に入れる。
// 他人のデータは「存在しない」のと同じ結果（null / false）を返す。

export async function listApplications(userId: string, params: ListParams) {
  const orderBy =
    params.sort === "appliedAt"
      ? // 応募日が未入力のものは、どちらの向きでも最後にする
        { appliedAt: { sort: params.order, nulls: "last" as const } }
      : { [params.sort]: params.order };

  return prisma.application.findMany({
    where: {
      userId,
      ...(params.status === IN_PROGRESS
        ? { status: { in: IN_PROGRESS_STATUSES } }
        : params.status
          ? { status: params.status }
          : {}),
    },
    orderBy: [orderBy, { updatedAt: "desc" }],
  });
}

/**
 * カンバンに並べる応募。会社名と「now 以降で一番近い面接」を1件だけ含める。
 * 並びは優先度の高い順 → 更新日の新しい順（列の中の並び順になる）
 */
export async function listBoardApplications(userId: string, now: Date) {
  return prisma.application.findMany({
    where: { userId },
    orderBy: [{ priority: "asc" }, { updatedAt: "desc" }],
    select: {
      id: true,
      position: true,
      status: true,
      priority: true,
      companyName: true,
      interviews: {
        where: { scheduledAt: { gte: now } },
        orderBy: { scheduledAt: "asc" },
        take: 1,
        select: { stage: true, scheduledAt: true },
      },
    },
  });
}

/**
 * 自分の応募を、選考ステップとタスクつきで取得する。他人の応募・存在しない応募は null。
 * interviews などの子テーブルを扱う処理は、まずこの関数で所有者を確かめる
 */
export async function getOwnedApplication(userId: string, id: string) {
  return prisma.application.findFirst({
    where: { id, userId },
    include: {
      interviews: { orderBy: [{ scheduledAt: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }] },
      // 未完了を先に、その中は締め切りの近い順（締め切りなしは後ろ）
      tasks: {
        orderBy: [
          { completedAt: { sort: "asc", nulls: "first" } },
          { dueAt: { sort: "asc", nulls: "last" } },
          { createdAt: "asc" },
        ],
      },
    },
  });
}

export async function createApplication(userId: string, input: ApplicationInput): Promise<string> {
  const created = await prisma.application.create({ data: { ...input, userId } });
  return created.id;
}

/** 自分の応募を書き換える。他人の応募・存在しない応募なら false */
export async function updateApplication(
  userId: string,
  id: string,
  input: ApplicationInput,
): Promise<boolean> {
  const { count } = await prisma.application.updateMany({ where: { id, userId }, data: input });
  return count > 0;
}

/**
 * 選考状況だけを変える（カンバンでカードを動かしたとき）。
 * フォーム全体の updateApplication とは分け、他の項目を巻き込まないようにする
 */
export async function updateApplicationStatus(
  userId: string,
  id: string,
  status: ApplicationStatus,
): Promise<boolean> {
  const { count } = await prisma.application.updateMany({ where: { id, userId }, data: { status } });
  return count > 0;
}

export async function deleteApplication(userId: string, id: string): Promise<boolean> {
  const { count } = await prisma.application.deleteMany({ where: { id, userId } });
  return count > 0;
}
