import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { createUser, resetDb } from "./helpers/db";

describe("DB の制約：応募と企業の持ち主は同じ", () => {
  beforeEach(resetDb);

  it("他人の企業にぶら下がる応募は、アプリのチェックを通らなくても DB が拒否する", async () => {
    const a = await createUser();
    const b = await createUser();
    const companyB = await prisma.company.create({ data: { userId: b.id, name: "他人の会社" } });

    await expect(
      prisma.application.create({ data: { userId: a.id, companyId: companyB.id, position: "職種" } }),
    ).rejects.toThrow();
    expect(await prisma.application.count()).toBe(0);
  });

  it("自分の企業なら作れて、企業を消すと応募も消える", async () => {
    const a = await createUser();
    const company = await prisma.company.create({ data: { userId: a.id, name: "会社" } });
    await prisma.application.create({ data: { userId: a.id, companyId: company.id, position: "職種" } });

    await prisma.company.delete({ where: { id: company.id } });
    expect(await prisma.application.count()).toBe(0);
  });
});
