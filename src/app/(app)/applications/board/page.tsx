import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { KanbanBoard, type BoardCard } from "@/features/applications/components/kanban-board";
import { ViewToggle } from "@/features/applications/components/view-toggle";
import { listBoardApplications } from "@/features/applications/queries";
import { requireUser } from "@/lib/auth-guard";
import { formatJst } from "@/lib/datetime";

export const metadata: Metadata = { title: "ボード | JobTrail" };

// 見出しと切り替えはすぐに表示し、データが必要なボードだけを Suspense の中で読み込む
export default function BoardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-semibold">応募</h1>
          <ViewToggle current="board" />
        </div>
        <Link href="/applications/new" className={buttonVariants()}>
          応募を追加
        </Link>
      </div>
      <Suspense fallback={<p className="text-sm text-muted-foreground">読み込み中…</p>}>
        <Board />
      </Suspense>
    </div>
  );
}

async function Board() {
  const user = await requireUser();
  const applications = await listBoardApplications(user.id, new Date());

  if (applications.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
        まだ応募がありません。「応募を追加」から登録してください。
      </p>
    );
  }

  // ボードはブラウザで動く Client Component なので、日時は日本時間の文字列にしてから渡す
  const cards: BoardCard[] = applications.map((a) => {
    const next = a.interviews[0];
    return {
      id: a.id,
      status: a.status,
      position: a.position,
      companyName: a.company.name,
      priority: a.priority,
      nextInterview: next?.scheduledAt ? `${formatJst(next.scheduledAt)} ${next.stage}` : null,
    };
  });

  return <KanbanBoard cards={cards} />;
}
