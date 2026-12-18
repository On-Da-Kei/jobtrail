import { expect, test } from "@playwright/test";
import { startAsGuest } from "./helpers";

const COMPANY = "E2Eテスト株式会社";
const POSITION = "E2Eエンジニア";

test("企業と応募を追加し、選考ステップを記録できる。別のゲストからは見えない", async ({ page, browser }) => {
  await startAsGuest(page);

  // 企業を追加
  await page.goto("/companies/new");
  await page.getByLabel("企業名").fill(COMPANY);
  await page.getByRole("button", { name: "追加する" }).click();
  await expect(page).toHaveURL("/companies");
  await expect(page.getByText(COMPANY)).toBeVisible();

  // 応募を追加 → 詳細ページへ
  await page.goto("/applications/new");
  await page.getByLabel("企業").selectOption({ label: COMPANY });
  await page.getByLabel("ポジション").fill(POSITION);
  await page.getByRole("button", { name: "追加する" }).click();
  await expect(page).toHaveURL(/\/applications\/[^/]+$/);
  await expect(page.getByRole("heading", { name: new RegExp(POSITION) })).toBeVisible();

  // 選考ステップを記録
  await page.getByLabel("選考ステップ").fill("一次面接");
  await page.getByLabel("選考ステップ").press("Enter");
  await expect(page.getByRole("listitem").filter({ hasText: "一次面接" })).toBeVisible();

  // 一覧にも出る
  await page.goto("/applications");
  await expect(page.getByText(POSITION)).toBeVisible();

  // 別のブラウザ（＝別の cookie）で新しいゲストになると、追加した応募は見えない
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await startAsGuest(otherPage);
  await otherPage.goto("/applications");
  await expect(otherPage.getByText("株式会社ミナトソフト").first()).toBeVisible();
  await expect(otherPage.getByText(POSITION)).toHaveCount(0);
  await other.close();
});
