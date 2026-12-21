import { z } from "zod";
import { optionalDate, optionalInt, optionalText, requiredText } from "@/lib/form";
import { ApplicationStatus } from "./status";

export const APPLICATION_FIELDS = [
  "companyName",
  "companyUrl",
  "position",
  "status",
  "source",
  "appliedAt",
  "salaryMin",
  "salaryMax",
  "priority",
  "memo",
] as const;
export type ApplicationField = (typeof APPLICATION_FIELDS)[number];

export const applicationSchema = z
  .object({
    companyName: requiredText("企業名", 100),
    // http / https だけを許可する（javascript: などをリンクとして表示しないため）
    companyUrl: optionalText(500).pipe(
      z
        .url({ protocol: /^https?$/, error: "http:// か https:// で始まる URL を入力してください" })
        .nullable(),
    ),
    position: requiredText("ポジション", 100),
    status: z.enum(ApplicationStatus, { error: "選考状況を選んでください" }),
    source: optionalText(50),
    appliedAt: optionalDate(),
    salaryMin: optionalInt(10000), // 万円
    salaryMax: optionalInt(10000), // 万円
    priority: z.coerce
      .number({ error: "優先度を選んでください" })
      .int()
      .min(1, "優先度を選んでください")
      .max(3, "優先度を選んでください"),
    memo: optionalText(2000),
  })
  .refine((v) => v.salaryMin == null || v.salaryMax == null || v.salaryMin <= v.salaryMax, {
    path: ["salaryMax"],
    message: "上限は下限以上にしてください",
  });

export type ApplicationInput = z.output<typeof applicationSchema>;
