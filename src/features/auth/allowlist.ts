/**
 * ログインを許可するメールアドレスか。
 * allowed は環境変数 ALLOWED_EMAILS の値：カンマ区切りのアドレス、または "*"（誰でも）。
 *
 * 設定がない・空のときは誰も許可しない。設定し忘れたまま公開しても、
 * 知らない人がログインできる状態にはならないようにするため。
 */
export function isEmailAllowed(email: string | null | undefined, allowed: string | undefined): boolean {
  if (!email) return false;
  const list = (allowed ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (list.includes("*")) return true;
  return list.includes(email.toLowerCase());
}
