"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth-guard";
import { pickValues, type FormState } from "@/lib/form";
import { createTask, deleteTask, setTaskCompleted, updateTask } from "./queries";
import { TASK_FIELDS, taskSchema, type TaskField } from "./schema";

export type TaskFormState = FormState<TaskField> & {
  /** 保存に成功したら true（編集フォームを閉じる・追加フォームを空にするのに使う） */
  ok?: boolean;
};

export type ToggleResult = { ok: true } | { ok: false; message: string };

// Server Action は誰でも直接呼び出せる。bind した ID も含め、引数はブラウザから
// 好きな値に書き換えて送れる前提で扱う。ID は「空でない文字列」かを先に確かめる
// （オブジェクトが届くと、Prisma の where に条件として入り込んでしまうため）
const isId = (v: unknown): v is string => typeof v === "string" && v !== "";

function parse(formData: FormData) {
  return taskSchema.safeParse(Object.fromEntries(TASK_FIELDS.map((f) => [f, formData.get(f)])));
}

/** タスクが変わると、応募の詳細・タスク一覧・ダッシュボードの表示が変わる */
function revalidateTaskViews(applicationId?: string) {
  revalidatePath("/tasks");
  revalidatePath("/");
  if (applicationId) revalidatePath(`/applications/${applicationId}`);
  else revalidatePath("/applications/[id]", "page");
}

export async function createTaskAction(
  applicationId: string,
  _prev: TaskFormState,
  formData: FormData,
): Promise<TaskFormState> {
  const user = await requireUser();
  const values = pickValues(formData, TASK_FIELDS);
  if (!isId(applicationId)) return { message: "応募が見つかりませんでした", values };
  const parsed = parse(formData);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  if (!(await createTask(user.id, applicationId, parsed.data))) {
    return { message: "応募が見つかりませんでした", values };
  }
  revalidateTaskViews(applicationId);
  // values を返さないので、フォームは空に戻る（続けて次のタスクを入力できる）
  return { ok: true };
}

export async function updateTaskAction(
  applicationId: string,
  id: string,
  _prev: TaskFormState,
  formData: FormData,
): Promise<TaskFormState> {
  const user = await requireUser();
  const values = pickValues(formData, TASK_FIELDS);
  if (!isId(applicationId) || !isId(id)) return { message: "タスクが見つかりませんでした", values };
  const parsed = parse(formData);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  if (!(await updateTask(user.id, id, parsed.data))) {
    return { message: "タスクが見つかりませんでした", values };
  }
  revalidateTaskViews(applicationId);
  return { ok: true };
}

/** チェックボックスで完了／未完了を切り替える。応募の詳細とタスク一覧の両方から呼ばれる */
export async function toggleTaskAction(id: unknown, completed: unknown): Promise<ToggleResult> {
  const user = await requireUser();
  if (!isId(id) || typeof completed !== "boolean") {
    return { ok: false, message: "タスクを更新できませんでした" };
  }
  if (!(await setTaskCompleted(user.id, id, completed, new Date()))) {
    return { ok: false, message: "タスクが見つかりませんでした。画面を再読み込みしてください" };
  }
  revalidateTaskViews();
  return { ok: true };
}

export async function deleteTaskAction(applicationId: string, id: string): Promise<void> {
  const user = await requireUser();
  if (!isId(applicationId) || !isId(id)) return;
  await deleteTask(user.id, id);
  revalidateTaskViews(applicationId);
}
