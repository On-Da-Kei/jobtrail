import type { DefaultSession } from "next-auth";

// session コールバックでセッションに載せる項目を、型にも足す
declare module "next-auth" {
  interface User {
    isGuest?: boolean;
    createdAt?: Date;
  }
  interface Session {
    user: {
      isGuest?: boolean;
      /** ゲストを作った日時（ISO 文字列）。auth() のセッションは JSON を通るので Date ではなく文字列で持つ */
      guestCreatedAt?: string | null;
    } & DefaultSession["user"];
  }
}
