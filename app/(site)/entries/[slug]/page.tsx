import { existsSync } from "node:fs";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import About from "@/components/dict/About";
import Entry from "@/components/dict/Entry";
import { entries } from "@/content";
import { AUTHOR, crumbs, ldHtml, ORG, SET_ID, SITE_LD } from "@/lib/ld";
import { PLACE_TEXT } from "@/lib/hubs";
import { bare, entryTitle, SITE_NAME, SITE_URL } from "@/lib/site";
import { dateOf, full, rows } from "@/lib/siteData";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => rows().map((e) => ({ slug: e.slug }));

/** 検索結果に出る説明。短いものには、このページで何ができるかを足す */
const describe = (lede: string) => { const t = lede.replace(/\*\*|`/g, "").trim(); return t.length > 95 ? t : `${t}触って確かめられる見本と、AIにそのまま渡せる指示文つき。`; };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const e = entries[slug];
  if (!e) return {};
  const title = entryTitle(e.nameJa, e.nameEn), description = describe(e.lede);
  const url = `${SITE_URL}/entries/${slug}/`;
  // OGP は scripts/og.cjs が作る。まだ無い項目は見本の絵で代える
  const og = existsSync(`public/v2/og/${slug}.jpg`) ? { url: `${SITE_URL}/v2/og/${slug}.jpg`, width: 1200, height: 630 } : { url: `${SITE_URL}/v2/posters/${slug}.jpg`, width: 1440, height: 810 };
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: SITE_NAME, locale: "ja_JP", type: "article", images: [{ ...og, alt: `${e.nameJa}の見本` }] },
  };
}

export default async function EntryPage({ params }: Props) {
  const { slug } = await params;
  const e = entries[slug];
  if (!e) notFound();
  const url = `${SITE_URL}/entries/${slug}/`;
  const { pub, mod } = dateOf(slug), name = bare(e.nameJa), text = e.lede.replace(/\*\*|`/g, "");
  const poster = `${SITE_URL}/v2/posters/${slug}.jpg`;
  const ld = [
    {
      "@type": "WebPage", "@id": url, url, name: entryTitle(e.nameJa, e.nameEn), description: text, inLanguage: "ja", datePublished: pub, dateModified: mod,
      author: AUTHOR, publisher: { "@id": ORG["@id"] }, isPartOf: { "@id": SITE_LD["@id"] }, mainEntity: { "@id": `${url}#term` },
      primaryImageOfPage: { "@type": "ImageObject", url: poster, width: 1440, height: 810 },
      ...(pub ? { video: { "@type": "VideoObject", name: `${name}の見本`, description: text, thumbnailUrl: [poster], uploadDate: `${pub}T00:00:00+09:00`, contentUrl: `${SITE_URL}/v2/videos/${slug}.mp4` } } : {}),
    },
    { "@type": "DefinedTerm", "@id": `${url}#term`, name, alternateName: [...e.nameEn.split(" / "), ...(e.aliases ?? [])], description: text, url, inDefinedTermSet: { "@type": "DefinedTermSet", "@id": SET_ID, name: SITE_NAME, url: `${SITE_URL}/` } },
    crumbs([[SITE_NAME, "/"], [`${PLACE_TEXT[e.category].name}一覧`, `/place/${e.category}/`], [name, `/entries/${slug}/`]]), SITE_LD, ORG,
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldHtml(ld)} />
      <main><Entry d={full(slug)} /></main>
      <About updated={mod} />
    </>
  );
}
