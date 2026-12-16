import { describe, expect, it, vi } from "vitest";
import { isEmailVerified, type GitHubEmail } from "@/features/auth/verify-email";

// 同じメールアドレスなら GitHub と Google を同じユーザーとして扱う（アカウントリンク）ので、
// 「そのメールアドレスの持ち主であることをプロバイダが確認済み」でなければログインさせない。
// 確認していないアドレスを通すと、他人のメールアドレスを名乗ってその人のアカウントを乗っ取れてしまう

const emails = (list: Partial<GitHubEmail>[]) =>
  vi.fn(async () =>
    list.map((e) => ({ email: "me@example.com", primary: false, verified: false, ...e })),
  );

describe("isEmailVerified", () => {
  it("Google：email_verified が true なら通す", async () => {
    const ok = await isEmailVerified({
      provider: "google",
      email: "me@example.com",
      profile: { email_verified: true },
      fetchGitHubEmails: emails([]),
    });
    expect(ok).toBe(true);
  });

  it("Google：email_verified が false / ない なら通さない", async () => {
    for (const profile of [{ email_verified: false }, {}]) {
      const ok = await isEmailVerified({
        provider: "google",
        email: "me@example.com",
        profile,
        fetchGitHubEmails: emails([]),
      });
      expect(ok).toBe(false);
    }
  });

  it("GitHub：ログインに使うアドレスが確認済みなら通す（大文字小文字は区別しない）", async () => {
    const ok = await isEmailVerified({
      provider: "github",
      email: "Me@Example.com",
      profile: {},
      fetchGitHubEmails: emails([{ email: "me@example.com", primary: true, verified: true }]),
    });
    expect(ok).toBe(true);
  });

  it("GitHub：ログインに使うアドレスが未確認なら、primary でも通さない", async () => {
    const ok = await isEmailVerified({
      provider: "github",
      email: "victim@example.com",
      profile: {},
      fetchGitHubEmails: emails([
        { email: "victim@example.com", primary: true, verified: false },
        { email: "attacker@example.com", primary: false, verified: true },
      ]),
    });
    expect(ok).toBe(false);
  });

  it("GitHub：メール一覧が取れなければ通さない", async () => {
    const ok = await isEmailVerified({
      provider: "github",
      email: "me@example.com",
      profile: {},
      fetchGitHubEmails: vi.fn(async () => null),
    });
    expect(ok).toBe(false);
  });

  it("メールアドレスがない・知らないプロバイダなら通さない", async () => {
    const fetch = emails([{ email: "me@example.com", primary: true, verified: true }]);
    expect(
      await isEmailVerified({ provider: "github", email: null, profile: {}, fetchGitHubEmails: fetch }),
    ).toBe(false);
    expect(
      await isEmailVerified({
        provider: "twitter",
        email: "me@example.com",
        profile: { email_verified: true },
        fetchGitHubEmails: fetch,
      }),
    ).toBe(false);
  });
});
