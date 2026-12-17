import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db";
import { groupByStatus } from "@/features/applications/board";
import { listBoardApplications, updateApplicationStatus } from "@/features/applications/queries";
import { createUser, resetDb } from "./helpers/db";

// Server Action をテストするため、ログイン中のユーザーを差し替える
const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { moveApplicationAction } = await import("@/features/applications/actions");
const { revalidatePath } = await import("next/cache");

async function createApp(userId: string, position = "職種") {
  const company = await prisma.company.create({ data: { userId, name: `${position}の会社` } });
  return prisma.application.create({
    data: { userId, companyId: company.id, position, status: "APPLIED" },
  });
}

const statusOf = async (id: string) =>
  (await prisma.application.findUniqueOrThrow({ where: { id } })).status;

const loginAs = (userId: string) =>
  authMock.mockResolvedValue({ user: { id: userId, name: null, email: null }, expires: "" });

describe("updateApplicationStatus（選考状況だけを変える）", () => {
  beforeEach(resetDb);

  it("自分の応募なら選考状況を変え、他の項目は変えない", async () => {
    const a = await createUser();
    const app = await createApp(a.id, "Webエンジニア");

    expect(await updateApplicationStatus(a.id, app.id, "INTERVIEWING")).toBe(true);

    const after = await prisma.application.findUniqueOrThrow({ where: { id: app.id } });
    expect(after.status).toBe("INTERVIEWING");
    expect(after.position).toBe("Webエンジニア");
  });

  it("他人の応募・存在しない ID なら false を返し、何も変えない", async () => {
    const a = await createUser();
    const b = await createUser();
    const appB = await createApp(b.id);

    expect(await updateApplicationStatus(a.id, appB.id, "OFFERED")).toBe(false);
    expect(await updateApplicationStatus(a.id, "no-such-id", "OFFERED")).toBe(false);
    expect(await statusOf(appB.id)).toBe("APPLIED");
  });
});

describe("moveApplicationAction（カードを動かしたときの Server Action）", () => {
  beforeEach(async () => {
    await resetDb();
    authMock.mockReset();
    vi.mocked(revalidatePath).mockClear();
  });

  it("自分の応募を動かすと選考状況が変わり、一覧・ボード・ダッシュボードを更新する", async () => {
    const a = await createUser();
    const app = await createApp(a.id);
    loginAs(a.id);

    expect(await moveApplicationAction(app.id, "DOCUMENT_SCREENING")).toEqual({ ok: true });
    expect(await statusOf(app.id)).toBe("DOCUMENT_SCREENING");
    expect(vi.mocked(revalidatePath).mock.calls.map((c) => c[0])).toEqual(
      expect.arrayContaining(["/applications", "/applications/board", "/"]),
    );
  });

  it("他人の応募の ID を送っても変わらない", async () => {
    const a = await createUser();
    const b = await createUser();
    const appB = await createApp(b.id);
    loginAs(a.id);

    const result = await moveApplicationAction(appB.id, "OFFERED");

    expect(result.ok).toBe(false);
    expect(await statusOf(appB.id)).toBe("APPLIED");
  });

  it.each(["toString", "UNKNOWN", "", 1, null])("存在しない選考状況（%s）は拒否する", async (status) => {
    const a = await createUser();
    const app = await createApp(a.id);
    loginAs(a.id);

    expect((await moveApplicationAction(app.id, status)).ok).toBe(false);
    expect(await statusOf(app.id)).toBe("APPLIED");
  });

  it("ID が文字列でなければ拒否する（Prisma の条件オブジェクトを送り込ませない）", async () => {
    const a = await createUser();
    const app1 = await createApp(a.id, "1");
    const app2 = await createApp(a.id, "2");
    loginAs(a.id);

    // { not: "" } が where にそのまま入ると「自分の応募すべて」が対象になってしまう
    expect((await moveApplicationAction({ not: "" }, "REJECTED")).ok).toBe(false);
    expect(await statusOf(app1.id)).toBe("APPLIED");
    expect(await statusOf(app2.id)).toBe("APPLIED");
  });
});

describe("listBoardApplications（ボードに並べる応募）", () => {
  beforeEach(resetDb);
  const NOW = new Date("2026-12-17T03:00:00Z");

  it("自分の応募だけを、優先度の高い順 → 更新日の新しい順で返す", async () => {
    const a = await createUser();
    const b = await createUser();
    const company = await prisma.company.create({ data: { userId: a.id, name: "A社" } });
    const base = { userId: a.id, companyId: company.id, status: "APPLIED" as const };
    await prisma.application.createMany({
      data: [
        { ...base, position: "低", priority: 3, updatedAt: new Date("2026-12-10T00:00:00Z") },
        { ...base, position: "高・古い", priority: 1, updatedAt: new Date("2026-12-01T00:00:00Z") },
        { ...base, position: "高・新しい", priority: 1, updatedAt: new Date("2026-12-05T00:00:00Z") },
      ],
    });
    await createApp(b.id, "他人");

    const result = await listBoardApplications(a.id, NOW);

    expect(result.map((r) => r.position)).toEqual(["高・新しい", "高・古い", "低"]);
    expect(result[0].company.name).toBe("A社");
  });

  it("次の面接は「現在以降で一番近いもの」を1件だけ含める（過去・日時未定は除く）", async () => {
    const a = await createUser();
    const app = await createApp(a.id);
    await prisma.interview.createMany({
      data: [
        { applicationId: app.id, stage: "過去", scheduledAt: new Date("2026-12-10T01:00:00Z") },
        { applicationId: app.id, stage: "最終", scheduledAt: new Date("2026-12-25T01:00:00Z") },
        { applicationId: app.id, stage: "二次", scheduledAt: new Date("2026-12-20T01:00:00Z") },
        { applicationId: app.id, stage: "未定", scheduledAt: null },
      ],
    });

    const [result] = await listBoardApplications(a.id, NOW);

    expect(result.interviews).toHaveLength(1);
    expect(result.interviews[0].stage).toBe("二次");
  });
});

describe("groupByStatus（列への振り分け）", () => {
  it("すべての選考状況の列を持ち、元の並び順を保って振り分ける", () => {
    const items = [
      { id: "1", status: "INTERVIEWING" as const },
      { id: "2", status: "APPLIED" as const },
      { id: "3", status: "INTERVIEWING" as const },
    ];

    const columns = groupByStatus(items);

    expect(Object.keys(columns)).toEqual([
      "CONSIDERING",
      "APPLIED",
      "DOCUMENT_SCREENING",
      "INTERVIEWING",
      "OFFERED",
      "REJECTED",
      "DECLINED",
    ]);
    expect(columns.INTERVIEWING.map((i) => i.id)).toEqual(["1", "3"]);
    expect(columns.APPLIED.map((i) => i.id)).toEqual(["2"]);
    expect(columns.OFFERED).toEqual([]);
  });
});
