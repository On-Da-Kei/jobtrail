import "server-only";
import { prisma } from "@/lib/db";
import type { InterviewInput } from "./schema";

// interviews テーブルは user_id を持たない。親の application をたどって所有者を確かめる。
// 他人のデータは「存在しない」のと同じ結果（false）を返す。

/** 自分の応募に選考ステップを追加する。他人の応募・存在しない応募なら false */
export async function createInterview(
  userId: string,
  applicationId: string,
  input: InterviewInput,
): Promise<boolean> {
  const owned = await prisma.application.count({ where: { id: applicationId, userId } });
  if (owned === 0) return false;
  await prisma.interview.create({ data: { ...input, applicationId } });
  return true;
}

export async function updateInterview(
  userId: string,
  id: string,
  input: InterviewInput,
): Promise<boolean> {
  const { count } = await prisma.interview.updateMany({
    where: { id, application: { userId } },
    data: input,
  });
  return count > 0;
}

export async function deleteInterview(userId: string, id: string): Promise<boolean> {
  const { count } = await prisma.interview.deleteMany({ where: { id, application: { userId } } });
  return count > 0;
}
