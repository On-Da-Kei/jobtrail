import { describe, expect, it } from "vitest";
import { optionalDate, optionalJstDateTime } from "@/lib/form";

describe("optionalJstDateTime（日時の項目）", () => {
  const parse = (v: string) => optionalJstDateTime().safeParse(v);

  it("正しい日時は日本時間として受け付ける。空欄は null", () => {
    expect(parse("2026-12-20T10:00").data).toEqual(new Date("2026-12-20T01:00:00Z"));
    expect(parse("2028-02-29T23:59").data).toEqual(new Date("2028-02-29T14:59:00Z"));
    expect(parse("").data).toBeNull();
  });

  it("存在しない日付・時刻は、繰り上げずにエラーにする", () => {
    for (const v of ["2026-02-30T10:00", "2026-02-29T10:00", "2026-04-31T10:00", "2026-12-20T24:00", "2026-12-20T10:60"]) {
      const result = parse(v);
      expect(result.success, v).toBe(false);
      expect(result.error?.issues[0].message).toBe("日時を正しく入力してください");
    }
  });
});

describe("optionalDate（日付の項目）", () => {
  it("存在しない日付はエラーにする", () => {
    expect(optionalDate().safeParse("2026-02-30").success).toBe(false);
    expect(optionalDate().safeParse("2028-02-29").data).toEqual(new Date("2028-02-29T00:00:00Z"));
  });
});
