import { expect, test } from "@playwright/test";
import { startAsGuest } from "./helpers";

test("タスクを完了にすると、未完了の一覧から完了したものの一覧へ移る", async ({ page }) => {
  await startAsGuest(page);
  await page.goto("/tasks");

  await page.getByRole("checkbox", { name: "「企業研究」を完了にする" }).check();
  await expect(page.getByRole("checkbox", { name: "「企業研究」を未完了に戻す" })).toBeVisible();

  // 保存されたかを、ページを開き直して確かめる
  await page.waitForLoadState("networkidle");
  await page.goto("/tasks");
  await expect(page.getByText("企業研究")).toHaveCount(0);
  await page.goto("/tasks?view=done");
  await expect(page.getByRole("checkbox", { name: "「企業研究」を未完了に戻す" })).toBeChecked();
});
