// 言葉で引く。単語（ふわっと・アコーディオン）はそのまま、話し言葉（バネっぽく揺れて止まる）は2文字ずつの重なりで近いものを出す。
import { FEELS } from "./feel";
import type { Row } from "./siteData";

const SMALL: Record<string, string> = { ぁ: "あ", ぃ: "い", ぅ: "う", ぇ: "え", ぉ: "お", っ: "つ", ゃ: "や", ゅ: "ゆ", ょ: "よ" };
/** ひらがな・カタカナ、全角・半角、長音・小書き、漢数字のゆれを畳む */
export const fold = (s: string) =>
  s.normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[ぁぃぅぇぉっゃゅょ]/g, (c) => SMALL[c])
    .replace(/一(?=文字|つ|個|枚|回|本)/g, "1").replace(/[ー\s・\-_/、。,.「」（）()]/g, "");

// 辞典の側に無い言い方 → ある言い方
const SAME: [RegExp, string][] = [
  [/バネ|ばね|弾力|spring/i, "スプリング ぷるん"], [/メニュー/, "ドロワー ハンバーガー"], [/横から|よこから|脇から/, "ドロワー スライド 横から出る"], [/下から/, "ボトムシート 下から出てくる"],
  [/タイプ|打ち込/, "タイプライター カタカタ"], [/1文字|一文字|１文字/, "タイプライター 分割テキスト 1文字ずつ"], [/数字.*(増|上が|パラ|変)|増え/, "カウントアップ オドメーター"], [/もくもく|けむり|煙/, "霧 もやもや"],
  [/読み込み|読込|待ち時間|ローディング|くるくる/, "ローディング スピナー"], [/ページ.*(切|遷移)|画面.*切/, "遷移 ワイプ"], [/拡大|大きく/, "ズーム 拡大"], [/スクロール.*(出|現)/, "スクロールフェードイン"], [/マウス|カーソル/, "カーソル"], [/吸い/, "マグネティック"], [/タブ/, "タブ"], [/へこ|凹/, "プレスフィードバック"],
];
// 英語とカナのどちらで書いても、同じものが出るように（fold した後の形）
const PAIRS = ([["fade", "フェード"], ["scroll", "スクロール"], ["hover", "ホバー"], ["slide", "スライド"], ["zoom", "ズーム"], ["blur", "ブラー"], ["text", "テキスト"], ["button", "ボタン"], ["card", "カード"], ["loading", "ローディング"], ["parallax", "パララックス"], ["bounce", "バウンド"], ["modal", "モーダル"], ["menu", "メニュー"], ["tab", "タブ"], ["cursor", "カーソル"], ["image", "画像"], ["page", "ページ"], ["glitch", "グリッチ"], ["stagger", "スタッガー"], ["in", "イン"], ["out", "アウト"]] as const).map(([a, b]) => [a, fold(b)] as const);
/** 言いかえた形。「fade in」→「ふえどいん」、「フェードイン」→「fadein」。全部を言いかえられたときだけ */
const swap = (q: string): string => {
  for (const d of [0, 1] as const) {
    let rest = q, out = "";
    while (rest) { const p = [...PAIRS].sort((a, b) => b[d].length - a[d].length).find((x) => rest.startsWith(x[d])); if (!p) break; out += p[1 - d]; rest = rest.slice(p[d].length); }
    if (!rest && out) return out;
  }
  return "";
};
const grams = (s: string) => { const o = new Set<string>(); for (let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); return o; };

export type Index = { r: Row; ja: string; en: string; alias: string[]; lede: string; strong: Set<string>; weak: Set<string> }[];
export function buildIndex(rows: Row[]) {
  const list: Index = rows.map((r) => {
    const ja = fold(r.ja), en = fold(r.en), alias = r.alias.map(fold), lede = fold(r.lede);
    return { r, ja, en, alias, lede, strong: new Set([...grams(ja), ...alias.flatMap((a) => [...grams(a)])]), weak: grams(lede) };
  });
  const df = new Map<string, number>();
  for (const k of list) for (const g of new Set([...k.strong, ...k.weak])) df.set(g, (df.get(g) ?? 0) + 1);
  return { list, df };
}

function word(k: Index[number], q: string): number {
  if (k.ja === q) return 100;
  if (k.ja.startsWith(q) || k.en.startsWith(q)) return 90;
  if (k.ja.includes(q) || k.en.includes(q)) return 85;
  if (k.alias.includes(q)) return 80;
  if (k.alias.some((a) => a.startsWith(q))) return 70;
  if (k.alias.some((a) => a.includes(q))) return 60;
  return k.lede.includes(q) ? 30 : 0;
}

export function search({ list, df }: ReturnType<typeof buildIndex>, raw: string): Row[] {
  const q = fold(raw);
  if (!q) return list.map((k) => k.r);
  const score = new Map<Row, number>();
  const other = swap(q);
  for (const k of list) { const s = Math.max(word(k, q), other ? word(k, other) - 1 : 0); if (s > 0) score.set(k.r, 1000 + s); }
  const parts = raw.trim().split(/[\s、。]+/).map(fold).filter(Boolean);
  // ことばが長い・空白で区切られている・ぴったりが少ない → 近いものも足す
  if (q.length >= 4 && (parts.length > 1 || q.length >= 6 || score.size < 4)) {
    const gs = [...grams(q)];
    const more = SAME.filter(([re]) => re.test(raw)).map(([, w]) => w.split(" ").map(fold)).flat();
    const feel = FEELS.filter((f) => f.re.test(raw)).map((f) => f.id);
    const near: [Row, number][] = [];
    for (const k of list) {
      let s = 0, hit = 0;
      for (const g of gs) { const w = Math.log(list.length / (df.get(g) ?? list.length)); if (k.strong.has(g)) { s += w * 1.6; hit++; } else if (k.weak.has(g)) { s += w * 0.7; hit++; } }
      const seen = hit / gs.length, bare = s;
      for (const w of more) if (k.ja.includes(w) || k.alias.includes(w)) s += 10;
      for (const a of k.alias) if (a.length > 2 && q.includes(a)) s += 5;
      for (const p of parts) if (parts.length > 1 && p.length > 1 && word(k, p) >= 60) s += 7;
      if (s === bare && seen < 0.34) continue; // 2文字がたまたま重なっただけのものは出さない
      if (s && feel.includes(k.r.feel[0])) s += 2;
      if (s) near.push([k.r, s]);
    }
    const ascii = /^[\x20-\x7e]+$/.test(q);
    const top = Math.max(0, ...near.map((x) => x[1]));
    if (top > 5 && !(ascii && score.size)) for (const [r, s] of near.sort((a, b) => b[1] - a[1]).slice(0, 12)) if ((s >= top * 0.5 || (score.size < 4 && s >= top * 0.42)) && !score.has(r)) score.set(r, s);
  }
  return [...score].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
}
