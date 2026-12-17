"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth-guard";
import { pickValues, type FormState } from "@/lib/form";
import { isId } from "@/lib/ids";
import { createCompany, deleteCompany, updateCompany } from "./queries";
import { COMPANY_FIELDS, companySchema, type CompanyField } from "./schema";

export type CompanyFormState = FormState<CompanyField>;

// Server Action は公開された API と同じで、誰でも直接呼び出せる。
// そのため毎回 requireUser() でログインを確かめ、所有者チェックは queries に任せる。
// id 引数（.bind で渡す）も書き換えられる前提で、isId で型を確かめてから使う。

function parse(formData: FormData) {
  return companySchema.safeParse(Object.fromEntries(COMPANY_FIELDS.map((f) => [f, formData.get(f)])));
}

export async function createCompanyAction(
  _prev: CompanyFormState,
  formData: FormData,
): Promise<CompanyFormState> {
  const user = await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) {
    return {
      errors: z.flattenError(parsed.error).fieldErrors,
      values: pickValues(formData, COMPANY_FIELDS),
    };
  }
  await createCompany(user.id, parsed.data);
  revalidatePath("/companies");
  redirect("/companies");
}

export async function updateCompanyAction(
  id: unknown,
  _prev: CompanyFormState,
  formData: FormData,
): Promise<CompanyFormState> {
  const user = await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) {
    return {
      errors: z.flattenError(parsed.error).fieldErrors,
      values: pickValues(formData, COMPANY_FIELDS),
    };
  }
  const ok = isId(id) && (await updateCompany(user.id, id, parsed.data));
  if (!ok) {
    return { message: "企業が見つかりませんでした", values: pickValues(formData, COMPANY_FIELDS) };
  }
  revalidatePath("/companies");
  redirect("/companies");
}

export async function deleteCompanyAction(id: unknown): Promise<void> {
  const user = await requireUser();
  if (!isId(id)) return;
  await deleteCompany(user.id, id);
  // 企業と一緒に応募も消えるので、応募一覧も更新する
  revalidatePath("/companies");
  revalidatePath("/applications");
}
