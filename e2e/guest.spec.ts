import { expect, test } from "@playwright/test";
import { startAsGuest } from "./helpers";

test("ゲストで試すと、デモデータ入りのダッシュボードが開く", async ({ page }) => {
  await startAsGuest(page);

  await expect(page.getByRole("banner").getByText("ゲスト")).toBeVisible();
  // デモデータ：直近の面接と、期限が近いタスク
  await expect(page.getByText("二次面接", { exact: true })).toBeVisible();
  await expect(page.getByText("二次面接の逆質問を準備")).toBeVisible();
});

test("ログアウトすると、ログイン後の画面には入れない", async ({ page }) => {
  await startAsGuest(page);

  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL("/login");

  await page.goto("/applications");
  await expect(page).toHaveURL("/login");
});
