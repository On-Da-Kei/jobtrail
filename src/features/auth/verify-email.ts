/** GitHub の /user/emails が返す1件分 */
export type GitHubEmail = { email: string; primary: boolean; verified: boolean };

/**
 * ログインに使うメールアドレスの持ち主であることを、プロバイダが確認済みか。
 *
 * JobTrail は「同じメールアドレスなら GitHub と Google を同じユーザーとして扱う」ので、
 * 確認していないアドレスを通すと、他人のメールアドレスを名乗ってその人のアカウントに
 * 入れてしまう。確認済みと言い切れないときは、すべて false（ログインさせない）にする。
 *
 * - Google：ID トークンの email_verified が true
 * - GitHub：Auth.js はプロフィールに公開アドレスがないとき /user/emails の primary を選ぶが、
 *   verified を見ていない。そこで、そのアドレスが一覧の中で verified か を自分で確かめる
 */
export async function isEmailVerified(params: {
  provider: string;
  email: string | null | undefined;
  profile: Record<string, unknown> | undefined;
  fetchGitHubEmails: () => Promise<GitHubEmail[] | null>;
}): Promise<boolean> {
  const { provider, email, profile } = params;
  if (!email) return false;

  if (provider === "google") {
    return profile?.email_verified === true;
  }

  if (provider === "github") {
    const emails = await params.fetchGitHubEmails();
    const target = email.toLowerCase();
    return emails?.some((e) => e.verified && e.email.toLowerCase() === target) ?? false;
  }

  return false;
}

/** GitHub のアクセストークンで、そのユーザーのメールアドレス一覧を取得する（失敗したら null） */
export async function fetchGitHubEmails(accessToken: string | undefined): Promise<GitHubEmail[] | null> {
  if (!accessToken) return null;
  const res = await fetch("https://api.github.com/user/emails", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "jobtrail",
    },
  });
  if (!res.ok) return null;
  return (await res.json()) as GitHubEmail[];
}
