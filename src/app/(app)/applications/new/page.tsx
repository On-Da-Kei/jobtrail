import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { createApplicationAction } from "@/features/applications/actions";
import { ApplicationForm } from "@/features/applications/components/application-form";
import { listCompanyOptions } from "@/features/companies/queries";
import { requireUser } from "@/lib/auth-guard";

export const metadata: Metadata = { title: "応募を追加 | JobTrail" };

export default function NewApplicationPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">応募を追加</h1>
      <Suspense fallback={<p className="text-sm text-muted-foreground">読み込み中…</p>}>
        <NewApplicationForm />
      </Suspense>
    </div>
  );
}

async function NewApplicationForm() {
  const user = await requireUser();
  const companies = await listCompanyOptions(user.id);

  if (companies.length === 0) {
    return (
      <div className="space-y-4 rounded-lg border border-dashed p-10 text-center">
        <p className="text-muted-foreground">応募を登録するには、先に企業を登録してください。</p>
        <Link href="/companies/new" className={buttonVariants()}>
          企業を追加
        </Link>
      </div>
    );
  }

  return (
    <ApplicationForm
      action={createApplicationAction}
      companies={companies}
      submitLabel="追加する"
      cancelHref="/applications"
    />
  );
}
