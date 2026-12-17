import "server-only";
import { formatJst, toJstDateTimeInputValue } from "@/lib/datetime";
import { getTaskDueState, type TaskDueState } from "./due";

/** 画面に渡すタスク。日時はサーバーで日本時間の文字列にしてから渡す（Client Component で使うため） */
export type TaskItem = {
  id: string;
  title: string;
  completed: boolean;
  dueState: TaskDueState;
  dueLabel: string | null; // "2026/12/20 23:59"
  dueInput: string; // "2026-12-20T23:59"（編集フォームの初期値）
  application?: { id: string; label: string }; // タスク一覧・ダッシュボードで「どの応募のタスクか」を出す
};

type TaskRow = {
  id: string;
  title: string;
  dueAt: Date | null;
  completedAt: Date | null;
  application?: { id: string; position: string; company: { name: string } };
};

export function toTaskItem(task: TaskRow, now: Date): TaskItem {
  return {
    id: task.id,
    title: task.title,
    completed: task.completedAt !== null,
    dueState: getTaskDueState(task.dueAt, task.completedAt, now),
    dueLabel: task.dueAt ? formatJst(task.dueAt) : null,
    dueInput: toJstDateTimeInputValue(task.dueAt),
    application: task.application && {
      id: task.application.id,
      label: `${task.application.company.name} / ${task.application.position}`,
    },
  };
}
