import type { Metadata } from "next";
import About from "@/components/dict/About";
import Dictionary from "@/components/dict/Dictionary";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { builtOn, rows } from "@/lib/siteData";

const title = "動きの伝え方辞典｜UIモーションをAIに正確に伝える対訳辞典";
const description =
  "「ふわっと」「ぬるっと」を、AIに正確に伝わる指示に。UIモーションを日本語⇄プロンプトで対訳。触れるライブデモとパラメータ連動プロンプトで、実装したい動きを迷わず指定できる。";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: { title, description, url: `${SITE_URL}/`, siteName: SITE_NAME, locale: "ja_JP", type: "website", images: [`${SITE_URL}/og-site.png`] },
};

export default function Home() {
  const list = rows();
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
      <a className="brand" href="https://monakadesign.com" target="_blank" rel="noopener">monaka design.</a>
      <main><Dictionary rows={list} /></main>
      <About count={list.length} updated={dot} />
    </>
  );
}
