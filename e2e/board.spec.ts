import { expect, test } from "@playwright/test";
import { startAsGuest } from "./helpers";

// デモデータで「検討中」にある応募
const CARD = "株式会社しずくヘルスケア フロントエンドエンジニア";

test("カンバンでカードをキーボードで隣の列へ動かすと、再読み込みしても状態が残る", async ({ page }) => {
  await startAsGuest(page);
  await page.goto("/applications/board");

  const column = (label: string) => page.getByRole("region", { name: new RegExp(`^${label}（`) });
  await expect(column("検討中").getByRole("group", { name: CARD })).toBeVisible();
  // カードのリンク（目立つ太字の行）は企業名
  await expect(
    column("検討中").getByRole("group", { name: CARD }).getByRole("link", { name: "株式会社しずくヘルスケア" }),
  ).toBeVisible();

  // dnd-kit のキーボード操作：スペースで持ち上げ、→ で隣の列へ、スペースで置く。
  // 持ち上げた直後の矢印キーは取りこぼされることがあるので、固定の時間待つのではなく、
  // 画面読み上げ用のお知らせ（ライブリージョン）でそれぞれの段階に進んだことを確かめてから次のキーを押す。
  // お知らせ欄には最新の1件だけが残る（「持ち上げました」はすぐ「…の列の上にあります」に置き換わる）
  const announced = (text: string) => expect(page.getByRole("status").getByText(text)).toBeAttached();
  const card = page.getByRole("group", { name: CARD });
  await card.focus();
  await page.keyboard.press("Space");
  await announced("株式会社しずくヘルスケア「フロントエンドエンジニア」は「検討中」の列の上にあります。");
  // 持ち上げた後、dnd-kit は各列の位置を測る（測り終える前の矢印キーは、移動先がわからず無視される）。
  // 測るのは描画の後なので、描画を2回待ってから押す
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.keyboard.press("ArrowRight");
  await announced("株式会社しずくヘルスケア「フロントエンドエンジニア」は「応募済み」の列の上にあります。");
  await page.keyboard.press("Space");

  await expect(column("応募済み").getByRole("group", { name: CARD })).toBeVisible();

  // 画面の楽観的な表示だけでなく、DB に保存されたかを再読み込みで確かめる
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(column("応募済み").getByRole("group", { name: CARD })).toBeVisible();
  await expect(column("検討中").getByRole("group", { name: CARD })).toHaveCount(0);
});
