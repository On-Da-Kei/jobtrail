import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { updateApplicationAction } from "@/features/applications/actions";
import { ApplicationForm } from "@/features/applications/components/application-form";
import { toDateInputValue } from "@/features/applications/format";
import { getOwnedApplication } from "@/features/applications/queries";
import { listCompanyOptions } from "@/features/companies/queries";
import { requireUser } from "@/lib/auth-guard";

export const metadata: Metadata = { title: "応募を編集 | JobTrail" };

type Params = PageProps<"/applications/[id]/edit">["params"];

export default function EditApplicationPage({ params }: PageProps<"/applications/[id]/edit">) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">応募を編集</h1>
      <Suspense fallback={<p className="text-sm text-muted-foreground">読み込み中…</p>}>
        <EditApplicationForm params={params} />
      </Suspense>
    </div>
  );
}

async function EditApplicationForm({ params }: { params: Params }) {
  const user = await requireUser();
  const { id } = await params;
  const [application, companies] = await Promise.all([
    getOwnedApplication(user.id, id),
    listCompanyOptions(user.id),
  ]);
  if (!application) notFound();

  return (
    <ApplicationForm
      action={updateApplicationAction.bind(null, application.id)}
      companies={companies}
      defaultValues={{
        companyId: application.companyId,
        position: application.position,
        status: application.status,
        priority: String(application.priority),
        source: application.source ?? "",
        appliedAt: toDateInputValue(application.appliedAt),
        salaryMin: application.salaryMin?.toString() ?? "",
        salaryMax: application.salaryMax?.toString() ?? "",
      }}
      submitLabel="保存する"
      cancelHref={`/applications/${application.id}`}
    />
  );
}
