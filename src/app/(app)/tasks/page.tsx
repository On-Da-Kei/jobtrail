import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TaskRows } from "@/features/tasks/components/task-rows";
import { listTasks } from "@/features/tasks/queries";
import { toTaskItem } from "@/features/tasks/view";
import { requireUser } from "@/lib/auth-guard";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "タスク | JobTrail" };

type View = "open" | "done";
// URL の ?view= は書き換えられるので、決まった値以外は「未完了」として扱う
const parseView = (v: unknown): View => (v === "done" ? "done" : "open");

export default function TasksPage({ searchParams }: PageProps<"/tasks">) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">タスク</h1>
      <p className="text-sm text-muted-foreground">タスクの追加・編集は、各応募の詳細ページで行えます。</p>
      <Suspense fallback={<p className="text-sm text-muted-foreground">読み込み中…</p>}>
        <TaskTable searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function TaskTable({ searchParams }: { searchParams: PageProps<"/tasks">["searchParams"] }) {
  const user = await requireUser();
  const view = parseView((await searchParams).view);
  const now = new Date();
  const tasks = (await listTasks(user.id, view)).map((t) => toTaskItem(t, now));

  return (
    <div className="space-y-4">
      <nav aria-label="表示の切り替え" className="flex gap-2 text-sm">
        {(
          [
            ["open", "未完了"],
            ["done", "完了したもの"],
          ] as const
        ).map(([key, label]) => (
          <Link
            key={key}
            href={key === "open" ? "/tasks" : "/tasks?view=done"}
            aria-current={view === key ? "page" : undefined}
            className={cn(
              "rounded-md border px-3 py-1",
              view === key ? "bg-primary text-primary-foreground" : "hover:bg-muted",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      {tasks.length === 0 ? (
        <p className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
          {view === "open" ? "未完了のタスクはありません。" : "完了したタスクはまだありません。"}
        </p>
      ) : (
        <TaskRows tasks={tasks} />
      )}
    </div>
  );
}
