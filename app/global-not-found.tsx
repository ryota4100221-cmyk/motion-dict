import type { Metadata, Viewport } from "next";
import Fonts from "@/components/dict/Fonts";
import { BASE } from "@/lib/site";
import "./(site)/site.css";

export const metadata: Metadata = { title: "ページが見つかりません — 動きの伝え方辞典", robots: { index: false }, icons: { icon: `${BASE}/icon.png`, apple: `${BASE}/apple-icon.png` } };
export const viewport: Viewport = { themeColor: "#f5f5f5" };
export default function NotFound() {
  return (
    <html lang="ja">
      <head>
        <Fonts />
      </head>
      <body>
        <main className="nf">
          <p aria-hidden="true">すかっ</p>
          <h1>その動きは、見つかりませんでした</h1>
          <a className="btn" href={`${BASE}/`}>すべての動きを見る</a>
        </main>
      </body>
    </html>
  );
}
