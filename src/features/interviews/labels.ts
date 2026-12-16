import { InterviewResult } from "@/generated/prisma/enums";

export { InterviewResult };

export const RESULT_LABELS: Record<InterviewResult, string> = {
  PENDING: "結果待ち",
  PASSED: "通過",
  FAILED: "不通過",
};

export const RESULTS = Object.keys(RESULT_LABELS) as InterviewResult[];

/** 選考ステップ名の入力候補（自由入力もできる） */
export const STAGE_SUGGESTIONS = [
  "カジュアル面談",
  "書類選考",
  "適性検査",
  "コーディングテスト",
  "一次面接",
  "二次面接",
  "最終面接",
  "オファー面談",
];
