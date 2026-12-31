export default function About({ count, updated }: { count: number; updated: string }) {
  return (
    <footer className="ft">
      <div className="ft-b">
        <p>デザイナーとして「あの動き」を言葉で伝えられずに困ったのが、はじまりです。名前と数値のない動きに、名前と数値を付けています。いまは{count}項目。すこしずつ増えています。</p>
        <dl>
          <dt>編者</dt><dd>monaka design.（志藤 諒太）</dd>
          <dt>更新</dt><dd>{updated}</dd>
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
