import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { getTaskDueState } from "@/features/tasks/due";
import {
  createTask,
  deleteTask,
  getDueSoonTasks,
  listTasks,
  setTaskCompleted,
  updateTask,
} from "@/features/tasks/queries";
import { createUser, resetDb } from "./helpers/db";

const NOW = new Date("2026-12-17T03:00:00Z"); // 日本時間 12/17 12:00
const DAY = 86_400_000;
const at = (ms: number) => new Date(NOW.getTime() + ms);

async function createApp(userId: string, position = "職種") {
  const company = await prisma.company.create({ data: { userId, name: `${position}の会社` } });
  return prisma.application.create({ data: { userId, companyId: company.id, position } });
}

describe("getTaskDueState（期限の状態）", () => {
  it("完了していれば、締め切りに関係なく done", () => {
    expect(getTaskDueState(at(-DAY), at(-1), NOW)).toBe("done");
  });

  it("締め切りがなければ none（期限切れにはならない）", () => {
    expect(getTaskDueState(null, null, NOW)).toBe("none");
  });

  it("締め切りを過ぎていれば overdue", () => {
    expect(getTaskDueState(at(-1), null, NOW)).toBe("overdue");
  });

  it("締め切りちょうどの瞬間は soon（まだ期限切れではない）", () => {
    expect(getTaskDueState(NOW, null, NOW)).toBe("soon");
  });

  it("7日以内なら soon、ちょうど7日後からは later", () => {
    expect(getTaskDueState(at(7 * DAY - 1), null, NOW)).toBe("soon");
    expect(getTaskDueState(at(7 * DAY), null, NOW)).toBe("later");
  });
});

describe("タスクの追加・更新・完了・削除（所有者チェック）", () => {
  beforeEach(resetDb);

  it("自分の応募にはタスクを追加でき、他人の応募・存在しない応募には追加できない", async () => {
    const a = await createUser();
    const b = await createUser();
    const appA = await createApp(a.id);
    const appB = await createApp(b.id);
    const input = { title: "ES 提出", dueAt: at(DAY) };

    expect(await createTask(a.id, appA.id, input)).toBe(true);
    expect(await createTask(a.id, appB.id, input)).toBe(false);
    expect(await createTask(a.id, "no-such-id", input)).toBe(false);
    expect(await prisma.task.count()).toBe(1);
  });

  it("他人のタスクは更新・完了・削除できず、中身も変わらない", async () => {
    const a = await createUser();
    const b = await createUser();
    const appB = await createApp(b.id);
    const task = await prisma.task.create({ data: { applicationId: appB.id, title: "Bのタスク" } });

    expect(await updateTask(a.id, task.id, { title: "書き換え", dueAt: null })).toBe(false);
    expect(await setTaskCompleted(a.id, task.id, true, NOW)).toBe(false);
    expect(await deleteTask(a.id, task.id)).toBe(false);

    const after = await prisma.task.findUniqueOrThrow({ where: { id: task.id } });
    expect(after.title).toBe("Bのタスク");
    expect(after.completedAt).toBeNull();
  });

  it("完了にすると完了日時が入り、未完了に戻すと消える", async () => {
    const a = await createUser();
    const app = await createApp(a.id);
    const task = await prisma.task.create({ data: { applicationId: app.id, title: "課題" } });

    expect(await setTaskCompleted(a.id, task.id, true, NOW)).toBe(true);
    expect((await prisma.task.findUniqueOrThrow({ where: { id: task.id } })).completedAt).toEqual(NOW);

    expect(await setTaskCompleted(a.id, task.id, false, NOW)).toBe(true);
    expect((await prisma.task.findUniqueOrThrow({ where: { id: task.id } })).completedAt).toBeNull();
  });

  it("応募を削除すると、そのタスクも消える", async () => {
    const a = await createUser();
    const app = await createApp(a.id);
    await prisma.task.create({ data: { applicationId: app.id, title: "課題" } });

    await prisma.application.delete({ where: { id: app.id } });
    expect(await prisma.task.count()).toBe(0);
  });
});

describe("listTasks / getDueSoonTasks（一覧）", () => {
  beforeEach(resetDb);

  async function seed() {
    const a = await createUser();
    const b = await createUser();
    const appA = await createApp(a.id, "自分");
    const appB = await createApp(b.id, "他人");
    await prisma.task.createMany({
      data: [
        { applicationId: appA.id, title: "締め切りなし", createdAt: at(-3 * DAY) },
        { applicationId: appA.id, title: "10日後", dueAt: at(10 * DAY) },
        { applicationId: appA.id, title: "期限切れ", dueAt: at(-DAY) },
        { applicationId: appA.id, title: "3日後", dueAt: at(3 * DAY) },
        { applicationId: appA.id, title: "完了・古い", dueAt: at(DAY), completedAt: at(-2 * DAY) },
        { applicationId: appA.id, title: "完了・新しい", dueAt: at(-DAY), completedAt: at(-DAY) },
        { applicationId: appB.id, title: "他人の期限切れ", dueAt: at(-DAY) },
      ],
    });
    return a;
  }

  it("未完了：締め切りの近い順、締め切りなしは最後。他人のタスクと完了したものは含まない", async () => {
    const a = await seed();
    const result = await listTasks(a.id, "open");
    expect(result.map((t) => t.title)).toEqual(["期限切れ", "3日後", "10日後", "締め切りなし"]);
    expect(result[0].application.company.name).toBe("自分の会社");
  });

  it("完了：完了日時の新しい順", async () => {
    const a = await seed();
    const result = await listTasks(a.id, "done");
    expect(result.map((t) => t.title)).toEqual(["完了・新しい", "完了・古い"]);
  });

  it("期限が近いタスク：期限切れ＋7日以内の未完了だけ（締め切りなし・8日以降・完了・他人は含まない）", async () => {
    const a = await seed();
    const result = await getDueSoonTasks(a.id, NOW);
    expect(result.map((t) => t.title)).toEqual(["期限切れ", "3日後"]);
  });
});
