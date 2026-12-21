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
import { StatusBadge } from "@/features/applications/components/status-badge";
import { ViewToggle } from "@/features/applications/components/view-toggle";
import { formatSalary } from "@/features/applications/format";
import {
  buildListHref,
  DEFAULT_ORDER,
  parseListParams,
  type ListParams,
  type SortKey,
} from "@/features/applications/list-params";
import { listApplications } from "@/features/applications/queries";
import {
  IN_PROGRESS,
  PRIORITY_LABELS,
  STATUSES,
  STATUS_FILTER_LABELS,
  STATUS_LABELS,
  type StatusFilter as StatusFilterValue,
} from "@/features/applications/status";
import { requireUser } from "@/lib/auth-guard";
import { formatJstDate } from "@/lib/datetime";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "応募 | JobTrail" };

type SearchParams = PageProps<"/applications">["searchParams"];

export default function ApplicationsPage({ searchParams }: PageProps<"/applications">) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-semibold">応募</h1>
          <ViewToggle current="list" />
        </div>
        <Link href="/applications/new" className={buttonVariants()}>
          応募を追加
        </Link>
      </div>
      <Suspense fallback={<p className="text-sm text-muted-foreground">読み込み中…</p>}>
        <ApplicationList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ApplicationList({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  // 絞り込み・並び替えは URL に持たせる（リロードや共有をしても同じ一覧になる）
  const params = parseListParams(await searchParams);
  const applications = await listApplications(user.id, params);

  return (
    <div className="space-y-4">
      <StatusFilter params={params} />
      <SortLinks params={params} />

      {applications.length === 0 ? (
        <p className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
          {params.status
            ? `「${STATUS_FILTER_LABELS[params.status]}」の応募はありません。`
            : "まだ応募が登録されていません。「応募を追加」から登録しましょう。"}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>企業</TableHead>
              <TableHead>ポジション</TableHead>
              <TableHead>選考状況</TableHead>
              <TableHead className="text-center">優先度</TableHead>
              <TableHead className="text-center">応募日</TableHead>
              <TableHead className="text-center">希望年収</TableHead>
              <TableHead className="text-right">更新日</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {applications.map((a) => (
              // 行のどこを押しても詳細へ移る。リンクは1行に1つのまま、その当たり判定（::after）を
              // 行いっぱいに広げる（各セルにリンクを置くと、キーボードで1行に何度も Tab を押すことになるため）
              <TableRow key={a.id} className="relative cursor-pointer">
                <TableCell>{a.companyName}</TableCell>
                <TableCell className="font-medium">
                  <Link
                    href={`/applications/${a.id}`}
                    className="underline-offset-4 after:absolute after:inset-0 hover:underline"
                  >
                    {a.position}
                  </Link>
                </TableCell>
                <TableCell>
                  <StatusBadge status={a.status} />
                </TableCell>
                <TableCell className="text-center">{PRIORITY_LABELS[a.priority]}</TableCell>
                <TableCell className="text-center tabular-nums">
                  {a.appliedAt ? formatJstDate(a.appliedAt) : "—"}
                </TableCell>
                <TableCell className="text-center tabular-nums">
                  {formatSalary(a.salaryMin, a.salaryMax)}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatJstDate(a.updatedAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

function StatusFilter({ params }: { params: ListParams }) {
  const options: { value: StatusFilterValue | undefined; label: string }[] = [
    { value: undefined, label: "すべて" },
    { value: IN_PROGRESS, label: STATUS_FILTER_LABELS.IN_PROGRESS },
    ...STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] })),
  ];
  return (
    <nav aria-label="選考状況で絞り込み" className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = params.status === o.value;
        return (
          <Link
            key={o.label}
            href={buildListHref({ ...params, status: o.value })}
            aria-current={active ? "page" : undefined}
            className={buttonVariants({ variant: active ? "default" : "outline", size: "sm" })}
          >
            {o.label}
          </Link>
        );
      })}
    </nav>
  );
}

const SORT_LABELS: Record<SortKey, string> = {
  updatedAt: "更新日",
  appliedAt: "応募日",
  priority: "優先度",
  status: "選考状況",
};

function SortLinks({ params }: { params: ListParams }) {
  return (
    <div className="flex items-center gap-1 text-sm">
      <span className="mr-1 text-muted-foreground">並び替え:</span>
      {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => {
        const active = params.sort === key;
        // 選択中の項目をもう一度押すと、昇順と降順が入れ替わる
        const order = active ? (params.order === "asc" ? "desc" : "asc") : DEFAULT_ORDER[key];
        const arrow = active ? (params.order === "asc" ? " ↑" : " ↓") : "";
        return (
          <Link
            key={key}
            href={buildListHref({ ...params, sort: key, order })}
            className={cn(
              "rounded-md px-2 py-1 hover:bg-muted",
              active && "font-semibold text-foreground",
              !active && "text-muted-foreground",
            )}
          >
            {SORT_LABELS[key]}
            {arrow}
          </Link>
        );
      })}
    </div>
  );
}
