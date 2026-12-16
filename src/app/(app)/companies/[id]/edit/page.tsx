import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { updateCompanyAction } from "@/features/companies/actions";
import { CompanyForm } from "@/features/companies/components/company-form";
import { getCompany } from "@/features/companies/queries";
import { requireUser } from "@/lib/auth-guard";

export const metadata: Metadata = { title: "企業を編集 | JobTrail" };

type Params = PageProps<"/companies/[id]/edit">["params"];

export default function EditCompanyPage({ params }: PageProps<"/companies/[id]/edit">) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">企業を編集</h1>
      <Suspense fallback={<p className="text-sm text-muted-foreground">読み込み中…</p>}>
        <EditCompanyForm params={params} />
      </Suspense>
    </div>
  );
}

async function EditCompanyForm({ params }: { params: Params }) {
  const user = await requireUser();
  const { id } = await params;
  const company = await getCompany(user.id, id);
  // 存在しない場合も、他人の企業の場合も、同じく 404 にする（存在するかどうかを漏らさない）
  if (!company) notFound();

  return (
    <CompanyForm
      action={updateCompanyAction.bind(null, company.id)}
      defaultValues={{
        name: company.name,
        url: company.url ?? "",
        industry: company.industry ?? "",
        memo: company.memo ?? "",
      }}
      submitLabel="保存する"
    />
  );
}
