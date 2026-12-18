"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createGuest, deleteExpiredGuests } from "./guest";

/**
 * 「ゲストで試す」：デモデータ入りの使い捨てユーザーを作って、そのままログインさせる。
 *
 * Auth.js の Credentials プロバイダは DB セッション方式と一緒に使えないので、
 * Auth.js がログイン時にすること（セッションの行を作り、cookie を置く）をここで自分で行う。
 * cookie の名前と属性を Auth.js と揃えておけば、以降は auth() がふつうのセッションとして読む。
 */
export async function startGuestSession(): Promise<never> {
  const now = new Date();
  // Cron を使わず、ゲストを作るついでに期限切れのゲストを片付ける
  await deleteExpiredGuests(now);
  const { sessionToken, expires } = await createGuest(now);

  // Auth.js は https のとき cookie 名に __Secure- を付ける（@auth/core の defaultCookies）。
  // Vercel の前段が付ける x-forwarded-proto で、https かどうかを見分ける
  const proto = (await headers()).get("x-forwarded-proto")?.split(",")[0].trim();
  const secure = proto === "https";
  (await cookies()).set(`${secure ? "__Secure-" : ""}authjs.session-token`, sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
    expires,
  });

  redirect("/");
}
