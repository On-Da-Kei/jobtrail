import { expect, test } from "@playwright/test";
import { startAsGuest } from "./helpers";

const COMPANY = "E2Eテスト株式会社";
const POSITION = "E2Eエンジニア";

test("企業名を入れて応募を追加し、選考ステップを記録できる。別のゲストからは見えない", async ({ page, browser }) => {
  await startAsGuest(page);

  // 応募を追加（企業名・URL・メモも同じ画面で入れる）→ 詳細ページへ
  await page.goto("/applications/new");
  await page.getByLabel("企業名").fill(COMPANY);
  await page.getByLabel("ポジション").fill(POSITION);
  await page.getByLabel("企業の URL").fill("https://example.com/e2e");
  await page.getByLabel("メモ").fill("E2Eのメモ");
  await page.getByRole("button", { name: "追加する" }).click();
  await expect(page).toHaveURL(/\/applications\/[^/]+$/);
  // 企業名は見出しで確かめる。getByText(COMPANY) だと、Next.js が画面移動のたびに見出しを入れる
  // 読み上げ用の欄（__next-route-announcer__）にも当たり、2つ見つかって失敗することがある
  await expect(page.getByRole("heading", { name: new RegExp(COMPANY) })).toBeVisible();
  await expect(page.getByText(POSITION)).toBeVisible();
  await expect(page.getByRole("link", { name: "https://example.com/e2e" })).toBeVisible();
  await expect(page.getByText("E2Eのメモ")).toBeVisible();

  // 選考ステップを記録
  await page.getByLabel("選考ステップ").fill("一次面接");
  await page.getByLabel("選考ステップ").press("Enter");
  await expect(page.getByRole("listitem").filter({ hasText: "一次面接" })).toBeVisible();

  // 一覧にも出る
  await page.goto("/applications");
  await expect(page.getByText(POSITION)).toBeVisible();

  // 行のどこを押しても詳細へ移る。企業名のセルの位置をマウスで押す
  // （セルの上にはリンクの透明な当たり判定が重なっているので、locator.click() は「別の要素がかぶっている」と止まる）
  const box = await page.getByRole("cell", { name: COMPANY }).boundingBox();
  if (!box) throw new Error("企業名のセルが見つからない");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page).toHaveURL(/\/applications\/[^/]+$/);
  await expect(page.getByRole("heading", { name: new RegExp(COMPANY) })).toBeVisible();

  // 別のブラウザ（＝別の cookie）で新しいゲストになると、追加した応募は見えない
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await startAsGuest(otherPage);
  await otherPage.goto("/applications");
  await expect(otherPage.getByText("株式会社ミナトソフト").first()).toBeVisible();
  await expect(otherPage.getByText(POSITION)).toHaveCount(0);
  await other.close();
});
