import type { Metadata } from "next";
import { BASE, SITE_URL } from "@/lib/site";

// 2026-07 まで使っていた旧URL（/motion/）から一覧へ送る。GitHub Pages は301を返せないので即時の転送で代える
export const metadata: Metadata = { title: "動きの伝え方辞典", alternates: { canonical: `${SITE_URL}/` } };
export default function Moved() {
  return (
    <main className="s-404">
      <meta httpEquiv="refresh" content={`0; url=${BASE}/`} />
      <p><a href={`${BASE}/`}>動きの伝え方辞典へ移動します</a></p>
    </main>
  );
}
