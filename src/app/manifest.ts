import type { MetadataRoute } from "next";

/**
 * Web アプリのマニフェスト（/manifest.webmanifest）。
 * ホーム画面に追加したとき、アプリ名・アイコン・全画面（standalone）で開くことをブラウザに伝える。
 * オフラインで使う機能は持たないので、Service Worker は置いていない
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "JobTrail",
    short_name: "JobTrail",
    description: "転職活動の応募から内定までを管理する",
    lang: "ja",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // 端末ごとの形（丸・角丸など）に切り抜かれる用。図形は中央の安全領域に収めてある
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
