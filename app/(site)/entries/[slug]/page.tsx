import { existsSync } from "node:fs";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import About from "@/components/dict/About";
import Entry from "@/components/dict/Entry";
import { entries } from "@/content";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { builtOn, full, rows } from "@/lib/siteData";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => rows().map((e) => ({ slug: e.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const e = entries[slug];
  if (!e) return {};
  const title = `${e.nameJa} — ${SITE_NAME}`;
  const url = `${SITE_URL}/entries/${slug}/`;
  // OGP は scripts/og.cjs が作る。まだ無い項目は見本の絵で代える
  const og = existsSync(`public/v2/og/${slug}.jpg`) ? { url: `${SITE_URL}/v2/og/${slug}.jpg`, width: 1200, height: 630 } : { url: `${SITE_URL}/v2/posters/${slug}.jpg`, width: 1440, height: 810 };
  return {
    title,
    description: e.lede,
    alternates: { canonical: url },
    openGraph: { title, description: e.lede, url, siteName: SITE_NAME, locale: "ja_JP", type: "article", images: [{ ...og, alt: `${e.nameJa}の見本` }] },
  };
}

export default async function EntryPage({ params }: Props) {
  const { slug } = await params;
  const e = entries[slug];
  if (!e) notFound();
  const url = `${SITE_URL}/entries/${slug}/`;
  const ld = [
    {
      "@context": "https://schema.org", "@type": "DefinedTerm", name: e.nameJa, alternateName: [e.nameEn, ...(e.aliases ?? [])],
      description: e.lede, url, inLanguage: "ja", inDefinedTermSet: `${SITE_URL}/`,
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: e.nameJa, item: url },
      ],
    },
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <main><Entry d={full(slug)} /></main>
      <About count={rows().length} updated={builtOn().dot} />
    </>
  );
}
