// アプリのアイコン（PNG）を SVG から書き出す。デザインを変えたときだけ実行する：node scripts/generate-icons.mjs
// 文字を使わず図形だけで描くので、実行する環境のフォントに左右されない
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const BG = "#171717"; // テーマの primary（oklch(0.205 0 0)）
const FG = "#fafafa";

// 512 四方の座標で描く「応募から内定までの道のり」：上向きの折れ線と、到達点の丸。
// 図形は中央の半径 40%（maskable アイコンの安全領域）に収める
const glyph = `
  <polyline points="136,352 216,268 288,316 376,176" fill="none" stroke="${FG}" stroke-width="36"
    stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="136" cy="352" r="26" fill="${FG}"/>
  <circle cx="216" cy="268" r="26" fill="${FG}"/>
  <circle cx="288" cy="316" r="26" fill="${FG}"/>
  <circle cx="376" cy="176" r="44" fill="${BG}" stroke="${FG}" stroke-width="28"/>`;

/** rounded：角丸（ブラウザのタブ・Android の通常のアイコン）／ false：四角いまま（iOS と maskable は OS が角を切る） */
const svg = (rounded) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">` +
  `<rect width="512" height="512" ${rounded ? 'rx="112"' : ""} fill="${BG}"/>${glyph}</svg>`;

const outputs = [
  { file: "public/icon-192.png", size: 192, rounded: true },
  { file: "public/icon-512.png", size: 512, rounded: true },
  { file: "public/icon-maskable-512.png", size: 512, rounded: false },
  { file: "src/app/apple-icon.png", size: 180, rounded: false },
];

writeFileSync("src/app/icon.svg", svg(true) + "\n");

const browser = await chromium.launch();
const page = await browser.newPage();
for (const { file, size, rounded } of outputs) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg(rounded)}`,
  );
  await page.locator("svg").screenshot({ path: file, omitBackground: true });
  console.log("wrote", file);
}
await browser.close();
