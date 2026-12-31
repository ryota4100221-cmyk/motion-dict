import type { Metadata } from "next";
import { crumbs, ORG, SITE_LD } from "./ld";
import { bare, SITE_NAME, SITE_URL } from "./site";
import { latest, type Row } from "./siteData";

export const OG = [{ url: `${SITE_URL}/og.png`, width: 2400, height: 1260, alt: "あの動きを、AIに伝わる言葉に。動きの伝え方辞典" }];
export const hubMeta = (t: string, description: string, path: string, type: "website" | "article" = "website"): Metadata => {
  const title = `${t}｜${SITE_NAME}`, url = `${SITE_URL}${path}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, siteName: SITE_NAME, locale: "ja_JP", type, images: OG } };
};
export const hubLd = (name: string, description: string, path: string, list: Row[]) => [
  { "@type": "CollectionPage", "@id": `${SITE_URL}${path}`, url: `${SITE_URL}${path}`, name, description, inLanguage: "ja", isPartOf: { "@id": SITE_LD["@id"] }, dateModified: latest(list),
    mainEntity: { "@type": "ItemList", numberOfItems: list.length, itemListElement: list.map((r, i) => ({ "@type": "ListItem", position: i + 1, name: bare(r.ja), url: `${SITE_URL}/entries/${r.slug}/` })) } },
  crumbs([[SITE_NAME, "/"], [name, path]]), SITE_LD, ORG,
];
