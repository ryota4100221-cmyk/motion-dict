// サイトの置き場所。公開先が変わったらここ（と環境変数）だけを直す。
//   NEXT_PUBLIC_BASE_PATH … 置き場所の下のパス。プレビュー="/motion-dict"／独自ドメイン=""
//   SITE_LIVE=1 … 検索に出す（本番だけ）。無ければ noindex
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "/motion-dict";
export const SITE_URL = "https://motion-dict.monakadesign.com";
export const SITE_NAME = "動きの伝え方辞典";
export const entryHref = (slug: string) => `${BASE}/entries/${slug}/`;
// 書き出し済みJSONに入っている倉庫の絶対URLを、同じサイトの中のパスに直す
export const GH = "https://ryota4100221-cmyk.github.io/motion-dict";
export const local = <T,>(v: T): T => JSON.parse(JSON.stringify(v).split(GH).join(BASE)) as T;
export const posterOf = (slug: string) => `${BASE}/v2/posters/${slug}.jpg`;
export const videoOf = (slug: string) => `${BASE}/v2/videos/${slug}.mp4`;
export const PLACES: Record<string, string> = { hover: "ホバー", scroll: "スクロール", text: "文字", transition: "画面の切り替え", media: "画像・背景", ui: "ボタン・部品", loading: "読み込み", webgl: "WebGL" };
