import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { companySchema, type CompanyInput } from "@/features/companies/schema";
import {
  createCompany,
  deleteCompany,
  getCompany,
  listCompanies,
  updateCompany,
} from "@/features/companies/queries";
import { createUser, resetDb } from "./helpers/db";

const input = (overrides: Partial<CompanyInput> = {}): CompanyInput => ({
  name: "株式会社サンプル",
  url: null,
  industry: null,
  memo: null,
  ...overrides,
});

describe("companySchema（入力チェック）", () => {
  it("空欄の任意項目は null になり、前後の空白は取り除かれる", () => {
    const result = companySchema.parse({
      name: "  株式会社サンプル  ",
      url: "",
      industry: "",
      memo: "",
    });
    expect(result).toEqual({ name: "株式会社サンプル", url: null, industry: null, memo: null });
  });

  it("企業名が空ならエラー", () => {
    const result = companySchema.safeParse({ name: "   ", url: "", industry: "", memo: "" });
    expect(result.success).toBe(false);
  });

  it("URL の形式が正しくなければエラー", () => {
    const result = companySchema.safeParse({ name: "A社", url: "not-a-url", industry: "", memo: "" });
    expect(result.success).toBe(false);
  });

  it("http / https 以外の URL（javascript: など）はエラー", () => {
    const result = companySchema.safeParse({
      name: "A社",
      url: "javascript:alert(1)",
      industry: "",
      memo: "",
    });
    expect(result.success).toBe(false);
  });
});

describe("企業の queries（所有者チェック）", () => {
  beforeEach(resetDb);

  it("自分の企業は取得・更新・削除できる", async () => {
    const a = await createUser();
    const company = await createCompany(a.id, input());

    expect((await getCompany(a.id, company.id))?.name).toBe("株式会社サンプル");
    expect(await updateCompany(a.id, company.id, input({ name: "改名後" }))).toBe(true);
    expect((await getCompany(a.id, company.id))?.name).toBe("改名後");
    expect(await deleteCompany(a.id, company.id)).toBe(true);
    expect(await getCompany(a.id, company.id)).toBeNull();
  });

  it("他人の企業は取得・更新・削除できず、データも変わらない", async () => {
    const a = await createUser();
    const b = await createUser();
    const company = await createCompany(a.id, input());

    expect(await getCompany(b.id, company.id)).toBeNull();
    expect(await updateCompany(b.id, company.id, input({ name: "乗っ取り" }))).toBe(false);
    expect(await deleteCompany(b.id, company.id)).toBe(false);

    const stored = await prisma.company.findUnique({ where: { id: company.id } });
    expect(stored?.name).toBe("株式会社サンプル");
  });

  it("一覧には自分の企業だけが、応募数つきで並ぶ", async () => {
    const a = await createUser();
    const b = await createUser();
    const mine = await createCompany(a.id, input({ name: "自分の会社" }));
    await createCompany(b.id, input({ name: "他人の会社" }));
    await prisma.application.create({
      data: { userId: a.id, companyId: mine.id, position: "Webエンジニア" },
    });

    const list = await listCompanies(a.id);

    expect(list.map((c) => c.name)).toEqual(["自分の会社"]);
    expect(list[0].applicationCount).toBe(1);
  });
});
