import { describe, expect, it } from "vitest";
import { formatJst, parseJstDateTime, toJstDateTimeInputValue } from "@/lib/datetime";

// サーバー（Vercel）は UTC で動くので、入力された日時を「日本時間」として明示的に扱う必要がある
describe("日本時間の日時変換", () => {
  it("フォームの入力値を日本時間として解釈する", () => {
    expect(parseJstDateTime("2026-12-20T10:00").toISOString()).toBe("2026-12-20T01:00:00.000Z");
  });

  it("日本時間の深夜0時台は、UTC では前日になる", () => {
    expect(parseJstDateTime("2026-12-20T00:30").toISOString()).toBe("2026-12-19T15:30:00.000Z");
  });

  it("日本時間の形式で表示する（0時は 00:00 と表示）", () => {
    expect(formatJst(new Date("2026-12-20T01:00:00Z"))).toBe("2026/12/20 10:00");
    expect(formatJst(new Date("2026-12-19T15:00:00Z"))).toBe("2026/12/20 00:00");
  });

  it("フォームの初期値用に、日本時間の \"YYYY-MM-DDTHH:mm\" に戻す", () => {
    expect(toJstDateTimeInputValue(new Date("2026-12-19T15:30:00Z"))).toBe("2026-12-20T00:30");
    expect(toJstDateTimeInputValue(null)).toBe("");
  });

  it("変換して戻すと元の入力値になる", () => {
    const input = "2026-03-31T23:59";
    expect(toJstDateTimeInputValue(parseJstDateTime(input))).toBe(input);
  });
});
