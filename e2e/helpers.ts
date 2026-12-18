import { expect, type Page } from "@playwright/test";

/** 「ゲストで試す」でログインする。テストごとに新しいゲスト（＝自分専用のデモデータ）になる */
export async function startAsGuest(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByRole("button", { name: "ゲストで試す（登録不要）" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "ダッシュボード" })).toBeVisible();
}
