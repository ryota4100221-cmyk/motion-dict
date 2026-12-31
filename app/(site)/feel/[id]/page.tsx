import type { Metadata } from "next";
import About from "@/components/dict/About";
import Hub from "@/components/dict/Hub";
import { FEELS, feelOf } from "@/lib/feel";
import { FEEL_TEXT, FEEL_WORDS } from "@/lib/hubs";
import { hubLd, hubMeta } from "@/lib/hubMeta";
import { ldHtml } from "@/lib/ld";
import { placeHref, PLACES } from "@/lib/site";
import { latest, rows } from "@/lib/siteData";

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => FEELS.filter((f) => rows().some((r) => r.feel[0] === f.id)).map((f) => ({ id: f.id }));
const get = (id: string) => {
  const f = feelOf(id), list = rows().filter((r) => r.feel[0] === id);
  return { f, list, title: `「${f.ja}」アニメーション一覧`, words: FEEL_WORDS[id], path: `/feel/${id}/` };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { f, list, title, words, path } = get((await params).id);
  return hubMeta(`${title}｜${words}をAIに伝える指示文`, `${words}など、${f.ja}動き${list.length}種類の見本。${FEEL_TEXT[f.id]}`, path);
}
export default async function FeelPage({ params }: Props) {
  const { f, list, title, words, path } = get((await params).id);
  const lead = `${f.line}${words}と言いたくなる動きを集めました。`;
  const groups = Object.entries(PLACES).map(([id, name]) => ({ id, name, href: placeHref(id), rows: list.filter((r) => r.cat === id) })).filter((g) => g.rows.length);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldHtml(hubLd(title, lead, path, groups.flatMap((g) => g.rows)))} />
      <Hub h1={title} crumb={f.ja} lead={lead} tips={[["", FEEL_TEXT[f.id]]]} groups={groups} count={list.length} />
      <About updated={latest(list)} />
    </>
  );
}
