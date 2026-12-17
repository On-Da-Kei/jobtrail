"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth-guard";
import { pickValues, type FormState } from "@/lib/form";
import { isId } from "@/lib/ids";
import { createInterview, deleteInterview, updateInterview } from "./queries";
import { INTERVIEW_FIELDS, interviewSchema, type InterviewField } from "./schema";

export type InterviewFormState = FormState<InterviewField> & {
  /** 保存に成功したら true（編集フォームを閉じるのに使う） */
  ok?: boolean;
};

// Server Action は誰でも直接呼び出せるので、毎回 requireUser() でログインを確かめる。
// bind した applicationId / id も書き換えられる前提で、isId で型を確かめ、所有者チェックは queries が行う。

function parse(formData: FormData) {
  return interviewSchema.safeParse(
    Object.fromEntries(INTERVIEW_FIELDS.map((f) => [f, formData.get(f)])),
  );
}

export async function createInterviewAction(
  applicationId: unknown,
  _prev: InterviewFormState,
  formData: FormData,
): Promise<InterviewFormState> {
  const user = await requireUser();
  const values = pickValues(formData, INTERVIEW_FIELDS);
  const parsed = parse(formData);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  if (!isId(applicationId) || !(await createInterview(user.id, applicationId, parsed.data))) {
    return { message: "応募が見つかりませんでした", values };
  }
  revalidatePath(`/applications/${applicationId}`);
  // values を返さないので、フォームは空に戻る（続けて次の選考ステップを入力できる）
  return { ok: true };
}

export async function updateInterviewAction(
  applicationId: unknown,
  id: unknown,
  _prev: InterviewFormState,
  formData: FormData,
): Promise<InterviewFormState> {
  const user = await requireUser();
  const values = pickValues(formData, INTERVIEW_FIELDS);
  const parsed = parse(formData);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  if (!isId(applicationId) || !isId(id) || !(await updateInterview(user.id, id, parsed.data))) {
    return { message: "選考ステップが見つかりませんでした", values };
  }
  revalidatePath(`/applications/${applicationId}`);
  return { ok: true };
}

export async function deleteInterviewAction(applicationId: unknown, id: unknown): Promise<void> {
  const user = await requireUser();
  if (!isId(applicationId) || !isId(id)) return;
  await deleteInterview(user.id, id);
  revalidatePath(`/applications/${applicationId}`);
}
