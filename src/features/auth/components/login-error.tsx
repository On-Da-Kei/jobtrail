"use client";

import { useSearchParams } from "next/navigation";

// Auth.js がログインを拒否したとき、/login?error=... に戻ってくる
const MESSAGES: Record<string, string> = {
  AccessDenied:
    "このアカウントではログインできません。利用を許可されたメールアドレスで、確認済み（verified）のアカウントを使ってください。",
};

export function LoginError() {
  const error = useSearchParams().get("error");
  if (!error) return null;
  return (
    <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
      {MESSAGES[error] ?? "ログインに失敗しました。もう一度お試しください。"}
    </p>
  );
}
