import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

describe("テスト環境", () => {
  it("@/ のパスで src 配下を読み込める", () => {
    expect(cn("a", false && "b", "c")).toBe("a c");
  });
});
