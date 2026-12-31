import type { Metadata } from "next";
import { BASE } from "@/lib/site";
import "./(site)/site.css";

export const metadata: Metadata = { title: "ページが見つかりません — 動きの伝え方辞典", robots: { index: false } };
export default function NotFound() {
  return (
    <html lang="ja">
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Noto+Sans+JP:wght@400;500;600&display=swap" />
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
