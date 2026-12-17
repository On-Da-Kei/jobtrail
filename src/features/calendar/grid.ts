// 月カレンダーのマス目と、予定の日ごとの振り分け。DB を使わない純粋関数。
// 日付の区切りは日本時間。内部では「日本時間の年月日を UTC の 0:00 として持つ Date」で計算し、
// 外に出す範囲（start / end）だけ本当の時刻（日本時間 0:00 = UTC 前日 15:00）に戻す。

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;

export type YearMonth = { year: number; month: number }; // month は 1〜12

/** 日本時間の年月日（を UTC の 0:00 として表した Date） */
const toJstDate = (d: Date) => {
  const jst = new Date(d.getTime() + JST_OFFSET_MS);
  return new Date(Date.UTC(jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate()));
};

const ymd = (d: Date) => d.toISOString().slice(0, 10);

/** その日時が日本時間で何日か（"2026-12-17"） */
export function jstDayKey(d: Date): string {
  return ymd(toJstDate(d));
}

export function monthKey(m: YearMonth): string {
  return `${m.year}-${String(m.month).padStart(2, "0")}`;
}

/** URL の ?month= を読む。YYYY-MM の形（1000〜9999年、1〜12月）以外は日本時間の今月 */
export function parseMonth(value: unknown, now: Date): YearMonth {
  if (typeof value === "string") {
    const match = /^([1-9]\d{3})-(0[1-9]|1[0-2])$/.exec(value);
    if (match) return { year: Number(match[1]), month: Number(match[2]) };
  }
  const today = toJstDate(now);
  return { year: today.getUTCFullYear(), month: today.getUTCMonth() + 1 };
}

export function shiftMonth(m: YearMonth, delta: number): YearMonth {
  const d = new Date(Date.UTC(m.year, m.month - 1 + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

export type CalendarDay = { key: string; day: number; inMonth: boolean; isToday: boolean; weekday: number };

/**
 * 月曜始まりのマス目（4〜6週）。start〜end（end は含まない）は、
 * マス目に見えている範囲を日本時間 0:00 で区切った本当の時刻
 */
export function buildMonthGrid(m: YearMonth, now: Date): { days: CalendarDay[]; start: Date; end: Date } {
  const first = new Date(Date.UTC(m.year, m.month - 1, 1));
  const last = new Date(Date.UTC(m.year, m.month, 0));
  const gridStart = new Date(first.getTime() - ((first.getUTCDay() + 6) % 7) * DAY_MS);
  const gridEnd = new Date(last.getTime() + (7 - ((last.getUTCDay() + 6) % 7)) * DAY_MS); // 最終日の翌週の月曜
  const todayKey = jstDayKey(now);

  const days: CalendarDay[] = [];
  for (let t = gridStart.getTime(); t < gridEnd.getTime(); t += DAY_MS) {
    const d = new Date(t);
    days.push({
      key: ymd(d),
      day: d.getUTCDate(),
      inMonth: d.getUTCMonth() === m.month - 1,
      isToday: ymd(d) === todayKey,
      weekday: (d.getUTCDay() + 6) % 7, // 0 = 月曜
    });
  }
  return {
    days,
    start: new Date(gridStart.getTime() - JST_OFFSET_MS),
    end: new Date(gridEnd.getTime() - JST_OFFSET_MS),
  };
}

/** 予定を日本時間の日ごとにまとめる。同じ日の中は時刻順 */
export function groupByDay<T extends { at: Date }>(events: T[]): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const e of [...events].sort((a, b) => a.at.getTime() - b.at.getTime())) {
    const key = jstDayKey(e.at);
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  return groups;
}
