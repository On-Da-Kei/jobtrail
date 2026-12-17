import { describe, expect, it } from "vitest";
import {
  computeFunnel,
  computeSourceStats,
  computeStageStats,
  countByMonth,
  countByWeek,
  rate,
  type StatsApp,
} from "@/features/stats/compute";
import { niceTicks } from "@/features/stats/scale";

const app = (overrides: Partial<StatsApp> = {}): StatsApp => ({
  status: "APPLIED",
  source: null,
  appliedAt: null,
  interviews: [],
  ...overrides,
});

describe("rate（通過率）", () => {
  it("分母が0なら null（0% と区別する）", () => {
    expect(rate(0, 0)).toBeNull();
    expect(rate(1, 4)).toBe(0.25);
  });
});

describe("computeFunnel（応募した → 面接に進んだ → 内定）", () => {
  it("検討中は応募に数えない。不採用・辞退でも「面接」の記録があれば面接に進んだと数える", () => {
    const funnel = computeFunnel([
      app({ status: "CONSIDERING", interviews: [{ stage: "一次面接", result: "PASSED" }] }),
      app({ status: "APPLIED" }),
      app({ status: "DOCUMENT_SCREENING" }),
      app({ status: "REJECTED", interviews: [{ stage: "書類選考", result: "FAILED" }] }),
      app({ status: "REJECTED", interviews: [{ stage: "一次面接（オンライン）", result: "FAILED" }] }),
      app({ status: "DECLINED", interviews: [{ stage: "最終面接", result: "PASSED" }] }),
      app({ status: "INTERVIEWING" }),
      app({ status: "OFFERED" }),
    ]);

    expect(funnel.map((s) => [s.label, s.count])).toEqual([
      ["応募した", 7],
      ["面接に進んだ", 4], // 面接の記録がある不採用・辞退 2件 ＋ 面接中 ＋ 内定
      ["内定", 1],
    ]);
    expect(funnel[0].rateFromPrev).toBeNull();
    expect(funnel[1].rateFromPrev).toBeCloseTo(4 / 7);
    expect(funnel[2].rateFromPrev).toBe(0.25);
  });

  it("応募が0件なら件数は0、通過率は null", () => {
    const funnel = computeFunnel([]);
    expect(funnel.map((s) => s.count)).toEqual([0, 0, 0]);
    expect(funnel[1].rateFromPrev).toBeNull();
  });
});

describe("computeSourceStats（応募経路ごと）", () => {
  it("応募した数の多い順。経路なし・空白は「未設定」として最後。検討中は数えない", () => {
    const rows = computeSourceStats([
      app({ source: "転職サイト" }),
      app({ source: " 転職エージェント ", status: "OFFERED" }),
      app({ source: "転職エージェント", status: "INTERVIEWING" }),
      app({ source: null }),
      app({ source: "   " }),
      app({ source: "転職サイト", status: "CONSIDERING" }),
    ]);

    expect(rows).toEqual([
      { source: "転職エージェント", applied: 2, interviewed: 2, offered: 1 },
      { source: "転職サイト", applied: 1, interviewed: 0, offered: 0 },
      { source: "未設定", applied: 2, interviewed: 0, offered: 0 },
    ]);
  });
});

describe("computeStageStats（選考ステップごとの結果）", () => {
  it("よく使うステップ名の順（候補の順）、それ以外はあとに件数の多い順", () => {
    const rows = computeStageStats([
      { stage: "最終面接", result: "PASSED" },
      { stage: "一次面接", result: "PASSED" },
      { stage: "一次面接", result: "FAILED" },
      { stage: "一次面接 ", result: "PENDING" },
      { stage: "社長面談", result: "FAILED" },
      { stage: "グループワーク", result: "PASSED" },
      { stage: "グループワーク", result: "FAILED" },
    ]);

    expect(rows).toEqual([
      { stage: "一次面接", passed: 1, failed: 1, pending: 1 },
      { stage: "最終面接", passed: 1, failed: 0, pending: 0 },
      { stage: "グループワーク", passed: 1, failed: 1, pending: 0 },
      { stage: "社長面談", passed: 0, failed: 1, pending: 0 },
    ]);
  });
});

describe("countByMonth（月ごとの応募数）", () => {
  const d = (s: string) => new Date(`${s}T00:00:00Z`); // 応募日は「日付だけ」の列

  it("直近 n か月を古い順に返し、範囲外は数えない", () => {
    const now = new Date("2026-12-17T03:00:00Z");
    const result = countByMonth([d("2026-12-01"), d("2026-12-31"), d("2026-10-15"), d("2025-12-31")], now, 3);
    expect(result.map((m) => [m.key, m.count])).toEqual([
      ["2026-10", 1],
      ["2026-11", 0],
      ["2026-12", 2],
    ]);
    expect(result[2]).toMatchObject({ label: "12月", fullLabel: "2026年12月" });
  });

  it("「今月」は日本時間で決める（UTC では 12/31 15:30 でも、日本時間では 1/1）", () => {
    const now = new Date("2026-12-31T15:30:00Z");
    const result = countByMonth([d("2027-01-01")], now, 2);
    expect(result.map((m) => [m.key, m.count])).toEqual([
      ["2026-12", 0],
      ["2027-01", 1],
    ]);
  });
});

describe("countByWeek（週ごとの完了タスク）", () => {
  it("日本時間の月曜 0:00 で区切る（UTC では日曜 15:00）", () => {
    const now = new Date("2026-12-17T03:00:00Z"); // 日本時間 12/17（木）
    const result = countByWeek(
      [
        new Date("2026-12-13T14:59:00Z"), // 日本時間 12/13（日）23:59 → 前の週
        new Date("2026-12-13T15:00:00Z"), // 日本時間 12/14（月）0:00 → 今週
        new Date("2026-12-16T10:00:00Z"), // 今週
        new Date("2026-11-01T00:00:00Z"), // 範囲外
      ],
      now,
      2,
    );
    expect(result.map((w) => [w.key, w.count])).toEqual([
      ["2026-12-07", 1],
      ["2026-12-14", 2],
    ]);
    expect(result[1]).toMatchObject({ label: "12/14〜" });
  });
});

describe("niceTicks（軸の目盛り）", () => {
  it("最大値を覆う、きりのいい間隔の目盛りを返す", () => {
    expect(niceTicks(0)).toEqual([0, 1]);
    expect(niceTicks(3)).toEqual([0, 1, 2, 3]);
    expect(niceTicks(7)).toEqual([0, 2, 4, 6, 8]);
    expect(niceTicks(23)).toEqual([0, 10, 20, 30]);
    expect(niceTicks(40)).toEqual([0, 10, 20, 30, 40]);
  });
});
