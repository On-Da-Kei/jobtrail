import "server-only";
import { prisma } from "@/lib/db";
import type { StatsApp } from "./compute";

const WEEK_MS = 7 * 86_400_000;

/**
 * 統計の材料をまとめて取ってくる。集計そのものは compute.ts の純粋関数で行う。
 * 完了タスクは、週ごとのグラフに使う直近 weeks 週（＋余裕1週）だけ
 */
export async function getStatsSource(
  userId: string,
  now: Date,
  weeks = 8,
): Promise<{ apps: StatsApp[]; completedTaskDates: Date[] }> {
  const [apps, tasks] = await Promise.all([
    prisma.application.findMany({
      where: { userId },
      select: {
        status: true,
        source: true,
        appliedAt: true,
        interviews: { select: { stage: true, result: true } },
      },
    }),
    prisma.task.findMany({
      where: {
        application: { userId },
        completedAt: { gte: new Date(now.getTime() - (weeks + 1) * WEEK_MS) },
      },
      select: { completedAt: true },
    }),
  ]);
  return {
    apps,
    // where で completedAt が入っているものだけに絞っているので null はない
    completedTaskDates: tasks.flatMap((t) => (t.completedAt ? [t.completedAt] : [])),
  };
}
