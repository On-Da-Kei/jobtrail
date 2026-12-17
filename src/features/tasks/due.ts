/** タスクの期限の状態 */
export type TaskDueState = "done" | "overdue" | "soon" | "later" | "none";

/** 「もうすぐ」とみなす期間（ダッシュボードの「期限が近いタスク」と同じ） */
export const DUE_SOON_DAYS = 7;

/**
 * 期限の状態を判定する。now を引数で受け取るのは、テストで「今」を固定するため。
 * - 完了していれば done（締め切りに関係なく）
 * - 締め切りなしは none（期限切れにはならない）
 * - dueAt < now は overdue。締め切りちょうどの瞬間はまだ期限切れではない
 * - now ≤ dueAt < now + 7日 は soon、それ以降は later
 */
export function getTaskDueState(
  dueAt: Date | null,
  completedAt: Date | null,
  now: Date,
): TaskDueState {
  if (completedAt) return "done";
  if (!dueAt) return "none";
  if (dueAt < now) return "overdue";
  if (dueAt < dueSoonLimit(now)) return "soon";
  return "later";
}

export function dueSoonLimit(now: Date, days = DUE_SOON_DAYS): Date {
  return new Date(now.getTime() + days * 86_400_000);
}
