import { z } from "zod";
import { optionalJstDateTime, requiredText } from "@/lib/form";

export const TASK_FIELDS = ["title", "dueAt"] as const;
export type TaskField = (typeof TASK_FIELDS)[number];

export const taskSchema = z.object({
  title: requiredText("タスク", 100),
  // 日本時間として入力された日時（例：ES の締め切り 12/20 23:59）
  dueAt: optionalJstDateTime(),
});

export type TaskInput = z.output<typeof taskSchema>;
