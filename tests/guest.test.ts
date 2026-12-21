import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { listApplications } from "@/features/applications/queries";
import {
  GUEST_TTL_MS,
  createGuest,
  deleteExpiredGuests,
  isGuestExpired,
} from "@/features/guest/guest";
import { createUser, resetDb } from "./helpers/db";

const NOW = new Date("2026-12-17T03:00:00Z"); // 日本時間 12/17 12:00
const at = (ms: number) => new Date(NOW.getTime() + ms);
const LIST = { sort: "updatedAt", order: "desc" } as const;

describe("isGuestExpired（ゲストの寿命は24時間）", () => {
  it("24時間ちょうどで期限切れ、その1秒前はまだ有効", () => {
    expect(isGuestExpired(NOW, at(GUEST_TTL_MS - 1000))).toBe(false);
    expect(isGuestExpired(NOW, at(GUEST_TTL_MS))).toBe(true);
  });
});

describe("createGuest", () => {
  beforeEach(resetDb);

  it("ゲストのユーザー・デモデータ・24時間のセッションを作る", async () => {
    const { userId, sessionToken, expires } = await createGuest(NOW);

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user).toMatchObject({ isGuest: true, name: "ゲスト", email: null });

    const apps = await prisma.application.findMany({ where: { userId }, select: { companyName: true, memo: true } });
    expect(new Set(apps.map((a) => a.companyName)).size).toBe(8); // 同じ企業への応募が2件ある
    expect(apps.filter((a) => a.memo).length).toBe(2);
    expect(await prisma.application.count({ where: { userId } })).toBe(10);
    expect(await prisma.interview.count({ where: { application: { userId } } })).toBe(16);
    expect(await prisma.task.count({ where: { application: { userId } } })).toBe(16);

    expect(expires).toEqual(at(GUEST_TTL_MS));
    const session = await prisma.session.findUniqueOrThrow({ where: { sessionToken } });
    expect(session).toMatchObject({ userId, expires: at(GUEST_TTL_MS) });
  });

  it("デモの日付は「今日」からの相対日になる（今後の面接と締め切りがある）", async () => {
    const { userId } = await createGuest(NOW);
    const upcoming = await prisma.interview.count({
      where: { application: { userId }, scheduledAt: { gt: NOW } },
    });
    const openTasks = await prisma.task.count({
      where: { application: { userId }, completedAt: null, dueAt: { gt: NOW } },
    });
    expect(upcoming).toBeGreaterThan(0);
    expect(openTasks).toBeGreaterThan(0);
  });

  it("ゲストどうしでデータは見えない", async () => {
    const a = await createGuest(NOW);
    const b = await createGuest(NOW);
    const listA = await listApplications(a.userId, LIST);
    expect(listA).toHaveLength(10);
    expect(listA.every((app) => app.userId === a.userId)).toBe(true);
    expect(a.userId).not.toBe(b.userId);
  });
});

describe("deleteExpiredGuests", () => {
  beforeEach(resetDb);

  it("24時間を過ぎたゲストとそのデータだけを消す", async () => {
    const old = await createGuest(at(-GUEST_TTL_MS - 1000));
    const fresh = await createGuest(at(-1000));
    const member = await createUser();
    await prisma.user.update({ where: { id: member.id }, data: { createdAt: at(-30 * GUEST_TTL_MS) } });

    expect(await deleteExpiredGuests(NOW)).toBe(1);

    expect(await prisma.user.findUnique({ where: { id: old.userId } })).toBeNull();
    expect(await prisma.application.count({ where: { userId: old.userId } })).toBe(0);
    expect(await prisma.session.count({ where: { userId: old.userId } })).toBe(0);
    expect(await prisma.user.findUnique({ where: { id: fresh.userId } })).not.toBeNull();
    expect(await prisma.user.findUnique({ where: { id: member.id } })).not.toBeNull();
  });
});
