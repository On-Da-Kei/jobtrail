import type { ApplicationStatus, InterviewResult } from "@/generated/prisma/client";

/**
 * ゲスト用のデモデータ（すべて架空）。
 * 日付は「ゲストを作った日（日本時間）」からの相対日 `day` と、日本時間の時刻 `time` で持つ。
 * 固定の日付にすると、日がたつにつれて「今後の面接」も「締め切り」もない画面になってしまうため。
 */
export type DemoAt = { day: number; time: string };

export type DemoCompany = { name: string; industry: string; memo?: string; created: number };

export type DemoApplication = {
  company: number; // DEMO_COMPANIES の添え字
  position: string;
  status: ApplicationStatus;
  source?: string;
  applied?: number; // 応募日（相対日）
  salary?: [number, number]; // 万円
  priority: 1 | 2 | 3;
  updated: DemoAt;
};

export type DemoInterview = {
  application: number; // DEMO_APPLICATIONS の添え字
  stage: string;
  at: DemoAt;
  result: InterviewResult;
  memo?: string;
};

export type DemoTask = { application: number; title: string; due?: DemoAt; done?: DemoAt };

export const DEMO_COMPANIES: DemoCompany[] = [
  {
    name: "株式会社ミナトソフト",
    industry: "SaaS",
    memo: "自社プロダクトは中小企業向けの勤怠管理\n二次面接は開発部長。チーム開発の進め方を聞かれそう",
    created: -32,
  },
  { name: "ブルーリーフ株式会社", industry: "Web制作", created: -16 },
  { name: "北斗データ株式会社", industry: "データ分析", memo: "データ基盤を Snowflake に移行中", created: -46 },
  { name: "合同会社ソラノ", industry: "EdTech", created: -73 },
  { name: "株式会社カエデラボ", industry: "FinTech", created: -88 },
  { name: "株式会社つばさモビリティ", industry: "モビリティ", created: -5 },
  { name: "株式会社しずくヘルスケア", industry: "ヘルスケア", created: -1 },
  { name: "アオバ商事株式会社", industry: "小売", created: -124 },
];

export const DEMO_APPLICATIONS: DemoApplication[] = [
  { company: 0, position: "フロントエンドエンジニア", status: "INTERVIEWING", source: "転職エージェント", applied: -27, salary: [600, 800], priority: 1, updated: { day: -1, time: "09:00" } },
  { company: 1, position: "Webエンジニア", status: "DOCUMENT_SCREENING", source: "転職サイト", applied: -9, salary: [500, 650], priority: 2, updated: { day: -6, time: "19:00" } },
  { company: 2, position: "データエンジニア", status: "INTERVIEWING", source: "スカウト", applied: -42, salary: [650, 850], priority: 1, updated: { day: -5, time: "12:00" } },
  { company: 3, position: "フルスタックエンジニア", status: "OFFERED", source: "リファラル", applied: -68, salary: [600, 750], priority: 1, updated: { day: -2, time: "10:00" } },
  { company: 4, position: "バックエンドエンジニア", status: "REJECTED", source: "転職サイト", applied: -86, salary: [700, 900], priority: 2, updated: { day: -69, time: "10:00" } },
  { company: 5, position: "アプリケーションエンジニア", status: "APPLIED", source: "企業HP", applied: -3, salary: [550, 700], priority: 3, updated: { day: -3, time: "20:00" } },
  { company: 6, position: "フロントエンドエンジニア", status: "CONSIDERING", priority: 2, updated: { day: -1, time: "21:00" } },
  { company: 7, position: "社内SE", status: "DECLINED", source: "転職エージェント", applied: -121, salary: [500, 600], priority: 3, updated: { day: -98, time: "10:00" } },
  { company: 0, position: "SRE", status: "REJECTED", source: "転職エージェント", applied: -50, salary: [650, 800], priority: 2, updated: { day: -43, time: "18:00" } },
  { company: 2, position: "機械学習エンジニア", status: "APPLIED", source: "スカウト", applied: -15, salary: [700, 900], priority: 2, updated: { day: -15, time: "12:00" } },
];

export const DEMO_INTERVIEWS: DemoInterview[] = [
  { application: 0, stage: "書類選考", at: { day: -22, time: "10:00" }, result: "PASSED" },
  { application: 0, stage: "一次面接", at: { day: -13, time: "14:00" }, result: "PASSED", memo: "React の設計について深掘りされた" },
  { application: 0, stage: "二次面接", at: { day: 1, time: "15:00" }, result: "PENDING" },
  { application: 2, stage: "書類選考", at: { day: -35, time: "10:00" }, result: "PASSED" },
  { application: 2, stage: "一次面接", at: { day: -16, time: "11:00" }, result: "PASSED" },
  { application: 2, stage: "最終面接", at: { day: 5, time: "16:00" }, result: "PENDING" },
  { application: 3, stage: "書類選考", at: { day: -63, time: "10:00" }, result: "PASSED" },
  { application: 3, stage: "一次面接", at: { day: -54, time: "13:00" }, result: "PASSED" },
  { application: 3, stage: "最終面接", at: { day: -37, time: "17:00" }, result: "PASSED" },
  { application: 4, stage: "書類選考", at: { day: -80, time: "10:00" }, result: "PASSED" },
  { application: 4, stage: "一次面接", at: { day: -70, time: "15:00" }, result: "FAILED", memo: "システム設計の質問にうまく答えられなかった" },
  { application: 7, stage: "書類選考", at: { day: -114, time: "10:00" }, result: "PASSED" },
  { application: 7, stage: "一次面接", at: { day: -105, time: "11:00" }, result: "PASSED" },
  { application: 8, stage: "書類選考", at: { day: -43, time: "10:00" }, result: "FAILED" },
  { application: 1, stage: "カジュアル面談", at: { day: -6, time: "18:00" }, result: "PASSED" },
  { application: 5, stage: "カジュアル面談", at: { day: 6, time: "12:00" }, result: "PENDING" },
];

export const DEMO_TASKS: DemoTask[] = [
  { application: 0, title: "二次面接の逆質問を準備", due: { day: 1, time: "09:00" } },
  { application: 1, title: "書類選考の結果を確認", due: { day: -2, time: "18:00" } },
  { application: 2, title: "技術課題を提出", due: { day: 4, time: "23:59" } },
  { application: 3, title: "内定承諾の回答", due: { day: 7, time: "18:00" } },
  { application: 6, title: "企業研究" },
  { application: 9, title: "カジュアル面談の日程を返信", due: { day: 22, time: "18:00" } },
  { application: 0, title: "ポートフォリオを更新", due: { day: -7, time: "23:59" }, done: { day: -7, time: "22:00" } },
  { application: 2, title: "最終面接の日程を確定", due: { day: -5, time: "18:00" }, done: { day: -5, time: "12:30" } },
  { application: 5, title: "ES を提出", due: { day: -3, time: "23:59" }, done: { day: -3, time: "19:40" } },
  { application: 3, title: "お礼のメールを送る", due: { day: -36, time: "12:00" }, done: { day: -37, time: "20:00" } },
  { application: 0, title: "職務経歴書を更新", due: { day: -28, time: "23:59" }, done: { day: -29, time: "23:00" } },
  { application: 2, title: "推薦状を依頼", due: { day: -12, time: "18:00" }, done: { day: -14, time: "10:00" } },
  { application: 1, title: "応募書類を作成", due: { day: -9, time: "12:00" }, done: { day: -10, time: "21:00" } },
  { application: 4, title: "一次面接の振り返り", due: { day: -69, time: "23:59" }, done: { day: -69, time: "22:00" } },
  { application: 9, title: "職務経歴書をデータ職向けに調整", due: { day: -16, time: "23:59" }, done: { day: -16, time: "23:30" } },
  { application: 2, title: "SQL の復習", due: { day: -19, time: "23:59" }, done: { day: -21, time: "22:00" } },
];
