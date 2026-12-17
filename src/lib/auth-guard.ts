import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";

export type CurrentUser = {
  id: string;
  name: string | null;
  email: string | null;
};

/**
 * ログイン中のユーザーを返す。未ログインなら null。
 * cache() で、1回のリクエスト内で何度呼んでもセッションの読み込みは1回にする。
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // auth() は内部で乱数（crypto.getRandomValues）を作る。この乱数は前もって作っておく
  // わけにはいかないので、connection() で「本物のリクエストが来てから実行する」と
  // Next.js に伝える。cookies() では足りない：partialPrefetching が有効だと、
  // 前もって読み込む段階でも cookie が使えてしまうため
  await connection();
  const user = (await auth())?.user;
  if (!user?.id) return null;
  return { id: user.id, name: user.name ?? null, email: user.email ?? null };
});

/**
 * ログイン中のユーザーを返す。未ログインなら /login にリダイレクトする。
 * ページだけでなく、すべての Server Action の先頭でも必ず呼ぶこと
 * （Server Action は外から直接呼べるので、画面側のチェックでは守れない）。
 */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** /login 用：ログイン済みならダッシュボードへ移す。未ログインなら null */
export async function redirectIfLoggedIn(): Promise<null> {
  if (await getCurrentUser()) redirect("/");
  return null;
}
