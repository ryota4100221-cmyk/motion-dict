// 辞典サイトの画面が読むデータ（ビルド時だけ）。元は content/ と、毎朝の書き出し public/entries-v2.json・public/entry/<slug>.json
import { readFileSync } from "node:fs";
import path from "node:path";
import { local } from "./site";

const read = (p: string) => JSON.parse(readFileSync(path.join(process.cwd(), "public", p), "utf8"));

export type Row = { slug: string; category: string; nameJa: string; nameEn: string; lede: string; poster: string; video: string; posterAt: number };
type Mini = Pick<Row, "slug" | "nameJa" | "nameEn" | "category" | "poster">;
export type Detail = { slug: string; category: string; related: Mini[]; prev: Mini; next: Mini; video: string; poster: string; posterAt: number; titleAct: { act: string; map?: Record<string, string | number> } };

let cache: Row[] | null = null;
export const rows = (): Row[] => (cache ??= local(read("entries-v2.json") as Row[]));

/** 詳細のデータ。「近い動き」が3件に満たないときは、同じ章の後ろの項目で補う */
export function detail(slug: string): Detail {
  const d = local(read(`entry/${slug}.json`) as Detail);
  const rel = [...(d.related || [])];
  const same = rows().filter((e) => e.category === d.category);
  const i = same.findIndex((e) => e.slug === slug);
  const skip = new Set([slug, d.prev?.slug, d.next?.slug, ...rel.map((r) => r.slug)]);
  for (const e of [...same.slice(i + 1), ...same.slice(0, i)]) {
    if (rel.length >= 3) break;
    if (!skip.has(e.slug)) rel.push({ slug: e.slug, nameJa: e.nameJa, nameEn: e.nameEn, category: e.category, poster: e.poster });
  }
  return { ...d, related: rel };
}

/** ビルドした日（日本時間）。毎朝の更新でビルドし直すので、そのまま「版」の日付になる */
export const builtOn = () => {
  const [y, m, d] = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tokyo" }).split("-");
  return { iso: `${y}-${m}-${d}`, dot: `${y}年${+m}月${+d}日` };
};
