// 見本の目視用： node scripts/demo-shot.cjs <出力.png> <slug…>   （開発サーバー http://localhost:8842 が動いていること）
// 1行＝1見本。左から「触る前／操作中／操作の後半」。右端は、一覧に並ぶ大きさ（幅331px）
const { chromium } = require(process.env.HOME + "/projects/anime-demo/node_modules/playwright");
const fs = require("fs"), path = require("path");
(async () => {
  const [out, ...slugs] = process.argv.slice(2);
  // 同時に撮るのは3つまで（並行作業でMacが詰まり、動きがコマ落ちして見誤るため）。席＝8861〜8863番
  const net = require("net");
  for (let ok = false; !ok; ) {
    for (const port of [8861, 8862, 8863]) {
      ok = await new Promise((r) => { const v = net.createServer().once("error", () => r(false)).listen(port, "127.0.0.1", () => { v.unref(); r(true); }); });
      if (ok) break;
    }
    if (!ok) await new Promise((r) => setTimeout(r, 500 + Math.random() * 500));
  }
  const b = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
  const rows = new Array(slugs.length); let k = 0;
  const work = async () => {
    while (k < slugs.length) {
      const i = k++, s = slugs[i], p = await b.newPage({ viewport: { width: 720, height: 405 } }), errs = [];
      p.on("pageerror", (e) => errs.push(e.message.slice(0, 100)));
      try {
        await p.goto(`http://localhost:8842/motion-dict/stage/${s}/`, { waitUntil: "load", timeout: 40000 });
        await p.addStyleTag({ content: "nextjs-portal,[data-md-hint]{display:none!important}" });
        await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(900);
        const f = [await p.screenshot()];
        await p.evaluate(() => window.postMessage({ type: "md:demo" }, "*"));
        for (const t of [1500, 1500]) { await p.waitForTimeout(t); f.push(await p.screenshot()); }
        rows[i] = f;
        const small = await p.evaluate(() => { const o = new Set(); const st = document.querySelector("[data-md-stage]"); const w = document.createTreeWalker(st, 4); while (w.nextNode()) { const t = w.currentNode, e = t.parentElement; if (!t.data.trim() || e.closest("[data-md-hint],style,script")) continue; const r = document.createRange(); r.selectNodeContents(t); const h = r.getBoundingClientRect().height; const c = getComputedStyle(e); let z = 1; for (let q = e; q; q = q.parentElement) z *= +getComputedStyle(q).zoom || 1; const px = parseFloat(c.fontSize) * z; if (h && px < 17) o.add(t.data.trim().slice(0, 14) + "=" + px.toFixed(0)); } return [...o].slice(0, 8); });
        if (small.length) console.log(s, "小さい字:", small.join(" / "));
        if (errs.length) console.log(s, "エラー:", errs.join(" | "));
      } catch (e) { console.log(s, "失敗", e.message.slice(0, 120)); rows[i] = null; }
      await p.close();
    }
  };
  await Promise.all([work(), work()]);
  const pg = await b.newPage({ viewport: { width: 1840, height: 100 } });
  await pg.setContent(`<body style="margin:0;background:#c00;font:14px sans-serif;color:#fff">${rows.map((f, i) => f ? `<div style="display:flex;gap:4px;margin-bottom:4px;align-items:end">${f.map((x) => `<img width=490 src="data:image/png;base64,${x.toString("base64")}">`).join("")}<div>${slugs[i]}<br><img width=331 src="data:image/png;base64,${f[1].toString("base64")}"></div></div>` : `<p>${slugs[i]} 失敗</p>`).join("")}</body>`);
  await pg.screenshot({ path: path.resolve(out), fullPage: true });
  await b.close();
})();
