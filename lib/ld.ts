// 検索エンジンに渡す「このページは何か」（構造化データ）。画面に出ていないことは書かない。
import { SITE_NAME, SITE_URL } from "./site";
export const ORG = { "@type": "Organization", "@id": "https://monakadesign.com/#org", name: "monaka design.", url: "https://monakadesign.com" };
export const AUTHOR = { "@type": "Person", "@id": `${SITE_URL}/#author`, name: "志藤 諒太", url: "https://monakadesign.com", sameAs: ["https://x.com/r_monaka_design"], worksFor: { "@id": ORG["@id"] } };
export const SITE_LD = { "@type": "WebSite", "@id": `${SITE_URL}/#site`, name: SITE_NAME, url: `${SITE_URL}/`, inLanguage: "ja", publisher: { "@id": ORG["@id"] } };
export const SET_ID = `${SITE_URL}/#terms`;
export const crumbs = (list: [string, string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: list.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE_URL}${path}` })),
});
/** 「<」を逃がして、文中の記号で script が閉じないようにする */
export const ldHtml = (graph: object[]) => ({ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c") });
