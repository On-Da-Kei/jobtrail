import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/features/auth/actions";
import { requireUser } from "@/lib/auth-guard";

const NAV = [
  { href: "/", label: "ダッシュボード" },
  { href: "/applications", label: "応募" },
  { href: "/tasks", label: "タスク" },
  { href: "/companies", label: "企業" },
] as const;

// ログイン後の画面の共通レイアウト。
// ここでの requireUser() は「ユーザー名を表示するため」で、アクセス制御は
// 各ページと Server Action がそれぞれ行う（layout は画面遷移のたびに再実行されるとは限らないため）
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-6 px-4">
          <Link href="/" className="font-semibold">
            JobTrail
          </Link>
          <nav className="flex gap-4 text-sm text-muted-foreground">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="hover:text-foreground">
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto">
            {/* セッション（cookie）を読む部分だけを Suspense で囲み、ヘッダーの他の部分は先に表示する */}
            <Suspense fallback={null}>
              <UserMenu />
            </Suspense>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}

async function UserMenu() {
  const user = await requireUser();
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-muted-foreground">{user.name ?? user.email}</span>
      <form action={signOutAction}>
        <Button type="submit" variant="ghost" size="sm">
          ログアウト
        </Button>
      </form>
    </div>
  );
}
