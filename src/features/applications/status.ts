import { ApplicationStatus } from "@/generated/prisma/enums";

export { ApplicationStatus };

/** 選考状況の表示名（DB の値は英語、画面では日本語） */
export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  CONSIDERING: "検討中",
  APPLIED: "応募済み",
  DOCUMENT_SCREENING: "書類選考",
  INTERVIEWING: "面接中",
  OFFERED: "内定",
  REJECTED: "不採用",
  DECLINED: "辞退",
};

/** 選考の流れに沿った並び順（フィルタやセレクトボックスで使う） */
export const STATUSES = Object.keys(STATUS_LABELS) as ApplicationStatus[];

export function isApplicationStatus(value: unknown): value is ApplicationStatus {
  // "toString" in {} は true になるので in は使わない。自分で定義したキーだけを見る
  return typeof value === "string" && Object.hasOwn(STATUS_LABELS, value);
}

/** 「選考中」のまとまり（応募済み〜面接中）。一覧の絞り込みとダッシュボードで使う */
export const IN_PROGRESS = "IN_PROGRESS" as const;
export const IN_PROGRESS_STATUSES: ApplicationStatus[] = ["APPLIED", "DOCUMENT_SCREENING", "INTERVIEWING"];

/** 一覧の絞り込み：選考状況1つ、または「選考中」のまとまり */
export type StatusFilter = ApplicationStatus | typeof IN_PROGRESS;

export const STATUS_FILTER_LABELS: Record<StatusFilter, string> = { ...STATUS_LABELS, IN_PROGRESS: "選考中" };

/** 優先度（1=高 2=中 3=低） */
export const PRIORITY_LABELS: Record<number, string> = { 1: "高", 2: "中", 3: "低" };

/** 応募経路の入力候補（自由入力もできる） */
export const SOURCE_SUGGESTIONS = ["転職サイト", "転職エージェント", "スカウト", "リファラル", "企業HP"];
