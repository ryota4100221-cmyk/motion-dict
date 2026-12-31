// 公開のたびに、変わったページだけを IndexNow（Bing・Naver・Yandex など。Google は対象外）へ知らせる。
// 使い方（.github/workflows/deploy.yml と build-site.sh から）：
//   key  <outDir>          鍵ファイルを書き出しに置く
//   diff <outDir> <json>   公開前に、いまの本番のサイトマップと比べて変わったURLを書き出す
//   send <json>            公開後に、鍵が本番で読めるのを待ってから送る
// 知らせられなくても公開は失敗にしない（警告だけ出す）。鍵は公開されるもので、秘密ではない。
import { readFileSync, writeFileSync } from "node:fs";

const HOST = "motion-dict.monakadesign.com";
const KEY = "b5bc94bc92cbc02f50998baca5a6d4f3";
const SITE = process.env.INDEXNOW_SITE ?? `https://${HOST}`;
const API = process.env.INDEXNOW_API ?? "https://api.indexnow.org/indexnow";
const TRIES = 12;
const WAIT = Number(process.env.INDEXNOW_WAIT ?? 10000);

const warn = (m) => console.log(`::warning title=IndexNow::${m}`);
const get = (path) => fetch(`${SITE}${path}?t=${Date.now()}`, { signal: AbortSignal.timeout(20000) });
/** URL → 更新日（無ければ空） */
const parse = (xml) =>
  new Map([...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, b]) => [b.match(/<loc>(.*?)<\/loc>/)[1], b.match(/<lastmod>(.*?)<\/lastmod>/)?.[1] ?? ""]));

async function diff(out, file) {
  let urls = [];
  try {
    const now = parse(readFileSync(`${out}/sitemap.xml`, "utf8"));
    const res = await get("/sitemap.xml");
    if (!res.ok) throw new Error(`本番のサイトマップが ${res.status}`);
    const old = parse(await res.text());
    if (!old.size || !now.size) throw new Error("サイトマップが空");
    urls = [...[...now].filter(([u, d]) => old.get(u) !== d).map(([u]) => u), ...[...old.keys()].filter((u) => !now.has(u))];
    console.log(`本番 ${old.size} → 今回 ${now.size}ページ・知らせるのは ${urls.length}件`);
  } catch (e) {
    warn(`変わったページを調べられず、今回は知らせません（${e.message}）`);
  }
  writeFileSync(file, JSON.stringify(urls));
}

async function send(file) {
  const urlList = JSON.parse(readFileSync(file, "utf8"));
  if (!urlList.length) return console.log("変わったページなし（送信 0件）");
  let ready = false;
  for (let i = 0; i < TRIES && !ready; i++) {
    if (i) await new Promise((r) => setTimeout(r, WAIT));
    ready = await get(`/${KEY}.txt`).then(async (r) => r.ok && (await r.text()).trim() === KEY, () => false);
  }
  if (!ready) return warn("鍵ファイルが本番で読めず、送っていません");
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, urlList }),
    signal: AbortSignal.timeout(30000),
  });
  if (res.status === 200 || res.status === 202) console.log(`IndexNow ${res.status}・送信 ${urlList.length}件`);
  else warn(`受け付けられませんでした（${res.status}）・${urlList.length}件`);
}

const [cmd, a, b] = process.argv.slice(2);
if (cmd === "key") writeFileSync(`${a}/${KEY}.txt`, KEY);
else if (cmd === "diff") await diff(a, b);
else if (cmd === "send") await send(a).catch((e) => warn(`送れませんでした（${e.message}）`));
else throw new Error("key / diff / send のどれかを指定");
