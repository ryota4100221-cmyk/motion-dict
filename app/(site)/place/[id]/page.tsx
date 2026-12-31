import type { Metadata } from "next";
import About from "@/components/dict/About";
import Hub from "@/components/dict/Hub";
import { FEELS } from "@/lib/feel";
import { PLACE_TEXT } from "@/lib/hubs";
import { hubLd, hubMeta } from "@/lib/hubMeta";
import { ldHtml } from "@/lib/ld";
import { feelHref } from "@/lib/site";
import { latest, rows } from "@/lib/siteData";

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => [...new Set(rows().map((r) => r.cat))].map((id) => ({ id }));
const get = (id: string) => { const t = PLACE_TEXT[id], list = rows().filter((r) => r.cat === id); return { t, list, title: `${t.name}一覧`, path: `/place/${id}/` }; };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { t, list, title, path } = get((await params).id);
  return hubMeta(`${title}｜動く見本${list.length}種とAIへの指示文`, `${t.lead}${list.length}種類を動く見本で見くらべて、AIにそのまま渡せる指示文をコピーできます。`, path);
}
export default async function PlacePage({ params }: Props) {
  const { t, list, title, path } = get((await params).id);
  const groups = FEELS.map((f) => ({ id: f.id, name: f.ja, href: feelHref(f.id), rows: list.filter((r) => r.feel[0] === f.id) })).filter((g) => g.rows.length);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldHtml(hubLd(title, t.lead, path, groups.flatMap((g) => g.rows)))} />
      <Hub h1={title} crumb={t.name} lead={t.lead} tips={t.tips} groups={groups} count={list.length} />
      <About updated={latest(list)} />
    </>
  );
}
