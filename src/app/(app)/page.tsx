import { Suspense } from "react";
import { requireUser } from "@/lib/auth-guard";

// ダッシュボード（中身は Task 7 で作る）
// 見出しはすぐに表示し、ログイン情報が必要な部分だけを Suspense の中で読み込む
export default function DashboardPage() {
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold">ダッシュボード</h1>
      <Suspense fallback={<p className="text-muted-foreground">読み込み中…</p>}>
        <Welcome />
      </Suspense>
    </div>
  );
}

async function Welcome() {
  const user = await requireUser();
  return <p className="text-muted-foreground">ようこそ、{user.name ?? user.email} さん</p>;
}
