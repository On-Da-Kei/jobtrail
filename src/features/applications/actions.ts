"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth-guard";
import { pickValues, type FormState } from "@/lib/form";
import { isId } from "@/lib/ids";
import {
  createApplication,
  deleteApplication,
  updateApplication,
  updateApplicationStatus,
} from "./queries";
import { APPLICATION_FIELDS, applicationSchema, type ApplicationField } from "./schema";
import { isApplicationStatus } from "./status";

export type ApplicationFormState = FormState<ApplicationField>;

// Server Action は誰でも直接呼び出せるので、毎回 requireUser() でログインを確かめる。
// bind した id は書き換えられる前提で、isId で型を確かめ、所有者チェックは queries が行う。

function parse(formData: FormData) {
  return applicationSchema.safeParse(
    Object.fromEntries(APPLICATION_FIELDS.map((f) => [f, formData.get(f)])),
  );
}

function revalidateLists() {
  revalidatePath("/applications");
}

export async function createApplicationAction(
  _prev: ApplicationFormState,
  formData: FormData,
): Promise<ApplicationFormState> {
  const user = await requireUser();
  const values = pickValues(formData, APPLICATION_FIELDS);
  const parsed = parse(formData);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  const id = await createApplication(user.id, parsed.data);

  revalidateLists();
  redirect(`/applications/${id}`);
}

export async function updateApplicationAction(
  id: unknown,
  _prev: ApplicationFormState,
  formData: FormData,
): Promise<ApplicationFormState> {
  const user = await requireUser();
  const values = pickValues(formData, APPLICATION_FIELDS);
  const parsed = parse(formData);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };
  if (!isId(id)) return { message: "応募が見つかりませんでした", values };

  if (!(await updateApplication(user.id, id, parsed.data))) {
    return { message: "応募が見つかりませんでした", values };
  }

  revalidateLists();
  revalidatePath(`/applications/${id}`);
  redirect(`/applications/${id}`);
}

export async function deleteApplicationAction(id: unknown): Promise<void> {
  const user = await requireUser();
  if (isId(id)) await deleteApplication(user.id, id);
  revalidateLists();
  redirect("/applications");
}

export type MoveResult = { ok: true } | { ok: false; message: string };

/**
 * カンバンでカードを別の列に動かしたときに呼ばれる。
 * 引数はブラウザから好きな値に書き換えて送れるので、型も値もサーバーで確かめる
 * （id にオブジェクトを送られると、Prisma の条件として解釈されてしまうため）
 */
export async function moveApplicationAction(id: unknown, status: unknown): Promise<MoveResult> {
  const user = await requireUser();
  if (!isId(id) || !isApplicationStatus(status)) {
    return { ok: false, message: "選考状況を変更できませんでした" };
  }

  const updated = await updateApplicationStatus(user.id, id, status);
  if (!updated) return { ok: false, message: "応募が見つかりませんでした。画面を再読み込みしてください" };

  revalidateLists();
  revalidatePath("/applications/board");
  revalidatePath("/"); // ダッシュボードの件数も変わる
  revalidatePath(`/applications/${id}`);
  return { ok: true };
}
