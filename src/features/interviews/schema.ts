import { z } from "zod";
import { optionalJstDateTime, optionalText, requiredText } from "@/lib/form";
import { InterviewResult } from "./labels";

export const INTERVIEW_FIELDS = ["stage", "scheduledAt", "result", "memo"] as const;
export type InterviewField = (typeof INTERVIEW_FIELDS)[number];

export const interviewSchema = z.object({
  stage: requiredText("選考ステップ", 50),
  scheduledAt: optionalJstDateTime(),
  result: z.enum(InterviewResult, { error: "結果を選んでください" }),
  memo: optionalText(5000),
});

export type InterviewInput = z.output<typeof interviewSchema>;
