import type { Metadata } from "next";
import { BASE } from "@/lib/site";
import "./(site)/site.css";

export const metadata: Metadata = { title: "ページが見つかりません — 動きの伝え方辞典", robots: { index: false } };
export default function NotFound() {
  return (
    <html lang="ja">
      <body>
        <header className="s-top"><a href={`${BASE}/`}>← Motion dictionary</a><a href="https://monakadesign.com">monaka design.</a></header>
        <main className="s-404">
          <h1>この項目は見つかりませんでした</h1>
          <p>URLが変わったか、まだ辞典に無い動きです。<br /><a href={`${BASE}/`}>一覧から探す</a></p>
        </main>
      </body>
    </html>
  );
}
