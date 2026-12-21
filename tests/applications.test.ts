import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { applicationSchema, type ApplicationInput } from "@/features/applications/schema";
import {
  createApplication,
  deleteApplication,
  getOwnedApplication,
  listApplications,
  updateApplication,
} from "@/features/applications/queries";
import { createUser, resetDb } from "./helpers/db";

const formValues = (overrides: Record<string, string> = {}) => ({
  companyName: "A社",
  companyUrl: "",
  memo: "",
  position: "Webエンジニア",
  status: "APPLIED",
  source: "",
  appliedAt: "",
  salaryMin: "",
  salaryMax: "",
  priority: "2",
  ...overrides,
});

describe("applicationSchema（入力チェック）", () => {
  it("空欄の任意項目は null、数値と日付は変換される", () => {
    const result = applicationSchema.parse(
      formValues({ appliedAt: "2026-12-01", salaryMin: "600", salaryMax: " 800 " }),
    );
    expect(result).toMatchObject({
      source: null,
      salaryMin: 600,
      salaryMax: 800,
      priority: 2,
      status: "APPLIED",
    });
    expect(result.appliedAt?.toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });

  it("年収が空欄なら null（0 にしない）", () => {
    const result = applicationSchema.parse(formValues());
    expect(result.salaryMin).toBeNull();
    expect(result.salaryMax).toBeNull();
    expect(result.appliedAt).toBeNull();
  });

  it("年収の下限が上限より大きければ、上限の項目にエラー", () => {
    const result = applicationSchema.safeParse(formValues({ salaryMin: "800", salaryMax: "600" }));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(["salaryMax"]);
  });

  it("年収が数字でない・マイナス・小数ならエラー", () => {
    for (const v of ["abc", "-100", "650.5"]) {
      expect(applicationSchema.safeParse(formValues({ salaryMin: v })).success).toBe(false);
    }
  });

  it("全角数字やカンマ区切りの年収も受け付ける（日本語入力のまま打った場合）", () => {
    const result = applicationSchema.parse(formValues({ salaryMin: "６００", salaryMax: "1,000" }));
    expect(result.salaryMin).toBe(600);
    expect(result.salaryMax).toBe(1000);
  });

  it("企業名は必須。URL・メモは空欄なら null", () => {
    expect(applicationSchema.safeParse(formValues({ companyName: "  " })).success).toBe(false);
    const result = applicationSchema.parse(formValues({ companyName: " A社 " }));
    expect(result).toMatchObject({ companyName: "A社", companyUrl: null, memo: null });
  });

  it("企業の URL は http / https だけ（javascript: などはリンクにできないので拒否）", () => {
    expect(applicationSchema.parse(formValues({ companyUrl: "https://example.com" })).companyUrl).toBe(
      "https://example.com",
    );
    for (const v of ["javascript:alert(1)", "ftp://example.com", "example.com"]) {
      const result = applicationSchema.safeParse(formValues({ companyUrl: v }));
      expect(result.success).toBe(false);
      expect(result.error?.issues[0].path).toEqual(["companyUrl"]);
    }
  });

  it("企業名は100文字、メモは2000文字まで", () => {
    expect(applicationSchema.safeParse(formValues({ companyName: "あ".repeat(101) })).success).toBe(false);
    expect(applicationSchema.safeParse(formValues({ memo: "あ".repeat(2001) })).success).toBe(false);
    expect(applicationSchema.safeParse(formValues({ memo: "あ".repeat(2000) })).success).toBe(true);
  });

  it("存在しない選考状況・優先度はエラー", () => {
    expect(applicationSchema.safeParse(formValues({ status: "HIRED" })).success).toBe(false);
    expect(applicationSchema.safeParse(formValues({ priority: "5" })).success).toBe(false);
  });
});

describe("応募の queries（所有者チェック）", () => {
  beforeEach(resetDb);

  async function setup() {
    const a = await createUser();
    const b = await createUser();
    const input = (overrides: Partial<ApplicationInput> = {}): ApplicationInput => ({
      companyName: "A社",
      companyUrl: null,
      memo: null,
      position: "Webエンジニア",
      status: "APPLIED",
      source: null,
      appliedAt: null,
      salaryMin: null,
      salaryMax: null,
      priority: 2,
      ...overrides,
    });
    return { a, b, input };
  }

  it("他人の応募は取得できない（URL の id を書き換えても 404 になる）", async () => {
    const { a, b, input } = await setup();
    const id = await createApplication(a.id, input());

    expect(await getOwnedApplication(a.id, id)).not.toBeNull();
    expect(await getOwnedApplication(b.id, id)).toBeNull();
  });

  it("企業名・URL・メモが応募と一緒に保存され、更新で書き換えられる", async () => {
    const { a, input } = await setup();
    const id = await createApplication(
      a.id,
      input({ companyName: "株式会社テスト", companyUrl: "https://example.com", memo: "面接メモ" }),
    );

    expect(await getOwnedApplication(a.id, id)).toMatchObject({
      companyName: "株式会社テスト",
      companyUrl: "https://example.com",
      memo: "面接メモ",
    });

    expect(await updateApplication(a.id, id, input({ companyName: "改名後", companyUrl: null, memo: null }))).toBe(true);
    expect(await getOwnedApplication(a.id, id)).toMatchObject({ companyName: "改名後", companyUrl: null, memo: null });
  });

  it("他人の応募は更新・削除できない", async () => {
    const { a, b, input } = await setup();
    const id = await createApplication(a.id, input());

    expect(await updateApplication(b.id, id, input({ position: "乗っ取り" }))).toBe(false);
    expect(await deleteApplication(b.id, id)).toBe(false);
    expect((await prisma.application.findUnique({ where: { id } }))?.position).toBe(
      "Webエンジニア",
    );
  });

  it("一覧：自分の応募だけを、選考状況で絞り込み、優先度の高い順に並べる", async () => {
    const { a, b, input } = await setup();
    await createApplication(a.id, input({ position: "低", status: "INTERVIEWING", priority: 3 }));
    await createApplication(a.id, input({ position: "高", status: "INTERVIEWING", priority: 1 }));
    await createApplication(a.id, input({ position: "対象外", status: "REJECTED", priority: 1 }));
    await createApplication(b.id, input({ companyName: "B社", status: "INTERVIEWING" }));

    const list = await listApplications(a.id, {
      status: "INTERVIEWING",
      sort: "priority",
      order: "asc",
    });

    expect(list.map((x) => x.position)).toEqual(["高", "低"]);
    expect(list[0].companyName).toBe("A社");
  });

  it("一覧：応募日で並べると、応募日が未入力のものは最後", async () => {
    const { a, input } = await setup();
    await createApplication(a.id, input({ position: "未入力", appliedAt: null }));
    await createApplication(a.id, input({ position: "12/1", appliedAt: new Date("2026-12-01") }));
    await createApplication(a.id, input({ position: "12/10", appliedAt: new Date("2026-12-10") }));

    const list = await listApplications(a.id, { sort: "appliedAt", order: "desc" });

    expect(list.map((x) => x.position)).toEqual(["12/10", "12/1", "未入力"]);
  });

  it("一覧：選考状況で並べると、選考の進み具合の順（同じ状況の中は更新日の新しい順）", async () => {
    const { a, input } = await setup();
    // わざと進み具合とは違う順・文字コード順とも違う順で作る
    for (const status of ["DECLINED", "OFFERED", "APPLIED", "CONSIDERING", "REJECTED", "INTERVIEWING", "DOCUMENT_SCREENING"] as const) {
      await createApplication(a.id, input({ position: status, status }));
    }
    await createApplication(a.id, input({ position: "APPLIED（後から更新）", status: "APPLIED" }));

    const asc = await listApplications(a.id, { sort: "status", order: "asc" });
    expect(asc.map((x) => x.position)).toEqual([
      "CONSIDERING",
      "APPLIED（後から更新）",
      "APPLIED",
      "DOCUMENT_SCREENING",
      "INTERVIEWING",
      "OFFERED",
      "REJECTED",
      "DECLINED",
    ]);

    const desc = await listApplications(a.id, { sort: "status", order: "desc" });
    expect(desc[0].position).toBe("DECLINED");
    expect(desc.at(-1)?.position).toBe("CONSIDERING");
  });
});

describe("listApplications の「選考中」の絞り込み", () => {
  beforeEach(resetDb);

  it("応募済み・書類選考・面接中だけを返す", async () => {
    const { listApplications } = await import("@/features/applications/queries");
    const user = await createUser();
    for (const status of ["CONSIDERING", "APPLIED", "DOCUMENT_SCREENING", "INTERVIEWING", "OFFERED", "REJECTED"] as const) {
      await prisma.application.create({ data: { userId: user.id, companyName: "会社", position: status, status } });
    }
    const rows = await listApplications(user.id, { status: "IN_PROGRESS", sort: "updatedAt", order: "desc" });
    expect(rows.map((r) => r.status).sort()).toEqual(["APPLIED", "DOCUMENT_SCREENING", "INTERVIEWING"]);
  });
});
