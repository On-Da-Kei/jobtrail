import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db";
import { createUser, resetDb } from "./helpers/db";

// Server Action の引数は、ブラウザから好きな値（オブジェクトも）に書き換えて送れる。
// ID にオブジェクトが届いても、Prisma の条件として解釈されないことを確かめる
const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

const { deleteCompanyAction, updateCompanyAction } = await import("@/features/companies/actions");
const { deleteApplicationAction, updateApplicationAction } = await import("@/features/applications/actions");
const { deleteInterviewAction, updateInterviewAction, createInterviewAction } = await import(
  "@/features/interviews/actions"
);

// 「id が空文字でないもの全部」という条件になってしまう値
const INJECTED = { not: "" } as unknown as string;

const form = (values: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
};

async function setup() {
  const user = await createUser();
  authMock.mockResolvedValue({ user: { id: user.id, name: null, email: null }, expires: "" });
  const company = await prisma.company.create({ data: { userId: user.id, name: "会社" } });
  const application = await prisma.application.create({
    data: { userId: user.id, companyId: company.id, position: "職種" },
  });
  const interview = await prisma.interview.create({ data: { applicationId: application.id, stage: "一次面接" } });
  return { user, company, application, interview };
}

describe("ID にオブジェクトが届いたとき", () => {
  beforeEach(async () => {
    await resetDb();
    authMock.mockReset();
  });

  it("企業：削除も更新もしない", async () => {
    const { company } = await setup();
    await deleteCompanyAction(INJECTED);
    const result = await updateCompanyAction(INJECTED, {}, form({ name: "書き換え" }));
    expect(result.message).toBe("企業が見つかりませんでした");
    expect(await prisma.company.findUnique({ where: { id: company.id } })).toMatchObject({ name: "会社" });
  });

  it("応募：削除も更新もしない", async () => {
    const { company, application } = await setup();
    await expect(deleteApplicationAction(INJECTED)).rejects.toThrow("NEXT_REDIRECT");
    const result = await updateApplicationAction(
      INJECTED,
      {},
      form({ companyId: company.id, position: "書き換え", status: "APPLIED", priority: "2" }),
    );
    expect(result.message).toBe("応募が見つかりませんでした");
    expect(await prisma.application.findUnique({ where: { id: application.id } })).toMatchObject({ position: "職種" });
  });

  it("選考ステップ：追加・削除・更新をしない", async () => {
    const { interview } = await setup();
    const created = await createInterviewAction(INJECTED, {}, form({ stage: "二次面接", result: "PENDING" }));
    expect(created.message).toBe("応募が見つかりませんでした");
    await deleteInterviewAction(INJECTED, INJECTED);
    const updated = await updateInterviewAction(INJECTED, INJECTED, {}, form({ stage: "書き換え", result: "PENDING" }));
    expect(updated.message).toBe("選考ステップが見つかりませんでした");
    expect(await prisma.interview.findMany()).toEqual([expect.objectContaining({ id: interview.id, stage: "一次面接" })]);
  });
});
