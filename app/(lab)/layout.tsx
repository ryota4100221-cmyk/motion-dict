import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import "../globals.css";

const mono = IBM_Plex_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--font-code",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL("https://motion-dict.framer.website"),
  // 正面(canonical)は Framer 本番(motion-dict.framer.website)に一本化。
  // この GH Pages(Next)サイトは動画・デモ配信の倉庫として残すが、
  // 検索重複を避けるため noindex にする(2026-07-23)。
  robots: { index: false, follow: false },
  title: {
    default: "動きの伝え方辞典 — monaka design.",
    template: "%s — 動きの伝え方辞典",
  },
  description:
    "実装したい動きをAIに正確に伝えるための対訳辞典。触れるライブデモとパラメータ連動プロンプトをセットで提供。",
  openGraph: {
    siteName: "動きの伝え方辞典",
    locale: "ja_JP",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export const viewport: Viewport = {
  themeColor: "#efefef",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Noto+Sans+JP:wght@400;500;600&display=swap" />
      </head>
      <body className={mono.variable}>
        {children}
      </body>
    </html>
  );
}
