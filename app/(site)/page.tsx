import type { Metadata } from "next";
import About from "@/components/dict/About";
import Dictionary from "@/components/dict/Dictionary";
import Top from "@/components/dict/Top";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { builtOn, full, rows } from "@/lib/siteData";

const title = "動きの伝え方辞典｜UIモーションをAIに正確に伝える対訳辞典";
const description =
  "「ふわっと」「ぬるっと」を、AIに正確に伝わる指示に。UIモーションを日本語⇄プロンプトで対訳。触れるライブデモとパラメータ連動プロンプトで、実装したい動きを迷わず指定できる。";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: { title, description, url: `${SITE_URL}/`, siteName: SITE_NAME, locale: "ja_JP", type: "website", images: [{ url: `${SITE_URL}/og.png`, width: 2400, height: 1260, alt: "あの動きを、AIに伝わる言葉に。動きの伝え方辞典" }] },
};

export default function Home() {
  const list = rows();
  const samples = ["clip-reveal", "scroll-fade-in", "tilt"].map((s) => { const d = full(s); return { slug: s, ja: d.ja.replace(/[（(].*$/, ""), word: d.word, ng: d.ng.say, ok: d.ok.say, at: d.at }; });
  const { iso, dot } = builtOn();
  const ld = {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    name: SITE_NAME,
    description,
    url: `${SITE_URL}/`,
    inLanguage: "ja",
    dateModified: iso,
    publisher: { "@type": "Organization", name: "monaka design.", url: "https://monakadesign.com" },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Top />
      <main><Dictionary rows={list} samples={samples} /></main>
      <About count={list.length} updated={dot} />
    </>
  );
}
