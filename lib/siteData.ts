// 辞典サイトの画面が読むデータ（ビルド時だけ）。元は content/ と、毎朝の書き出し public/entries-v2.json・public/entry/<slug>.json
import { readFileSync } from "node:fs";
import path from "node:path";
import { entries } from "@/content";
import type { DemoParam, TitleAct } from "./types";
import { feels, wordOf } from "./feel";
import { local } from "./site";

const read = (p: string) => JSON.parse(readFileSync(path.join(process.cwd(), "public", p), "utf8"));

type Raw = { slug: string; category: string; nameJa: string; nameEn: string; lede: string; poster: string; video: string; posterAt: number; aliases?: string[]; dim?: number; zoom?: number; ink?: number };
/** 一覧の1件（ブラウザへ渡すので軽く。動画とポスターの場所は slug から決まる） */
export type Row = { slug: string; cat: string; ja: string; en: string; lede: string; at: number; alias: string[]; dim: number; feel: string[]; word: string; zoom: number; ink: number };
export type Mini = Pick<Row, "slug" | "ja" | "at" | "dim" | "word" | "zoom">;
/** 項目ページの全部。単独のページと、一覧の上に開く見開きの両方が使う */
export type Full = Row & {
  params: DemoParam[]; prompt: string; titleAct?: TitleAct;
  ng: { say: string; why: string }; ok: { say: string; why: string };
  vocab: { term: string; desc: string }[]; related: Mini[]; prev: Mini; next: Mini;
};

let cache: Row[] | null = null;
export const rows = (): Row[] =>
  (cache ??= local(read("entries-v2.json") as Raw[]).map((e) => ({
    slug: e.slug, cat: e.category, ja: e.nameJa, en: e.nameEn, lede: e.lede, at: e.posterAt || 0, alias: e.aliases ?? [], dim: e.dim ?? 0, feel: feels(e.aliases), word: wordOf(e.aliases), zoom: e.zoom ?? 1, ink: e.ink ?? 0,
  })));
const mini = (r: Row): Mini => ({ slug: r.slug, ja: r.ja, at: r.at, dim: r.dim, word: r.word, zoom: r.zoom });

export function full(slug: string): Full {
  const all = rows();
  const i = all.findIndex((r) => r.slug === slug);
  const r = all[i];
  const e = entries[slug];
  const by = (s: string) => all.find((x) => x.slug === s);
  // 近い動き＝書いてあるもの＋足りなければ同じ仲間・同じ場所のもの
  const near = (e.related ?? []).map(by).filter((x): x is Row => !!x);
  for (const x of [...all.slice(i + 1), ...all.slice(0, i)]) {
    if (near.length >= 4) break;
    if (x.slug !== slug && !near.includes(x) && x.feel[0] === r.feel[0] && x.cat === r.cat) near.push(x);
  }
  for (const x of [...all.slice(i + 1), ...all.slice(0, i)]) {
    if (near.length >= 4) break;
    if (x.slug !== slug && !near.includes(x) && x.feel[0] === r.feel[0]) near.push(x);
  }
  const d = read(`entry/${slug}.json`) as { titleAct?: TitleAct };
  return {
    ...r, params: e.params, prompt: e.promptTemplate.trim(), titleAct: d.titleAct, ng: e.ngExample, ok: e.okExample, vocab: e.vocab,
    related: near.slice(0, 4).map(mini), prev: mini(all[(i - 1 + all.length) % all.length]), next: mini(all[(i + 1) % all.length]),
  };
}

/** ビルドした日（日本時間）。毎朝の更新でビルドし直すので、そのまま「版」の日付になる */
export const builtOn = () => {
  const [y, m, d] = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tokyo" }).split("-");
  return { iso: `${y}-${m}-${d}`, dot: `${y}年${+m}月${+d}日` };
};
