import "server-only";
import { prisma } from "@/lib/db";
import type { CompanyInput } from "./schema";

// すべての関数が第1引数に userId を受け取り、必ず where 条件に入れる。
// 他人のデータは「存在しない」のと同じ結果（null / false）を返す。

export async function listCompanies(userId: string) {
  const rows = await prisma.company.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { applications: true } } },
  });
  return rows.map(({ _count, ...company }) => ({
    ...company,
    applicationCount: _count.applications,
  }));
}

export async function getCompany(userId: string, id: string) {
  return prisma.company.findFirst({ where: { id, userId } });
}

export async function createCompany(userId: string, input: CompanyInput) {
  return prisma.company.create({ data: { ...input, userId } });
}

// update / delete は「取得してから所有者を確かめる」の2段階にせず、
// where に userId を入れた1回の操作で行う。変更件数が 0 なら他人のデータか存在しない
export async function updateCompany(
  userId: string,
  id: string,
  input: CompanyInput,
): Promise<boolean> {
  const { count } = await prisma.company.updateMany({ where: { id, userId }, data: input });
  return count > 0;
}

export async function deleteCompany(userId: string, id: string): Promise<boolean> {
  const { count } = await prisma.company.deleteMany({ where: { id, userId } });
  return count > 0;
}

/** 応募フォームの「企業」選択肢（自分の企業だけ） */
export async function listCompanyOptions(userId: string) {
  return prisma.company.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}
