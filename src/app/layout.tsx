import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "JobTrail",
  description: "転職活動の応募から内定までを管理する",
  // iPhone で「ホーム画面に追加」したとき、アドレスバーのない全画面で開き、ホーム画面の名前を JobTrail にする。
  // アイコンは app/apple-icon.png（Next.js が <link rel="apple-touch-icon"> を出す）
  appleWebApp: { title: "JobTrail", statusBarStyle: "default" },
};

// ブラウザのツールバーやステータスバーの色。画面の背景色（--background）に合わせる。
// 画面は .dark クラスを付けない限りライト表示なので、OS のダークモードでも白にする
export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ja"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
