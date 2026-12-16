import type { Metadata } from "next";
import { Suspense } from "react";
import { createCompanyAction } from "@/features/companies/actions";
import { CompanyForm } from "@/features/companies/components/company-form";
import { requireUser } from "@/lib/auth-guard";

export const metadata: Metadata = { title: "企業を追加 | JobTrail" };

export default function NewCompanyPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">企業を追加</h1>
      <Suspense fallback={<p className="text-sm text-muted-foreground">読み込み中…</p>}>
        <NewCompanyForm />
      </Suspense>
    </div>
  );
}

async function NewCompanyForm() {
  // フォームの表示自体にデータは要らないが、未ログインならログイン画面へ移す
  await requireUser();
  return <CompanyForm action={createCompanyAction} submitLabel="追加する" />;
}
