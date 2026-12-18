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
      isGuest: false,
    });
  });

  // Auth.js は DB セッションの期限をアクセスのたびに延ばすので、
  // 「作ってから24時間」はセッションの期限ではなく、ここで判定する
  it("作ってから24時間未満のゲストは isGuest: true で返す", async () => {
    const createdAt = new Date(Date.now() - 23 * 60 * 60 * 1000).toISOString();
    authMock.mockResolvedValue({
      user: { id: "g1", name: "ゲスト", email: null, isGuest: true, guestCreatedAt: createdAt },
      expires: "",
    });
    await expect(requireUser()).resolves.toMatchObject({ id: "g1", isGuest: true });
  });

  it("作ってから24時間を過ぎたゲストは、cookie が残っていても /login にリダイレクトする", async () => {
    const createdAt = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString();
    authMock.mockResolvedValue({
      user: { id: "g1", name: "ゲスト", email: null, isGuest: true, guestCreatedAt: createdAt },
      expires: "",
    });
    await expect(requireUser()).rejects.toThrow("REDIRECT:/login");
  });
});

describe("redirectIfLoggedIn（/login 用）", () => {
  beforeEach(() => authMock.mockReset());

  it("ログイン済みならダッシュボードへリダイレクトする", async () => {
    const { redirectIfLoggedIn } = await import("@/lib/auth-guard");
    authMock.mockResolvedValue({ user: { id: "u1", name: null, email: null }, expires: "" });
    await expect(redirectIfLoggedIn()).rejects.toThrow("REDIRECT:/");
  });

  it("未ログインなら何もしない（ログイン画面をそのまま出す）", async () => {
    const { redirectIfLoggedIn } = await import("@/lib/auth-guard");
    authMock.mockResolvedValue(null);
    await expect(redirectIfLoggedIn()).resolves.toBeNull();
  });
});
