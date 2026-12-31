import type { Metadata, Viewport } from "next";
import { BASE, SITE_NAME, SITE_URL } from "@/lib/site";
import Fonts from "@/components/dict/Fonts";
import "./site.css";

// SITE_LIVE=1（本番ビルド）のときだけ検索に出す
const live = process.env.SITE_LIVE === "1";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  robots: live ? { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } : { index: false, follow: false },
  icons: { icon: `${BASE}/icon.png`, apple: `${BASE}/apple-icon.png` },
  openGraph: { siteName: SITE_NAME, locale: "ja_JP", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#f5f5f5" };

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <head>
        <Fonts />
      </head>
      <body>{children}</body>
    </html>
  );
}
