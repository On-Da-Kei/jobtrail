import { describe, expect, it } from "vitest";
import { isEmailAllowed } from "@/features/auth/allowlist";

// ALLOWED_EMAILS：ログインを許可するメールアドレス（カンマ区切り）。"*" なら誰でも
describe("isEmailAllowed", () => {
  it("リストにあるアドレスは許可する（前後の空白・大文字小文字は無視）", () => {
    expect(isEmailAllowed("Me@Example.com", " me@example.com , friend@example.com ")).toBe(true);
    expect(isEmailAllowed("friend@example.com", "me@example.com,friend@example.com")).toBe(true);
  });

  it("リストにないアドレスは許可しない", () => {
    expect(isEmailAllowed("stranger@example.com", "me@example.com")).toBe(false);
  });

  it("前方一致・部分一致では許可しない", () => {
    expect(isEmailAllowed("me@example.com.evil.test", "me@example.com")).toBe(false);
    expect(isEmailAllowed("e@example.com", "me@example.com")).toBe(false);
  });

  it("\"*\" なら誰でも許可する", () => {
    expect(isEmailAllowed("anyone@example.com", "*")).toBe(true);
  });

  it("設定がない・空なら誰も許可しない（設定し忘れで全世界に開かないように）", () => {
    expect(isEmailAllowed("me@example.com", undefined)).toBe(false);
    expect(isEmailAllowed("me@example.com", "")).toBe(false);
    expect(isEmailAllowed("me@example.com", " , ")).toBe(false);
  });

  it("メールアドレスがなければ許可しない", () => {
    expect(isEmailAllowed(null, "*")).toBe(false);
    expect(isEmailAllowed(undefined, "me@example.com")).toBe(false);
  });
});
