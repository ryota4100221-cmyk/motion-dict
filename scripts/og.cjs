// OGP画像とアイコンを、サイトと同じ見た目で作る（2026-12-31）
//   node scripts/og.cjs            … 全部（トップ・アイコン・全項目）
//   node scripts/og.cjs <slug…>    … その項目だけ（自動追加は sync-to-framer.mts がこれを呼ぶ）
// 出力: public/og.png ／ public/v2/og/<slug>.jpg（1200×630）／ public/icon.png・public/apple-icon.png・app/favicon.ico
// 前提: public/v2/posters/<slug>.jpg と public/entries-v2.json が新しいこと
const { chromium } = require((process.env.MONACA_PW_PATH || process.env.HOME + "/projects/anime-demo/node_modules") + "/playwright");
const fs = require("fs"), path = require("path");
const R = path.join(__dirname, ".."), P = (...a) => path.join(R, "public", ...a);
const img = (s) => "data:image/jpeg;base64," + fs.readFileSync(P("v2/posters", s + ".jpg")).toString("base64");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const HEAD = `<!doctype html><html lang="ja"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Noto+Sans+JP:wght@400;500;600&display=block"><style>
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;background:#f5f5f5;color:#141414;font-family:Inter,"Noto Sans JP",sans-serif;font-feature-settings:"palt";-webkit-font-smoothing:antialiased}img{display:block}
.e{padding:44px 48px 48px;height:630px;display:flex;flex-direction:column;gap:28px}
.h{display:flex;justify-content:space-between;align-items:flex-start;gap:40px}.h h1{font-size:56px;font-weight:600;line-height:1.2;letter-spacing:-.02em;white-space:nowrap}
.h p{margin-top:8px;font-size:25px;line-height:1.4;color:#666;white-space:nowrap}.h b{flex:none;font-size:22px;font-weight:500;padding-top:20px}
.c{flex:1;min-height:0;padding:12px;border-radius:32px;background:#fff}.s{height:100%;border-radius:22px;background:#efefef;overflow:hidden;display:flex;justify-content:center}.s img{height:100%;aspect-ratio:16/9}
.t{height:630px;padding-top:92px;text-align:center}.t b{font-size:28px;font-weight:500}.t h1{margin-top:20px;font-size:76px;font-weight:600;line-height:1.25;letter-spacing:-.03em;white-space:nowrap}
.r{display:flex;gap:20px;justify-content:center;margin:58px -200px 0}.r div{flex:none;width:400px;padding:10px;border-radius:28px;background:#fff}.r img{width:380px;border-radius:20px}
</style><body></body></html>`;
const ICON = (n, r) => `<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}" viewBox="0 0 64 64"><rect width="64" height="64" rx="${r}" fill="#141414"/><circle cx="17" cy="17" r="6.5" fill="#fff"/><circle cx="38" cy="38" r="17" fill="#a5e02e"/></svg>`;
(async () => {
  const only = process.argv.slice(2), list = JSON.parse(fs.readFileSync(P("entries-v2.json"), "utf8")), E = only.length ? list.filter((e) => only.includes(e.slug)) : list;
  if (only.length && E.length !== only.length) throw new Error("entries-v2.json に無い項目がある");
  fs.mkdirSync(P("v2/og"), { recursive: true });
  const b = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
  const open = async (o = {}) => { const p = await b.newPage({ viewport: { width: 1200, height: 630 }, ...o }); await p.setContent(HEAD, { waitUntil: "load" }); return p; };
  // 使う字の書体が届いてから撮る（届いていなければ失敗にする＝別の書体のまま出さない）
  const put = async (p, html) => p.evaluate(async (h) => {
    document.body.innerHTML = h;
    await Promise.all([400, 500, 600].flatMap((w) => ["Inter", "Noto Sans JP"].map((f) => document.fonts.load(`${w} 40px "${f}"`, document.body.textContent))));
    await Promise.all([...document.images].map((i) => i.decode()));
    if (!document.fonts.check('600 40px "Noto Sans JP"', document.body.textContent)) throw new Error("書体が届いていない");
    // 見本の地の色をそのまま左右へ延ばす（四隅の色がそろっている時だけ。写真いっぱいの見本は角を丸めて置く）
    const s = document.querySelector(".s"), m = s && s.querySelector("img");
    if (m) {
      const c = document.createElement("canvas"); c.width = 160; c.height = 90; const x = c.getContext("2d"); x.drawImage(m, 0, 0, 160, 90);
      const edge = []; for (const X of [1, 158]) for (let y = 2; y < 90; y += 4) edge.push([...x.getImageData(X, y, 1, 1).data].slice(0, 3));
      const flat = edge.every((v) => v.every((n, i) => Math.abs(n - edge[0][i]) < 10));
      if (flat) s.style.background = `rgb(${edge[0]})`; else { s.style.background = "none"; m.style.borderRadius = "22px"; }
    }
    const f = (q, min) => { const e = document.querySelector(q); if (!e) return; let z = parseFloat(getComputedStyle(e).fontSize); while (e.scrollWidth > e.clientWidth + 1 && z > min) e.style.fontSize = --z + "px"; return e.scrollWidth <= e.clientWidth + 1; };
    return [f(".h h1", 34), f(".h p", 17)].every((v) => v !== false);
  }, html);
  let k = 0;
  const work = async () => {
    const p = await open();
    while (k < E.length) {
      const e = E[k++], m = e.nameJa.match(/^(.*?)[（(](.*)[)）]$/), ja = m ? m[1] : e.nameJa, sub = m ? m[2] : e.nameEn.split(" / ")[0];
      const ok = await put(p, `<div class="e"><div class="h"><div style="min-width:0;flex:1"><h1>${esc(ja)}</h1><p>${esc(sub)}</p></div><b>動きの伝え方辞典</b></div><div class="c"><div class="s"><img src="${img(e.slug)}"></div></div></div>`);
      if (!ok) console.log("字がはみ出す:", e.slug);
      await p.screenshot({ path: P("v2/og", e.slug + ".jpg"), type: "jpeg", quality: 86 });
    }
  };
  await Promise.all(Array.from({ length: Math.min(3, E.length) }, work));
  if (!only.length) {
    const p = await open({ deviceScaleFactor: 2 });
    await put(p, `<div class="t"><b>動きの伝え方辞典</b><h1>あの動きを、AIに伝わる言葉に。</h1><div class="r">${["toggle-switch", "tilt", "wave-hello", "fill-hover"].map((s) => `<div><img src="${img(s)}"></div>`).join("")}</div></div>`);
    await p.screenshot({ path: P("og.png") }); fs.copyFileSync(P("og.png"), P("og-site.png")); // 旧URLで共有済みの所にも新しい絵を出す
    const icon = async (n, r, out) => { const q = await b.newPage({ viewport: { width: n, height: n } }); await q.setContent(`<style>*{margin:0}svg{display:block}</style>${ICON(n, r)}`); const buf = await q.screenshot({ omitBackground: true }); if (out) fs.writeFileSync(out, buf); await q.close(); return buf; };
    await icon(512, 15, P("icon.png")); fs.copyFileSync(P("icon.png"), P("icon-site.png")); await icon(180, 0, P("apple-icon.png"));
    // .ico＝PNG を束ねただけの入れ物（16・32・48）
    const N = [16, 32, 48], B = []; for (const n of N) B.push(await icon(n, 15));
    const h = Buffer.alloc(6 + 16 * N.length); h.writeUInt16LE(1, 2); h.writeUInt16LE(N.length, 4); let at = h.length;
    N.forEach((n, i) => { const o = 6 + 16 * i; h[o] = n; h[o + 1] = n; h.writeUInt16LE(1, o + 4); h.writeUInt16LE(32, o + 6); h.writeUInt32LE(B[i].length, o + 8); h.writeUInt32LE(at, o + 12); at += B[i].length; });
    fs.writeFileSync(path.join(R, "app/favicon.ico"), Buffer.concat([h, ...B]));
  }
  await b.close(); console.log(`OGP ${E.length}件${only.length ? "" : "＋トップ＋アイコン"}`);
})().catch((e) => { console.error(e); process.exit(1); });
