import { beforeEach, describe, expect, it, vi } from "vitest";

// auth() と redirect() を差し替えて、requireUser の判断だけをテストする
const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));
vi.mock("next/navigation", () => ({
  // 本物の redirect() も例外を投げて処理を止めるので、同じ動きにする
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));

const { requireUser } = await import("@/lib/auth-guard");

describe("requireUser", () => {
  beforeEach(() => authMock.mockReset());

  it("未ログインなら /login にリダイレクトする", async () => {
    authMock.mockResolvedValue(null);
    await expect(requireUser()).rejects.toThrow("REDIRECT:/login");
  });

  it("セッションに user.id がなければ /login にリダイレクトする", async () => {
    authMock.mockResolvedValue({ user: { name: "x" }, expires: "" });
    await expect(requireUser()).rejects.toThrow("REDIRECT:/login");
  });

  it("ログイン済みならユーザーを返す", async () => {
    authMock.mockResolvedValue({
      user: { id: "u1", name: "Taro", email: "taro@example.com" },
      expires: "",
    });
    await expect(requireUser()).resolves.toEqual({
      id: "u1",
      name: "Taro",
      email: "taro@example.com",
    });
  });
});
