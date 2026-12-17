import "server-only";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import type { ListParams } from "./list-params";
import type { ApplicationInput } from "./schema";
import { IN_PROGRESS, IN_PROGRESS_STATUSES } from "./status";

// すべての関数が第1引数に userId を受け取り、必ず where 条件に入れる。
// 他人のデータは「存在しない」のと同じ結果（null / false / NOT_FOUND）を返す。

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
    include: { company: { select: { id: true, name: true } } },
  });
}

/**
 * 自分の応募を、企業と選考ステップつきで取得する。他人の応募・存在しない応募は null。
 * interviews などの子テーブルを扱う処理は、まずこの関数で所有者を確かめる
 */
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
      company: { select: { name: true } },
      interviews: {
        where: { scheduledAt: { gte: now } },
        orderBy: { scheduledAt: "asc" },
        take: 1,
        select: { stage: true, scheduledAt: true },
      },
    },
  });
}

export async function getOwnedApplication(userId: string, id: string) {
  return prisma.application.findFirst({
    where: { id, userId },
    include: {
      company: true,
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

/** 指定した企業が自分のものか（他人の企業に応募を付けられないようにする） */
async function ownsCompany(userId: string, companyId: string): Promise<boolean> {
  return (await prisma.company.count({ where: { id: companyId, userId } })) > 0;
}

export type CreateApplicationResult =
  | { ok: true; id: string }
  | { ok: false; error: "COMPANY_NOT_FOUND" };

export async function createApplication(
  userId: string,
  input: ApplicationInput,
): Promise<CreateApplicationResult> {
  if (!(await ownsCompany(userId, input.companyId))) {
    return { ok: false, error: "COMPANY_NOT_FOUND" };
  }
  const created = await prisma.application.create({ data: { ...input, userId } });
  return { ok: true, id: created.id };
}

export type UpdateApplicationResult =
  | { ok: true }
  | { ok: false; error: "NOT_FOUND" | "COMPANY_NOT_FOUND" };

export async function updateApplication(
  userId: string,
  id: string,
  input: ApplicationInput,
): Promise<UpdateApplicationResult> {
  // まず「その応募が自分のものか」、次に「付け替え先の企業が自分のものか」の順に確かめる
  if ((await prisma.application.count({ where: { id, userId } })) === 0) {
    return { ok: false, error: "NOT_FOUND" };
  }
  if (!(await ownsCompany(userId, input.companyId))) {
    return { ok: false, error: "COMPANY_NOT_FOUND" };
  }
  // 確認と更新の間に削除されることもあるので、更新の where にも userId を入れておく
  const { count } = await prisma.application.updateMany({ where: { id, userId }, data: input });
  return count > 0 ? { ok: true } : { ok: false, error: "NOT_FOUND" };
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
