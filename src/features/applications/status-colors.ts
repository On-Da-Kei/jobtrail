import type { ApplicationStatus } from "./status";

/**
 * 選考状況ごとの色（淡い背景＋同じ系統の濃い文字と枠）。応募一覧・詳細のバッジと
 * ダッシュボードのチップが同じものを使い、画面ごとに色がずれないようにする。
 * 色だけに頼らないよう、使う側は必ず選考状況の文字も出す。
 * 内定だけは黒い塗り（一番目立たせたい結果なので、色付きの中で浮くようにする）
 */
export const STATUS_COLOR_CLASSES: Record<ApplicationStatus, string> = {
  CONSIDERING: "border-border bg-background text-foreground",
  APPLIED: "border-sky-200 bg-sky-100 text-sky-800",
  DOCUMENT_SCREENING: "border-violet-200 bg-violet-100 text-violet-800",
  INTERVIEWING: "border-amber-200 bg-amber-100 text-amber-800",
  OFFERED: "border-primary bg-primary text-primary-foreground",
  REJECTED: "border-rose-200 bg-rose-100 text-rose-800",
  DECLINED: "border-neutral-200 bg-neutral-100 text-neutral-600",
};
