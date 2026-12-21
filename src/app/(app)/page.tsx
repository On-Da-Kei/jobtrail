import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buildListHref } from "@/features/applications/list-params";
import { IN_PROGRESS, IN_PROGRESS_STATUSES, STATUSES, STATUS_LABELS } from "@/features/applications/status";
import { STATUS_COLOR_CLASSES } from "@/features/applications/status-colors";
import { getStatusCounts, getUpcomingInterviews } from "@/features/dashboard/queries";
import { TaskRows } from "@/features/tasks/components/task-rows";
import { DUE_SOON_DAYS } from "@/features/tasks/due";
import { getDueSoonTasks } from "@/features/tasks/queries";
import { toTaskItem } from "@/features/tasks/view";
import { requireUser } from "@/lib/auth-guard";
import { formatJst } from "@/lib/datetime";
import { cn } from "@/lib/utils";

// 見出しはすぐに表示し、データが必要な2つの欄はそれぞれ Suspense の中で読み込む。
// 2つの欄は並行して読み込まれ、準備ができた方から表示される。
// （requireUser は cache() 済みなので、2か所で呼んでもセッションの確認は1回）
export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">ダッシュボード</h1>
        <Link href="/applications/new" className={buttonVariants()}>
          応募を追加
        </Link>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">応募のサマリー</h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">読み込み中…</p>}>
          <StatusSummary />
        </Suspense>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">期限が近いタスク</h2>
          <Link href="/tasks" className="text-sm text-muted-foreground hover:text-foreground">
            すべてのタスク →
          </Link>
        </div>
        <Suspense fallback={<p className="text-sm text-muted-foreground">読み込み中…</p>}>
          <DueSoonTasks />
        </Suspense>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">直近の面接</h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">読み込み中…</p>}>
          <UpcomingInterviews />
        </Suspense>
      </section>
    </div>
  );
}

async function StatusSummary() {
  const user = await requireUser();
  const counts = await getStatusCounts(user.id);
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const inProgress = IN_PROGRESS_STATUSES.reduce((sum, s) => sum + counts[s], 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <SummaryCard label="応募の合計" value={total} href="/applications" />
        <SummaryCard
          label="選考中（応募済み〜面接中）"
          value={inProgress}
          href={buildListHref({ status: IN_PROGRESS, sort: "updatedAt", order: "desc" })}
        />
        <SummaryCard
          label="内定"
          value={counts.OFFERED}
          href={buildListHref({ status: "OFFERED", sort: "updatedAt", order: "desc" })}
        />
      </div>

      <ul className="flex flex-wrap gap-2 text-sm">
        {STATUSES.map((s) => (
          <li key={s}>
            <Link
              href={buildListHref({ status: s, sort: "updatedAt", order: "desc" })}
              // 応募一覧のバッジと同じ色（status-colors）。押せることは、乗せたときに少し暗くして示す
              className={cn(
                "inline-flex items-center gap-2 rounded-md border px-3 py-1 transition hover:brightness-95",
                STATUS_COLOR_CLASSES[s],
              )}
            >
              <span>{STATUS_LABELS[s]}</span>
              <span className="font-semibold tabular-nums">{counts[s]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SummaryCard({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link href={href} className="block rounded-xl transition-colors hover:bg-muted/50">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-normal text-muted-foreground">{label}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-semibold tabular-nums">{value}</p>
        </CardContent>
      </Card>
    </Link>
  );
}

async function UpcomingInterviews() {
  const user = await requireUser();
  // requireUser() の中で connection() を呼んでいるので、ここで現在時刻を使っても
  // 事前生成（prerender）の値として固定されることはない
  const interviews = await getUpcomingInterviews(user.id, new Date());

  if (interviews.length === 0) {
    return <p className="text-sm text-muted-foreground">予定されている面接はありません。</p>;
  }

  return (
    <ul className="divide-y rounded-lg border">
      {interviews.map((i) => (
        <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3 text-sm">
          {/* scheduledAt は where 条件（gte: now）により必ず値がある */}
          <span className="font-medium tabular-nums">{formatJst(i.scheduledAt!)}</span>
          <span>{i.stage}</span>
          <Link
            href={`/applications/${i.application.id}`}
            className="text-muted-foreground underline-offset-4 hover:underline"
          >
            {i.application.companyName} / {i.application.position}
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function DueSoonTasks() {
  const user = await requireUser();
  const now = new Date();
  const tasks = (await getDueSoonTasks(user.id, now)).map((t) => toTaskItem(t, now));
  if (tasks.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        期限切れや、{DUE_SOON_DAYS}日以内に締め切りのあるタスクはありません。
      </p>
    );
  }
  return <TaskRows tasks={tasks} />;
}
