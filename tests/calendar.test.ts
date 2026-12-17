import { describe, expect, it } from "vitest";
import { buildMonthGrid, groupByDay, jstDayKey, monthKey, parseMonth, shiftMonth } from "@/features/calendar/grid";

const NOW = new Date("2026-12-17T03:00:00Z"); // 日本時間 2026/12/17 12:00

describe("parseMonth（URL の ?month=）", () => {
  it("YYYY-MM の形なら、その月", () => {
    expect(parseMonth("2027-02", NOW)).toEqual({ year: 2027, month: 2 });
  });

  it("不正な値・配列・なしは、日本時間の今月", () => {
    for (const v of [undefined, "2026-13", "2026-00", "2026-1", "abc", ["2027-01"], "0999-01"]) {
      expect(parseMonth(v, NOW)).toEqual({ year: 2026, month: 12 });
    }
    // UTC では 12/31 だが、日本時間では 1/1
    expect(parseMonth(undefined, new Date("2026-12-31T15:00:00Z"))).toEqual({ year: 2027, month: 1 });
  });
});

describe("shiftMonth / monthKey", () => {
  it("年をまたいで前後の月に移る", () => {
    expect(monthKey(shiftMonth({ year: 2026, month: 12 }, 1))).toBe("2027-01");
    expect(monthKey(shiftMonth({ year: 2026, month: 1 }, -1))).toBe("2025-12");
  });
});

describe("buildMonthGrid（月曜始まりのマス目）", () => {
  it("2026年12月：12/1（火）なので前の月の 11/30（月）から始まり、1/3（日）で終わる", () => {
    const grid = buildMonthGrid({ year: 2026, month: 12 }, NOW);
    expect(grid.days).toHaveLength(35);
    expect(grid.days[0]).toMatchObject({ key: "2026-11-30", day: 30, inMonth: false });
    expect(grid.days[1]).toMatchObject({ key: "2026-12-01", day: 1, inMonth: true });
    expect(grid.days.at(-1)).toMatchObject({ key: "2027-01-03", inMonth: false });
    expect(grid.days.filter((d) => d.isToday).map((d) => d.key)).toEqual(["2026-12-17"]);
    // 範囲は日本時間の 0:00（UTC では前日 15:00）
    expect(grid.start).toEqual(new Date("2026-11-29T15:00:00Z"));
    expect(grid.end).toEqual(new Date("2027-01-03T15:00:00Z"));
  });

  it("2027年2月（月曜始まり・28日）はちょうど4週", () => {
    const grid = buildMonthGrid({ year: 2027, month: 2 }, NOW);
    expect(grid.days).toHaveLength(28);
    expect(grid.days[0].key).toBe("2027-02-01");
    expect(grid.days.at(-1)?.key).toBe("2027-02-28");
  });

  it("うるう年の 2028年2月は 29日まで", () => {
    const grid = buildMonthGrid({ year: 2028, month: 2 }, NOW);
    expect(grid.days.filter((d) => d.inMonth).at(-1)?.key).toBe("2028-02-29");
  });

  it("6週にまたがる月（2026年8月：8/1 が土曜、31日まで）", () => {
    const grid = buildMonthGrid({ year: 2026, month: 8 }, NOW);
    expect(grid.days).toHaveLength(42);
  });
});

describe("jstDayKey / groupByDay", () => {
  it("日本時間の日付で分ける（UTC 15:00 は翌日 0:00）", () => {
    expect(jstDayKey(new Date("2026-12-16T14:59:00Z"))).toBe("2026-12-16");
    expect(jstDayKey(new Date("2026-12-16T15:00:00Z"))).toBe("2026-12-17");
  });

  it("日ごとにまとめ、同じ日の中は時刻順", () => {
    const at = (iso: string, id: string) => ({ id, at: new Date(iso) });
    const groups = groupByDay([
      at("2026-12-17T05:00:00Z", "b"),
      at("2026-12-16T15:30:00Z", "a"), // 日本時間 12/17 0:30
      at("2026-12-18T00:00:00Z", "c"),
    ]);
    expect(groups.get("2026-12-17")?.map((e) => e.id)).toEqual(["a", "b"]);
    expect(groups.get("2026-12-18")?.map((e) => e.id)).toEqual(["c"]);
  });
});
