import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { isEmailAllowed } from "@/features/auth/allowlist";
import { fetchGitHubEmails, isEmailVerified } from "@/features/auth/verify-email";
import { prisma } from "@/lib/db";

// AUTH_GITHUB_ID / AUTH_GITHUB_SECRET / AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET / AUTH_SECRET は
// .env から自動で読まれる（Auth.js v5 の命名規則）
export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    // 同じメールアドレスなら GitHub と Google を同じユーザーとして扱う。
    // これが安全なのは「メールアドレスの持ち主だとプロバイダが確認済み」のときだけなので、
    // 下の signIn コールバックで確認済みでないログインを拒否している
    GitHub({ allowDangerousEmailAccountLinking: true }),
    Google({ allowDangerousEmailAccountLinking: true }),
  ],
  // ログインを拒否したとき（AccessDenied など）も /login に戻し、そこでメッセージを出す
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    // アカウントをつなぐ前に呼ばれる。false を返すとログインさせない
    async signIn({ account, profile, user }) {
      if (!account) return false;
      // 1. 利用を許可したメールアドレスか（環境変数 ALLOWED_EMAILS）
      if (!isEmailAllowed(user.email, process.env.ALLOWED_EMAILS)) return false;
      // 2. そのアドレスの持ち主だと、プロバイダが確認済みか
      return isEmailVerified({
        provider: account.provider,
        email: user.email,
        profile: profile as Record<string, unknown> | undefined,
        fetchGitHubEmails: () => fetchGitHubEmails(account.access_token),
      });
    },
    // DB セッション方式では user（DBの行）が渡されるので、その id をセッションに載せる
    // ゲストかどうかと作成日時も載せる（24時間の期限は getCurrentUser で判定する）
    session({ session, user }) {
      session.user.id = user.id;
      session.user.isGuest = user.isGuest ?? false;
      session.user.guestCreatedAt = user.isGuest ? (user.createdAt?.toISOString() ?? null) : null;
      return session;
    },
  },
});
