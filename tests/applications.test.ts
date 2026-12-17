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
import { createCompany } from "@/features/companies/queries";
import { createUser, resetDb } from "./helpers/db";

const formValues = (overrides: Record<string, string> = {}) => ({
  companyId: "c1",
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
    const companyA = await createCompany(a.id, { name: "A社", url: null, industry: null, memo: null });
    const companyB = await createCompany(b.id, { name: "B社", url: null, industry: null, memo: null });
    const input = (overrides: Partial<ApplicationInput> = {}): ApplicationInput => ({
      companyId: companyA.id,
      position: "Webエンジニア",
      status: "APPLIED",
      source: null,
      appliedAt: null,
      salaryMin: null,
      salaryMax: null,
      priority: 2,
      ...overrides,
    });
    return { a, b, companyA, companyB, input };
  }

  it("他人の応募は取得できない（URL の id を書き換えても 404 になる）", async () => {
    const { a, b, input } = await setup();
    const created = await createApplication(a.id, input());
    if (!created.ok) throw new Error("作成に失敗");

    expect(await getOwnedApplication(a.id, created.id)).not.toBeNull();
    expect(await getOwnedApplication(b.id, created.id)).toBeNull();
  });

  it("他人の企業を指定した応募は作成できない", async () => {
    const { a, companyB, input } = await setup();

    const result = await createApplication(a.id, input({ companyId: companyB.id }));

    expect(result).toEqual({ ok: false, error: "COMPANY_NOT_FOUND" });
    expect(await prisma.application.count()).toBe(0);
  });

  it("更新で他人の企業に付け替えることはできない", async () => {
    const { a, companyB, input } = await setup();
    const created = await createApplication(a.id, input());
    if (!created.ok) throw new Error("作成に失敗");

    const result = await updateApplication(a.id, created.id, input({ companyId: companyB.id }));

    expect(result).toEqual({ ok: false, error: "COMPANY_NOT_FOUND" });
    const stored = await prisma.application.findUnique({ where: { id: created.id } });
    expect(stored?.companyId).not.toBe(companyB.id);
  });

  it("他人の応募は更新・削除できない", async () => {
    const { a, b, input } = await setup();
    const created = await createApplication(a.id, input());
    if (!created.ok) throw new Error("作成に失敗");

    expect(await updateApplication(b.id, created.id, input({ position: "乗っ取り" }))).toEqual({
      ok: false,
      error: "NOT_FOUND",
    });
    expect(await deleteApplication(b.id, created.id)).toBe(false);
    expect((await prisma.application.findUnique({ where: { id: created.id } }))?.position).toBe(
      "Webエンジニア",
    );
  });

  it("一覧：自分の応募だけを、選考状況で絞り込み、優先度の高い順に並べる", async () => {
    const { a, b, companyB, input } = await setup();
    await createApplication(a.id, input({ position: "低", status: "INTERVIEWING", priority: 3 }));
    await createApplication(a.id, input({ position: "高", status: "INTERVIEWING", priority: 1 }));
    await createApplication(a.id, input({ position: "対象外", status: "REJECTED", priority: 1 }));
    await createApplication(b.id, input({ companyId: companyB.id, status: "INTERVIEWING" }));

    const list = await listApplications(a.id, {
      status: "INTERVIEWING",
      sort: "priority",
      order: "asc",
    });

    expect(list.map((x) => x.position)).toEqual(["高", "低"]);
    expect(list[0].company.name).toBe("A社");
  });

  it("一覧：応募日で並べると、応募日が未入力のものは最後", async () => {
    const { a, input } = await setup();
    await createApplication(a.id, input({ position: "未入力", appliedAt: null }));
    await createApplication(a.id, input({ position: "12/1", appliedAt: new Date("2026-12-01") }));
    await createApplication(a.id, input({ position: "12/10", appliedAt: new Date("2026-12-10") }));

    const list = await listApplications(a.id, { sort: "appliedAt", order: "desc" });

    expect(list.map((x) => x.position)).toEqual(["12/10", "12/1", "未入力"]);
  });
});

describe("listApplications の「選考中」の絞り込み", () => {
  beforeEach(resetDb);

  it("応募済み・書類選考・面接中だけを返す", async () => {
    const { listApplications } = await import("@/features/applications/queries");
    const user = await createUser();
    const company = await prisma.company.create({ data: { userId: user.id, name: "会社" } });
    for (const status of ["CONSIDERING", "APPLIED", "DOCUMENT_SCREENING", "INTERVIEWING", "OFFERED", "REJECTED"] as const) {
      await prisma.application.create({ data: { userId: user.id, companyId: company.id, position: status, status } });
    }
    const rows = await listApplications(user.id, { status: "IN_PROGRESS", sort: "updatedAt", order: "desc" });
    expect(rows.map((r) => r.status).sort()).toEqual(["APPLIED", "DOCUMENT_SCREENING", "INTERVIEWING"]);
  });
});
