import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EntryLab from "@/components/site/EntryLab";
import EntryNav from "@/components/site/EntryNav";
import EntryTitle from "@/components/site/EntryTitle";
import SiteFooterCTA from "@/components/site/SiteFooterCTA";
import { entries } from "@/content";
import { BASE, SITE_NAME, SITE_URL } from "@/lib/site";
import { builtOn, detail, rows } from "@/lib/siteData";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => rows().map((e) => ({ slug: e.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const e = entries[slug];
  if (!e) return {};
  const title = `${e.nameJa} — ${SITE_NAME}`;
  const url = `${SITE_URL}/entries/${slug}/`;
  return {
    title,
    description: e.lede,
    alternates: { canonical: url },
    openGraph: { title, description: e.lede, url, siteName: SITE_NAME, locale: "ja_JP", type: "article", images: [`${SITE_URL}/v2/posters/${slug}.jpg`] },
  };
}

const quote = (t: string) => {
  const x = t.trim();
  return /^[「『]/.test(x) && /[」』]$/.test(x) ? x : `「${x}」`;
};

export default async function EntryPage({ params }: Props) {
  const { slug } = await params;
  const e = entries[slug];
  if (!e) notFound();
  const d = detail(slug);
  const json = JSON.stringify(e.params);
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
    <div className="e-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <header className="s-top">
        <a href={`${BASE}/`}>← Motion dictionary</a>
        <a href="https://monakadesign.com" target="_blank" rel="noopener">monaka design.</a>
      </header>
      <main className="e-main">
        <div className="e-head">
          <p className="e-cat">{e.category}</p>
          <div className="e-ttl">
            <EntryTitle key={slug} slug={slug} nameJa={e.nameJa} nameEn={e.nameEn} category={e.category} paramsJson={json} titleAct={d.titleAct} />
          </div>
          <p className="e-lede">{e.lede}</p>
        </div>
        <EntryLab key={slug} slug={slug} template={e.promptTemplate.trim()} paramsJson={json} posterImage={{ src: d.poster, alt: `${e.nameJa}のデモ` }} recInfo={{ video: d.video, poster: d.poster, posterAt: d.posterAt }} />
        <section className="e-voc">
          <h2 className="e-h2">{"03  Vocab  "}<span>この動きを構成する語彙</span></h2>
          <ul className="e-txt">
            {e.vocab.map((v) => <li key={v.term}><strong>{v.term}</strong> — {v.desc}</li>)}
          </ul>
        </section>
        <section className="e-ng">
          <h2 className="e-h2">{"04  NG → OK  "}<span>伝え方の差分</span></h2>
          <div className="e-pair">
            {([["NG", e.ngExample], ["OK", e.okExample]] as const).map(([k, x]) => (
              <div key={k} className={k === "OK" ? "e-card ok" : "e-card"}>
                <p className="e-tag">{k}</p>
                <div className="e-txt">
                  <p><strong>言い方:</strong> {quote(x.say)}</p>
                  <p><strong>なぜ{k}:</strong> {x.why}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <EntryNav key={"n" + slug} initial={{ related: d.related, prev: d.prev, next: d.next }} />
      </main>
      <SiteFooterCTA count={rows().length} updated={builtOn().dot} />
    </div>
  );
}
