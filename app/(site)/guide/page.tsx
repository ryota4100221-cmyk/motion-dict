import type { Metadata } from "next";
import About from "@/components/dict/About";
import Crumbs from "@/components/dict/Crumbs";
import Top from "@/components/dict/Top";
import { entries } from "@/content";
import { FEELS } from "@/lib/feel";
import { PLACE_TEXT } from "@/lib/hubs";
import { hubMeta } from "@/lib/hubMeta";
import { AUTHOR, crumbs, ldHtml, ORG, SITE_LD } from "@/lib/ld";
import { BASE, bare, entryHref, feelHref, placeHref, SITE_NAME, SITE_URL } from "@/lib/site";
import { dateOf, full, latest, rows } from "@/lib/siteData";

const H1 = "AIにアニメーションを伝える書き方";
const LEAD = "「ふわっと出して」と頼んだのに、思っていた動きにならない。足りないのは言葉のセンスではなく、決めていない項目です。きっかけ・動かすもの・変化・時間・緩急・終わりの6つを書けば、AIにも人にも伝わりやすくなります。";
export const metadata: Metadata = hubMeta(`${H1}｜「ふわっと」を指示文に直す6つの項目`, LEAD, "/guide/", "article");

const SIX: [string, string, string][] = [
  ["きっかけ", "いつ動き出すか。乗せたとき、押したとき、画面に入ったとき。", "画面の下から20%に入ったら、一度だけ"],
  ["動かすもの", "どの要素を動かすか。枠なのか、中の写真なのか。", "見出しと本文とボタンを、上から順に"],
  ["変化", "どこからどこへ。位置・大きさ・濃さを、数字で。", "24px下・透明から、元の位置・不透明へ"],
  ["時間", "何秒かけるか。いくつもあるなら、ずらす間隔も。", "1つ0.6秒。0.08秒ずつ遅らせる"],
  ["緩急", "速さの変わり方。出だしが速いのか、終わりがゆっくりか。", "はじめ速く、終わりはゆっくり（ease-out）"],
  ["終わり", "動いた後どうなるか。もどすか、くり返すか、そのままか。", "出たまま。上へ戻っても消さない"],
];
const EASE: [string, string][] = [
  ["ease-out", "はじめ速く、終わりゆっくり。画面に入ってくるもの、開くものに。迷ったらこれ。"],
  ["ease-in", "はじめゆっくり、終わり速く。画面から出ていくものに。"],
  ["ease-in-out", "両端がゆっくり。画面の中で場所を移るものに。"],
  ["linear", "ずっと同じ速さ。流れ続ける帯や、回り続ける輪に。"],
  ["spring", "行きすぎてから戻る。「ポンッ」「ぷるん」のように、手ごたえを出したいときに。"],
];
// 見本の時間の目安。1字あたり・1周あたりなど「全体の長さ」ではないものは数えない
const times = Object.keys(PLACE_TEXT).map((id) => {
  const v = Object.values(entries).filter((e) => e.category === id).flatMap((e) => e.params.filter((p) => p.key === "duration" && /\ss[)）]$/.test(p.label) && !/1周|1往復|往復|一巡|1文字|1字|一字|1回|長さ|遅れ|片道|周する/.test(p.label)).map((p) => p.default)).sort((a, b) => a - b);
  const at = (k: number) => v[Math.round((v.length - 1) * k)];
  return { id, n: v.length, mid: at(0.5), lo: at(0.25), hi: at(0.75) };
}).filter((t) => t.n >= 5);

export default function Guide() {
  const all = rows();
  const samples = ["clip-reveal", "scroll-fade-in", "accordion"].map(full);
  const q = (s: string) => s.trim().replace(/^[「『]([\s\S]*)[」』]$/, "$1").replace(/\*\*|`/g, "");
  const { pub, mod } = dateOf("_guide");
  const url = `${SITE_URL}/guide/`;
  const ld = [
    { "@type": "Article", "@id": `${url}#article`, headline: H1, description: LEAD, url, inLanguage: "ja", image: `${SITE_URL}/og.png`, datePublished: pub, dateModified: mod, author: AUTHOR, publisher: { "@id": ORG["@id"] }, isPartOf: { "@id": SITE_LD["@id"] } },
    crumbs([[SITE_NAME, "/"], [H1, "/guide/"]]), SITE_LD, ORG,
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldHtml(ld)} />
      <Top />
      <main className="hub gd">
        <Crumbs here="AIへの伝え方" />
        <h1>{H1}</h1>
        <p className="hub-l">{LEAD}</p>

        <section className="hub-t">
          <h2>書くのは6つ</h2>
          <div className="tb"><table>
            <thead><tr><th scope="col">項目</th><th scope="col">決めること</th><th scope="col">「ふわっと出す」なら</th></tr></thead>
            <tbody>{SIX.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td><td>{c}</td></tr>)}</tbody>
          </table></div>
        </section>

        <section className="hub-t">
          <h2>言い方が変わると、こう変わる</h2>
          {samples.map((s) => (
            <div key={s.slug} className="gd-s">
              <h3><a href={entryHref(s.slug)}>{bare(s.ja)}</a></h3>
              <div className="say ng"><h4>こう言うと、ずれる</h4><blockquote>{q(s.ng.say)}</blockquote><p>{q(s.ng.why)}</p></div>
              <div className="say ok"><h4>こう言えば、伝わる</h4><blockquote>{q(s.ok.say)}</blockquote><p>{q(s.ok.why)}</p></div>
            </div>
          ))}
        </section>

        <section className="hub-t">
          <h2>擬音から、動きの名前をさがす</h2>
          <p>名前が分からなくても、擬音からたどれます。動きの名前が分かると、AIへの説明はぐっと短くなります。</p>
          <div className="tb"><table>
            <thead><tr><th scope="col">感じ</th><th scope="col">擬音</th><th scope="col">動きの名前</th></tr></thead>
            <tbody>{FEELS.map((f) => {
              const seen = new Set<string>(), l = all.filter((r) => { const k = r.word.slice(0, 2); return r.feel[0] === f.id && /^[ぁ-んァ-ヶー]+$/.test(r.word) && r.word.length < 6 && !seen.has(k) && seen.add(k); }).slice(0, 3);
              return <tr key={f.id}><th scope="row"><a href={feelHref(f.id)}>{f.ja}</a></th><td>{l.map((r) => r.word).join("・")}</td><td>{l.map((r, i) => <span key={r.slug}>{i ? "・" : ""}<a href={entryHref(r.slug)}>{bare(r.ja)}</a></span>)}</td></tr>;
            })}</tbody>
          </table></div>
        </section>

        <section className="hub-t">
          <h2>時間の目安</h2>
          <p>この辞典の見本に入れてある時間を、使う場所ごとに集計したものです。まずは真ん中の値で頼んで、見ながら前後させるのが早いです。</p>
          <div className="tb"><table>
            <thead><tr><th scope="col">使う場所</th><th scope="col">真ん中の値</th><th scope="col">よくある幅</th><th scope="col">見本の数</th></tr></thead>
            <tbody>{times.map((t) => <tr key={t.id}><th scope="row"><a href={placeHref(t.id)}>{PLACE_TEXT[t.id].name}</a></th><td>{t.mid}秒</td><td>{t.lo === t.hi ? `${t.lo}秒` : `${t.lo}〜${t.hi}秒`}</td><td>{t.n}</td></tr>)}</tbody>
          </table></div>
        </section>

        <section className="hub-t">
          <h2>緩急の言葉</h2>
          <dl>{EASE.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        </section>

        <section className="hub-t">
          <h2>最後に添える一言</h2>
          <blockquote>prefers-reduced-motion が設定されている人には、動かさずにすぐ表示する</blockquote>
          <p>画面の動きで気分が悪くなる人のための設定です。この辞典の指示文には、すべて動きを減らす指定が入っています。</p>
          <a className="btn" href={`${BASE}/#list`}>動きの一覧を見る</a>
        </section>
      </main>
      <About updated={mod ?? latest(all)} />
    </>
  );
}
