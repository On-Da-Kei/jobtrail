import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db";
import { createUser, resetDb } from "./helpers/db";

// Server Action をテストするため、ログイン中のユーザーを差し替える
const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { createTaskAction, toggleTaskAction } = await import("@/features/tasks/actions");

const loginAs = (userId: string) =>
  authMock.mockResolvedValue({ user: { id: userId, name: null, email: null }, expires: "" });

async function createApp(userId: string) {
  const company = await prisma.company.create({ data: { userId, name: "会社" } });
  return prisma.application.create({ data: { userId, companyId: company.id, position: "職種" } });
}

const form = (values: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
};

describe("createTaskAction", () => {
  beforeEach(async () => {
    await resetDb();
    authMock.mockReset();
  });

  it("自分の応募にタスクを追加でき、締め切りは日本時間として保存される", async () => {
    const a = await createUser();
    const app = await createApp(a.id);
    loginAs(a.id);

    const result = await createTaskAction(app.id, {}, form({ title: "ES 提出", dueAt: "2026-12-20T23:59" }));

    expect(result.ok).toBe(true);
    const task = await prisma.task.findFirstOrThrow();
    expect(task.dueAt?.toISOString()).toBe("2026-12-20T14:59:00.000Z");
  });

  it("他人の応募の ID を送っても追加されない", async () => {
    const a = await createUser();
    const b = await createUser();
    const appB = await createApp(b.id);
    loginAs(a.id);

    const result = await createTaskAction(appB.id, {}, form({ title: "乗っ取り", dueAt: "" }));

    expect(result.ok).toBeFalsy();
    expect(await prisma.task.count()).toBe(0);
  });

  it("応募の ID が文字列でなければ拒否する", async () => {
    const a = await createUser();
    await createApp(a.id);
    loginAs(a.id);

    const result = await createTaskAction({ not: "" } as unknown as string, {}, form({ title: "x", dueAt: "" }));

    expect(result.ok).toBeFalsy();
    expect(await prisma.task.count()).toBe(0);
  });

  it("タイトルが空ならエラーを返し、入力値を保つ", async () => {
    const a = await createUser();
    const app = await createApp(a.id);
    loginAs(a.id);

    const result = await createTaskAction(app.id, {}, form({ title: " ", dueAt: "2026-12-20T10:00" }));

    expect(result.errors?.title).toBeDefined();
    expect(result.values?.dueAt).toBe("2026-12-20T10:00");
  });
});

describe("toggleTaskAction", () => {
  beforeEach(async () => {
    await resetDb();
    authMock.mockReset();
  });

  it("自分のタスクを完了・未完了に切り替えられる", async () => {
    const a = await createUser();
    const app = await createApp(a.id);
    const task = await prisma.task.create({ data: { applicationId: app.id, title: "課題" } });
    loginAs(a.id);

    expect(await toggleTaskAction(task.id, true)).toEqual({ ok: true });
    expect((await prisma.task.findUniqueOrThrow({ where: { id: task.id } })).completedAt).not.toBeNull();
    expect(await toggleTaskAction(task.id, false)).toEqual({ ok: true });
    expect((await prisma.task.findUniqueOrThrow({ where: { id: task.id } })).completedAt).toBeNull();
  });

  it("他人のタスクは切り替わらない", async () => {
    const a = await createUser();
    const b = await createUser();
    const appB = await createApp(b.id);
    const task = await prisma.task.create({ data: { applicationId: appB.id, title: "Bの課題" } });
    loginAs(a.id);

    expect((await toggleTaskAction(task.id, true)).ok).toBe(false);
    expect((await prisma.task.findUniqueOrThrow({ where: { id: task.id } })).completedAt).toBeNull();
  });

  it.each([
    ["ID がオブジェクト", { not: "" }, true],
    ["completed が文字列", "id", "true"],
    ["completed がない", "id", undefined],
  ])("不正な引数（%s）は拒否する", async (_label, id, completed) => {
    const a = await createUser();
    const app = await createApp(a.id);
    await prisma.task.create({ data: { id: "id", applicationId: app.id, title: "課題" } });
    loginAs(a.id);

    expect((await toggleTaskAction(id, completed)).ok).toBe(false);
    expect((await prisma.task.findUniqueOrThrow({ where: { id: "id" } })).completedAt).toBeNull();
  });
});
