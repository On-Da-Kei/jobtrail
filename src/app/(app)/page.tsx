import { requireUser } from "@/lib/auth-guard";

// ダッシュボード（中身は Task 7 で作る）
export default async function DashboardPage() {
  const user = await requireUser();
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold">ダッシュボード</h1>
      <p className="text-muted-foreground">ようこそ、{user.name ?? user.email} さん</p>
    </div>
  );
}
