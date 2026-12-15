import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { createUser, resetDb } from "./helpers/db";

describe("DBスキーマ", () => {
  beforeEach(resetDb);

  it("ユーザーを削除すると、その企業・応募・選考ステップも消える", async () => {
    const user = await createUser();
    const company = await prisma.company.create({
      data: { userId: user.id, name: "株式会社サンプル" },
    });
    const application = await prisma.application.create({
      data: { userId: user.id, companyId: company.id, position: "Webエンジニア" },
    });
    await prisma.interview.create({
      data: { applicationId: application.id, stage: "一次面接" },
    });

    await prisma.user.delete({ where: { id: user.id } });

    expect(await prisma.company.count()).toBe(0);
    expect(await prisma.application.count()).toBe(0);
    expect(await prisma.interview.count()).toBe(0);
  });

  it("応募の status は何も指定しなければ「検討中」、priority は「中」になる", async () => {
    const user = await createUser();
    const company = await prisma.company.create({
      data: { userId: user.id, name: "株式会社サンプル" },
    });
    const application = await prisma.application.create({
      data: { userId: user.id, companyId: company.id, position: "Webエンジニア" },
    });

    expect(application.status).toBe("CONSIDERING");
    expect(application.priority).toBe(2);
  });
});
