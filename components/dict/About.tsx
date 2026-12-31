import { FEELS } from "@/lib/feel";
import { BASE, feelHref, placeHref, PLACES } from "@/lib/site";
import { jaDate, latest, rows } from "@/lib/siteData";

/** 終わりの面。updated＝そのページの内容を最後に直した日（無ければ辞典全体の新しい日） */
export default function About({ updated }: { updated?: string }) {
  const all = rows(), day = updated ?? latest(all);
  return (
    <footer className="ft">
      <nav className="ft-n" aria-label="動きのまとめ">
        <div><h2>使う場所から</h2><ul>{Object.entries(PLACES).filter(([k]) => all.some((r) => r.cat === k)).map(([k, v]) => <li key={k}><a href={placeHref(k)}>{v}</a></li>)}</ul></div>
        <div><h2>感じから</h2><ul>{FEELS.map((f) => <li key={f.id}><a href={feelHref(f.id)}>{f.ja}</a></li>)}</ul></div>
        <div><h2>読みもの</h2><ul><li><a href={`${BASE}/guide/`}>AIへの動きの伝え方</a></li></ul></div>
      </nav>
      <div className="ft-b">
        <p>デザイナーとして「あの動き」を言葉で伝えられずに困ったのが、はじまりです。名前と数値のない動きに、名前と数値を付けています。いまは{all.length}項目。すこしずつ増えています。</p>
        <dl>
          <dt>編者</dt><dd>monaka design.（志藤 諒太）</dd>
          {day ? <><dt>更新</dt><dd><time dateTime={day}>{jaDate(day)}</time></dd></> : null}
          <dt>写真</dt><dd>Unsplash</dd>
        </dl>
        <ul>
          <li><a href="https://monakadesign.com" target="_blank" rel="noopener">monaka design.</a></li>
          <li><a href="https://x.com/r_monaka_design" target="_blank" rel="noopener">X</a></li>
          <li><a href="https://monakadesign.com/#contact" target="_blank" rel="noopener">お仕事の相談</a></li>
        </ul>
      </div>
      <p className="ft-t">動きの伝え方辞典</p>
    </footer>
  );
}
