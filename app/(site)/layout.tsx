import type { Metadata, Viewport } from "next";
import { BASE, SITE_NAME, SITE_URL } from "@/lib/site";
import "./site.css";

// SITE_LIVE=1（本番ビルド）のときだけ検索に出す
const live = process.env.SITE_LIVE === "1";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  robots: live ? { index: true, follow: true, "max-image-preview": "large" } : { index: false, follow: false },
  icons: { icon: `${BASE}/icon-site.png`, apple: `${BASE}/icon-site.png` },
  openGraph: { siteName: SITE_NAME, locale: "ja_JP", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#F4F4F1" };

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* 部品が書体名 "Noto Sans JP" / "Geist Mono" を直接指定しているため、next/font ではなく素の指定で読む。和文は使う字の分だけ届く */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;700&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
