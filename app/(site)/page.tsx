import type { Metadata } from "next";
import About from "@/components/dict/About";
import Dictionary from "@/components/dict/Dictionary";
import Top from "@/components/dict/Top";
import { OG } from "@/lib/hubMeta";
import { AUTHOR, ldHtml, ORG, SET_ID, SITE_LD } from "@/lib/ld";
import { bare, SITE_NAME, SITE_URL } from "@/lib/site";
import { full, latest, rows } from "@/lib/siteData";

const title = `${SITE_NAME}｜UIアニメーション${rows().length}種の見本とAIへの指示文`;
const description = `「ふわっと」「ぬるっと」を、AIに正確に伝わる指示に。UIアニメーション${rows().length}種を、触れる見本と、数値まで入った指示文で引ける辞典です。名前が分からなくても、擬音や手の動きから探せます。`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: { title, description, url: `${SITE_URL}/`, siteName: SITE_NAME, locale: "ja_JP", type: "website", images: OG },
};

export default function Home() {
  const list = rows();
  const samples = ["clip-reveal", "scroll-fade-in", "tilt"].map((s) => { const d = full(s); return { slug: s, ja: bare(d.ja), word: d.word, ng: d.ng.say, ok: d.ok.say, at: d.at }; });
  const ld = [
    { ...SITE_LD, description },
    { "@type": "DefinedTermSet", "@id": SET_ID, name: SITE_NAME, description, url: `${SITE_URL}/`, inLanguage: "ja", dateModified: latest(list), author: AUTHOR, publisher: { "@id": ORG["@id"] } },
    ORG,
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldHtml(ld)} />
      <Top />
      <main><Dictionary rows={list} samples={samples} /></main>
      <About />
    </>
  );
}
