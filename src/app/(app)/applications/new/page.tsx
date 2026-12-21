import type { Metadata } from "next";
import { Suspense } from "react";
import { createApplicationAction } from "@/features/applications/actions";
import { ApplicationForm } from "@/features/applications/components/application-form";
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
  // フォームは DB を読まないが、未ログインならここでログイン画面へ送る（layout には任せない）
  await requireUser();
  return (
    <ApplicationForm action={createApplicationAction} submitLabel="追加する" cancelHref="/applications" />
  );
}
