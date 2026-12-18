import type { Metadata } from "next";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { signInWithGitHub, signInWithGoogle } from "@/features/auth/actions";
import { LoginError } from "@/features/auth/components/login-error";
import { startGuestSession } from "@/features/guest/actions";
import { redirectIfLoggedIn } from "@/lib/auth-guard";

export const metadata: Metadata = { title: "ログイン | JobTrail" };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">JobTrail</CardTitle>
          <CardDescription>応募から内定までの流れを管理する</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {/* URL の ?error= を読む部分だけを Suspense で囲み、画面の他の部分は事前に生成しておく */}
          <Suspense fallback={null}>
            <LoginError />
          </Suspense>
          {/* ログイン済みならダッシュボードへ。セッションを読む部分だけを Suspense で囲む */}
          <Suspense fallback={null}>
            <RedirectIfLoggedIn />
          </Suspense>
          {/* 採用担当の人などが、OAuth なしですぐ試せる入口。押すたびにデモデータ入りの新しいゲストを作る */}
          <form action={startGuestSession}>
            <Button type="submit" className="w-full">
              ゲストで試す（登録不要）
            </Button>
          </form>
          <p className="text-center text-xs text-muted-foreground">
            架空のデモデータが入った状態で始まり、24時間で消えます
          </p>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            または
            <span className="h-px flex-1 bg-border" />
          </div>
          <form action={signInWithGitHub}>
            <Button type="submit" variant="outline" className="w-full">
              GitHub でログイン
            </Button>
          </form>
          <form action={signInWithGoogle}>
            <Button type="submit" variant="outline" className="w-full">
              Google でログイン
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}

async function RedirectIfLoggedIn() {
  return redirectIfLoggedIn();
}
