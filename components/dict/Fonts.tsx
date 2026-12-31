// 書体は Inter＋Noto Sans JP（太さ400〜600を1本で）。設定ファイルが届くのを待たずに画面を出す（待つとスマホで1秒以上おくれる）。
const URL = "https://fonts.googleapis.com/css2?family=Inter:wght@400..600&family=Noto+Sans+JP:wght@400..600&display=swap";
export default function Fonts() {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <script dangerouslySetInnerHTML={{ __html: `(function(d){var l=d.createElement("link");l.rel="stylesheet";l.href=${JSON.stringify(URL)};d.head.appendChild(l)})(document)` }} />
      <noscript dangerouslySetInnerHTML={{ __html: `<link rel="stylesheet" href="${URL.replace(/&/g, "&amp;")}">` }} />
    </>
  );
}
