import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db";
import { GUEST_TTL_MS, createGuest } from "@/features/guest/guest";
import { resetDb } from "./helpers/db";

// cookies() / headers() / redirect() を差し替えて、Server Action が置く cookie を確かめる
const setCookie = vi.fn();
let forwardedProto: string | null = null;
vi.mock("next/headers", () => ({
  cookies: async () => ({ set: setCookie }),
  headers: async () => new Headers(forwardedProto ? { "x-forwarded-proto": forwardedProto } : {}),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

const { startGuestSession } = await import("@/features/guest/actions");

describe("startGuestSession（ゲストで試す）", () => {
  beforeEach(async () => {
    await resetDb();
    setCookie.mockReset();
  });

  it("https では __Secure- 付きの Auth.js のセッション cookie を置き、ダッシュボードへ移す", async () => {
    forwardedProto = "https";
    await expect(startGuestSession()).rejects.toThrow("REDIRECT:/");

    expect(setCookie).toHaveBeenCalledOnce();
    const [name, value, options] = setCookie.mock.calls[0];
    expect(name).toBe("__Secure-authjs.session-token");
    expect(options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/", secure: true });

    // cookie の値は、DB にあるゲストのセッションと一致する
    const session = await prisma.session.findUniqueOrThrow({
      where: { sessionToken: value },
      include: { user: true },
    });
    expect(session.user.isGuest).toBe(true);
    expect(options.expires).toEqual(session.expires);
  });

  it("http（開発中の localhost）では接頭辞なしの名前にする（Auth.js と同じ）", async () => {
    forwardedProto = "http";
    await expect(startGuestSession()).rejects.toThrow("REDIRECT:/");
    const [name, , options] = setCookie.mock.calls[0];
    expect(name).toBe("authjs.session-token");
    expect(options.secure).toBe(false);
  });

  it("呼ぶたびに、24時間を過ぎたゲストを消す", async () => {
    forwardedProto = "https";
    const old = await createGuest(new Date(Date.now() - GUEST_TTL_MS - 1000));
    await expect(startGuestSession()).rejects.toThrow("REDIRECT:/");
    expect(await prisma.user.findUnique({ where: { id: old.userId } })).toBeNull();
    expect(await prisma.user.count({ where: { isGuest: true } })).toBe(1);
  });
});
