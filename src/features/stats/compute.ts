// 統計の集計。DB を使わない純粋関数にして、境目（日本時間の月・週の切り替わり、
// 分母0の通過率など）をテストで確かめられるようにしている。
//
// 選考状況の履歴は持っていないので、「どこまで進んだか」は今のデータから推定する：
// 現在の選考状況と、記録された選考ステップ（名前に「面接」を含むもの）を手がかりにする。
import type { ApplicationStatus } from "@/features/applications/status";
import { STAGE_SUGGESTIONS, type InterviewResult } from "@/features/interviews/labels";

export type StatsApp = {
  status: ApplicationStatus;
  source: string | null;
  appliedAt: Date | null;
  interviews: { stage: string; result: InterviewResult }[];
};

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;

/** 通過率。分母が0なら null（「0%」と「まだ母数がない」を区別する） */
export function rate(numerator: number, denominator: number): number | null {
  return denominator === 0 ? null : numerator / denominator;
}

const isApplied = (a: StatsApp) => a.status !== "CONSIDERING";
const isOffered = (a: StatsApp) => a.status === "OFFERED";
/** 面接に進んだか：面接中・内定、または「面接」を含む選考ステップの記録がある（不採用・辞退でも） */
const reachedInterview = (a: StatsApp) =>
  a.status === "INTERVIEWING" || a.status === "OFFERED" || a.interviews.some((i) => i.stage.includes("面接"));

export type FunnelStage = { key: string; label: string; count: number; rateFromPrev: number | null };

/** 選考の進み具合：応募した → 面接に進んだ → 内定 */
export function computeFunnel(apps: StatsApp[]): FunnelStage[] {
  const applied = apps.filter(isApplied);
  const interviewed = applied.filter(reachedInterview).length;
  const offered = applied.filter(isOffered).length;
  return [
    { key: "applied", label: "応募した", count: applied.length, rateFromPrev: null },
    { key: "interviewed", label: "面接に進んだ", count: interviewed, rateFromPrev: rate(interviewed, applied.length) },
    { key: "offered", label: "内定", count: offered, rateFromPrev: rate(offered, interviewed) },
  ];
}

export type SourceRow = { source: string; applied: number; interviewed: number; offered: number };
const NO_SOURCE = "未設定";

/** 応募経路ごとの成績。応募した数の多い順、「未設定」は最後 */
export function computeSourceStats(apps: StatsApp[]): SourceRow[] {
  const rows = new Map<string, SourceRow>();
  for (const a of apps.filter(isApplied)) {
    const source = a.source?.trim() || NO_SOURCE;
    const row = rows.get(source) ?? { source, applied: 0, interviewed: 0, offered: 0 };
    row.applied += 1;
    if (reachedInterview(a)) row.interviewed += 1;
    if (isOffered(a)) row.offered += 1;
    rows.set(source, row);
  }
  return [...rows.values()].sort((x, y) => {
    if ((x.source === NO_SOURCE) !== (y.source === NO_SOURCE)) return x.source === NO_SOURCE ? 1 : -1;
    return y.applied - x.applied || x.source.localeCompare(y.source, "ja");
  });
}

export type StageRow = { stage: string; passed: number; failed: number; pending: number };

/** 選考ステップ名ごとの結果。よく使う名前は選考の流れの順、それ以外はあとに件数の多い順 */
export function computeStageStats(interviews: { stage: string; result: InterviewResult }[]): StageRow[] {
  const rows = new Map<string, StageRow>();
  for (const i of interviews) {
    const stage = i.stage.trim();
    const row = rows.get(stage) ?? { stage, passed: 0, failed: 0, pending: 0 };
    if (i.result === "PASSED") row.passed += 1;
    else if (i.result === "FAILED") row.failed += 1;
    else row.pending += 1;
    rows.set(stage, row);
  }
  const order = (stage: string) => {
    const index = STAGE_SUGGESTIONS.indexOf(stage);
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  const total = (r: StageRow) => r.passed + r.failed + r.pending;
  return [...rows.values()].sort(
    (x, y) => order(x.stage) - order(y.stage) || total(y) - total(x) || x.stage.localeCompare(y.stage, "ja"),
  );
}

export type PeriodCount = { key: string; label: string; fullLabel: string; count: number };

/**
 * 直近 months か月の件数を古い順に。dates は「日付だけ」の列（応募日）なので、その年月で数える。
 * 「今月」がいつかは日本時間で決める
 */
export function countByMonth(dates: Date[], now: Date, months = 12): PeriodCount[] {
  const jstNow = new Date(now.getTime() + JST_OFFSET_MS);
  const result: PeriodCount[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(jstNow.getUTCFullYear(), jstNow.getUTCMonth() - i, 1));
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    result.push({ key: `${y}-${String(m).padStart(2, "0")}`, label: `${m}月`, fullLabel: `${y}年${m}月`, count: 0 });
  }
  const byKey = new Map(result.map((r) => [r.key, r]));
  for (const date of dates) {
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    const bucket = byKey.get(key);
    if (bucket) bucket.count += 1;
  }
  return result;
}

/** 日本時間で、その日時が属する週の月曜 0:00（を UTC の 0:00 として表した日付） */
function jstWeekStart(date: Date): Date {
  const jst = new Date(date.getTime() + JST_OFFSET_MS);
  const daysFromMonday = (jst.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate() - daysFromMonday));
}

const ymd = (d: Date) => d.toISOString().slice(0, 10);

/** 直近 weeks 週の件数を古い順に。週は日本時間の月曜 0:00 始まり */
export function countByWeek(dates: Date[], now: Date, weeks = 8): PeriodCount[] {
  const thisWeek = jstWeekStart(now);
  const result: PeriodCount[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = new Date(thisWeek.getTime() - i * 7 * DAY_MS);
    const label = `${start.getUTCMonth() + 1}/${start.getUTCDate()}〜`;
    result.push({ key: ymd(start), label, fullLabel: `${start.getUTCFullYear()}/${label}`, count: 0 });
  }
  const byKey = new Map(result.map((r) => [r.key, r]));
  for (const date of dates) {
    const bucket = byKey.get(ymd(jstWeekStart(date)));
    if (bucket) bucket.count += 1;
  }
  return result;
}
