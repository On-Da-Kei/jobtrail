import "server-only";
import { STATUSES, type ApplicationStatus } from "@/features/applications/status";
import { prisma } from "@/lib/db";

/**
 * 選考状況ごとの応募数。0件の選考状況も 0 として含める
 * （画面側で「ない項目」を気にしなくて済むように）
 */
export async function getStatusCounts(userId: string): Promise<Record<ApplicationStatus, number>> {
  // GROUP BY status で、DB 側でまとめて数える（応募を全件取ってきて数えるより速い）
  const rows = await prisma.application.groupBy({
    by: ["status"],
    where: { userId },
    _count: { _all: true },
  });
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<ApplicationStatus, number>;
  for (const row of rows) counts[row.status] = row._count._all;
  return counts;
}

/**
 * now 以降に予定されている自分の面接を、近い順に limit 件まで返す。
 * now を引数で受け取るのは、テストで「現在時刻」を固定できるようにするため
 */
export async function getUpcomingInterviews(userId: string, now: Date, limit = 5) {
  return prisma.interview.findMany({
    where: { scheduledAt: { gte: now }, application: { userId } },
    orderBy: { scheduledAt: "asc" },
    take: limit,
    include: {
      application: {
        select: { id: true, position: true, company: { select: { name: true } } },
      },
    },
  });
}
