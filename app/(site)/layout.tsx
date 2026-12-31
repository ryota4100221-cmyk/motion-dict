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

export const viewport: Viewport = { themeColor: "#f5f5f5" };

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* 書体は Inter＋Noto Sans JP（400・500・600）。和文は使う字の分だけ届く */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Noto+Sans+JP:wght@400;500;600&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
