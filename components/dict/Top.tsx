import { BASE } from "@/lib/site";
/** 上に浮いた細いメニュー */
export default function Top() {
  return (
    <header className="top">
      <a className="top-l" href={`${BASE}/`}>動きの伝え方辞典</a>
      <nav><a href={`${BASE}/#list`}>一覧</a><a href={`${BASE}/guide/`}>伝え方</a><a className="top-m" href="https://monakadesign.com" target="_blank" rel="noopener">monaka design.</a></nav>
    </header>
  );
}
