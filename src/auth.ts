import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";

// AUTH_GITHUB_ID / AUTH_GITHUB_SECRET / AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET / AUTH_SECRET は
// .env から自動で読まれる（Auth.js v5 の命名規則）
export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    // 同じメールアドレスなら GitHub と Google を同じユーザーとして扱う。
    // どちらのプロバイダもメールアドレスの所有を確認済みなので、乗っ取りのリスクは低い
    GitHub({ allowDangerousEmailAccountLinking: true }),
    Google({ allowDangerousEmailAccountLinking: true }),
  ],
  pages: { signIn: "/login" },
  callbacks: {
    // DB セッション方式では user（DBの行）が渡されるので、その id をセッションに載せる
    session({ session, user }) {
      session.user.id = user.id;
      return session;
    },
  },
});
