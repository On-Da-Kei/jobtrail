import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { createApplication } from "@/features/applications/queries";
import { createCompany } from "@/features/companies/queries";
import { interviewSchema, type InterviewInput } from "@/features/interviews/schema";
import { createInterview, deleteInterview, updateInterview } from "@/features/interviews/queries";
import { createUser, resetDb } from "./helpers/db";

const input = (overrides: Partial<InterviewInput> = {}): InterviewInput => ({
  stage: "一次面接",
  scheduledAt: null,
  result: "PENDING",
  memo: null,
  ...overrides,
});

describe("interviewSchema（入力チェック）", () => {
  it("日時は日本時間として変換、空欄の任意項目は null", () => {
    const result = interviewSchema.parse({
      stage: " 一次面接 ",
      scheduledAt: "2026-12-20T10:00",
      result: "PASSED",
      memo: "",
    });
    expect(result).toEqual({
      stage: "一次面接",
      scheduledAt: new Date("2026-12-20T01:00:00Z"),
      result: "PASSED",
      memo: null,
    });
  });

  it("日時が空欄なら null", () => {
    const result = interviewSchema.parse({ stage: "書類選考", scheduledAt: "", result: "PENDING", memo: "" });
    expect(result.scheduledAt).toBeNull();
  });

  it("選考ステップ名が空・日時の形式が不正・結果が不正ならエラー", () => {
    const base = { stage: "一次面接", scheduledAt: "", result: "PENDING", memo: "" };
    expect(interviewSchema.safeParse({ ...base, stage: "  " }).success).toBe(false);
    expect(interviewSchema.safeParse({ ...base, scheduledAt: "12/20 10:00" }).success).toBe(false);
    expect(interviewSchema.safeParse({ ...base, scheduledAt: "2026-13-40T99:99" }).success).toBe(false);
    expect(interviewSchema.safeParse({ ...base, result: "MAYBE" }).success).toBe(false);
  });
});

describe("選考ステップの queries（所有者チェック）", () => {
  beforeEach(resetDb);

  async function setup() {
    const a = await createUser();
    const b = await createUser();
    const company = await createCompany(a.id, { name: "A社", url: null, industry: null, memo: null });
    const app = await createApplication(a.id, {
      companyId: company.id,
      position: "Webエンジニア",
      status: "APPLIED",
      source: null,
      appliedAt: null,
      salaryMin: null,
      salaryMax: null,
      priority: 2,
    });
    if (!app.ok) throw new Error("応募の作成に失敗");
    return { a, b, applicationId: app.id };
  }

  it("自分の応募には選考ステップを追加・更新・削除できる", async () => {
    const { a, applicationId } = await setup();

    expect(await createInterview(a.id, applicationId, input())).toBe(true);
    const created = await prisma.interview.findFirstOrThrow();
    expect(await updateInterview(a.id, created.id, input({ result: "PASSED" }))).toBe(true);
    expect((await prisma.interview.findUnique({ where: { id: created.id } }))?.result).toBe("PASSED");
    expect(await deleteInterview(a.id, created.id)).toBe(true);
    expect(await prisma.interview.count()).toBe(0);
  });

  it("他人の応募には選考ステップを追加できない", async () => {
    const { b, applicationId } = await setup();

    expect(await createInterview(b.id, applicationId, input())).toBe(false);
    expect(await prisma.interview.count()).toBe(0);
  });

  it("他人の選考ステップは更新・削除できず、データも変わらない", async () => {
    const { a, b, applicationId } = await setup();
    await createInterview(a.id, applicationId, input({ memo: "元のメモ" }));
    const interview = await prisma.interview.findFirstOrThrow();

    expect(await updateInterview(b.id, interview.id, input({ memo: "書き換え" }))).toBe(false);
    expect(await deleteInterview(b.id, interview.id)).toBe(false);
    expect((await prisma.interview.findUnique({ where: { id: interview.id } }))?.memo).toBe("元のメモ");
  });
});
