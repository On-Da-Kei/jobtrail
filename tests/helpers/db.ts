import { prisma } from "@/lib/db";

/** テストごとに全テーブルを空にする（テスト用DB専用。開発用DBでは呼ばない） */
export async function resetDb(): Promise<void> {
  if (!process.env.DATABASE_URL?.includes("_test")) {
    throw new Error("resetDb はテスト用DB（jobtrail_test）でのみ実行できます");
  }
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE interviews, applications, companies, sessions, accounts, verification_tokens, users CASCADE`,
  );
}

let seq = 0;
/** テスト用ユーザーを作る */
export async function createUser(email?: string) {
  seq += 1;
  return prisma.user.create({
    data: { email: email ?? `user${seq}@example.com`, name: `User ${seq}` },
  });
}
