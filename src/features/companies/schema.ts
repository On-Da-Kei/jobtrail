import { z } from "zod";
import { optionalText, requiredText } from "@/lib/form";

export const COMPANY_FIELDS = ["name", "url", "industry", "memo"] as const;
export type CompanyField = (typeof COMPANY_FIELDS)[number];

export const companySchema = z.object({
  name: requiredText("企業名", 100),
  // http / https だけを許可する（javascript: などをリンクとして表示しないため）
  url: optionalText(500).pipe(
    z
      .url({ protocol: /^https?$/, error: "http:// か https:// で始まる URL を入力してください" })
      .nullable(),
  ),
  industry: optionalText(50),
  memo: optionalText(2000),
});

export type CompanyInput = z.output<typeof companySchema>;
