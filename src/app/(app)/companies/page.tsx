import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DeleteCompanyButton } from "@/features/companies/components/delete-company-button";
import { listCompanies } from "@/features/companies/queries";
import { requireUser } from "@/lib/auth-guard";
import { formatJstDate } from "@/lib/datetime";

export const metadata: Metadata = { title: "企業 | JobTrail" };

// 見出しと「企業を追加」ボタンはすぐに表示し、一覧だけを Suspense の中で読み込む
export default function CompaniesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">企業</h1>
        <Link href="/companies/new" className={buttonVariants()}>
          企業を追加
        </Link>
      </div>
      <Suspense fallback={<p className="text-sm text-muted-foreground">読み込み中…</p>}>
        <CompanyTable />
      </Suspense>
    </div>
  );
}

async function CompanyTable() {
  const user = await requireUser();
  const companies = await listCompanies(user.id);

  if (companies.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
        まだ企業が登録されていません。「企業を追加」から登録しましょう。
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>企業名</TableHead>
          <TableHead>業界</TableHead>
          <TableHead className="text-right">応募数</TableHead>
          <TableHead>更新日</TableHead>
          <TableHead className="w-0" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {companies.map((c) => (
          <TableRow key={c.id}>
            <TableCell className="font-medium">
              {c.url ? (
                <a
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline-offset-4 hover:underline"
                >
                  {c.name}
                </a>
              ) : (
                c.name
              )}
              {c.memo && (
                <p className="max-w-xs truncate text-xs font-normal text-muted-foreground" title={c.memo}>
                  {c.memo}
                </p>
              )}
            </TableCell>
            <TableCell>{c.industry ?? "—"}</TableCell>
            <TableCell className="text-right">{c.applicationCount}</TableCell>
            <TableCell>{formatJstDate(c.updatedAt)}</TableCell>
            <TableCell>
              <div className="flex justify-end gap-1">
                <Link
                  href={`/companies/${c.id}/edit`}
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  編集
                </Link>
                <DeleteCompanyButton
                  id={c.id}
                  name={c.name}
                  applicationCount={c.applicationCount}
                />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
