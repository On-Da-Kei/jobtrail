import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { DeleteApplicationButton } from "@/features/applications/components/delete-application-button";
import { StatusBadge } from "@/features/applications/components/status-badge";
import { formatSalary } from "@/features/applications/format";
import { getOwnedApplication } from "@/features/applications/queries";
import { PRIORITY_LABELS } from "@/features/applications/status";
import { requireUser } from "@/lib/auth-guard";
import { InterviewList } from "@/features/interviews/components/interview-list";
import { TaskList } from "@/features/tasks/components/task-list";
import { toTaskItem } from "@/features/tasks/view";
import { formatJst, formatJstDate, toJstDateTimeInputValue } from "@/lib/datetime";

export const metadata: Metadata = { title: "応募の詳細 | JobTrail" };

type Params = PageProps<"/applications/[id]">["params"];

export default function ApplicationDetailPage({ params }: PageProps<"/applications/[id]">) {
  return (
    <div className="space-y-6">
      <Link href="/applications" className="text-sm text-muted-foreground hover:text-foreground">
        ← 応募一覧
      </Link>
      <Suspense fallback={<p className="text-sm text-muted-foreground">読み込み中…</p>}>
        <ApplicationDetail params={params} />
      </Suspense>
    </div>
  );
}

async function ApplicationDetail({ params }: { params: Params }) {
  const user = await requireUser();
  const { id } = await params;
  const application = await getOwnedApplication(user.id, id);
  // 存在しない応募も、他人の応募も、同じく 404（存在するかどうかを漏らさない）
  if (!application) notFound();


  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          {/* 企業名を見出しにする（どの企業の応募かのほうが、ポジションより先に知りたいため） */}
          <h1 className="flex items-center gap-3 text-2xl font-semibold">
            {application.companyName}
            <StatusBadge status={application.status} />
          </h1>
          <p className="text-muted-foreground">{application.position}</p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/applications/${application.id}/edit`}
            className={buttonVariants({ variant: "outline" })}
          >
            編集
          </Link>
          <DeleteApplicationButton
            id={application.id}
            label={`${application.companyName} / ${application.position}`}
            interviewCount={application.interviews.length}
          />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3">
        <Item label="優先度">{PRIORITY_LABELS[application.priority]}</Item>
        <Item label="応募経路">{application.source ?? "—"}</Item>
        <Item label="応募日">
          {application.appliedAt ? formatJstDate(application.appliedAt) : "—"}
        </Item>
        <Item label="希望年収">{formatSalary(application.salaryMin, application.salaryMax)}</Item>
        <Item label="企業の URL">
          {application.companyUrl ? (
            <a href={application.companyUrl} target="_blank" rel="noopener noreferrer" className="underline">
              {application.companyUrl}
            </a>
          ) : (
            "—"
          )}
        </Item>
        <Item label="更新日">{formatJstDate(application.updatedAt)}</Item>
      </dl>

      {application.memo && (
        <section className="space-y-1">
          <h2 className="text-sm text-muted-foreground">メモ</h2>
          <p className="rounded-lg bg-muted/50 p-3 text-sm whitespace-pre-wrap">{application.memo}</p>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">選考ステップ</h2>
        <InterviewList
          applicationId={application.id}
          interviews={application.interviews.map((i) => ({
            id: i.id,
            stage: i.stage,
            scheduledLabel: i.scheduledAt ? formatJst(i.scheduledAt) : null,
            scheduledInput: toJstDateTimeInputValue(i.scheduledAt),
            result: i.result,
            memo: i.memo,
          }))}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">タスク</h2>
        <TaskList
          applicationId={application.id}
          tasks={application.tasks.map((t) => toTaskItem(t, new Date()))}
        />
      </section>
    </div>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}
