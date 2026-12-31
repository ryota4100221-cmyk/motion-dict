// 旧サイト（motion-dict.framer.website）の全ページを、新しいサイトの同じ項目へ転送する（2026-12-31）。
//   node scripts/framer-redirect.mjs on   … 転送を入れて公開
//   node scripts/framer-redirect.mjs off  … 転送を外して公開（Framer 版に戻す）
// Framer 無料枠には正式なリダイレクトが無いので、head の先頭のコードで移す。プロジェクトは転送役として残す（消さない）。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const rq = createRequire(path.join(os.homedir(), "projects/anime-demo/x.js"));
const { connect } = await import(rq.resolve("framer-api"));
const key = fs.readFileSync(path.join(os.homedir(), ".config/monaka/framer.env"), "utf8").match(/^FRAMER_KEY_MOTION_DICT=(.+)$/m)[1].trim();
const mode = process.argv[2];
if (!["on", "off"].includes(mode)) { console.error("usage: framer-redirect.mjs on|off"); process.exit(2); }

const BASE = `<style>html,body{background:#F4F4F1}#__framer-editorbar,#__framer-editorbar-button,#__framer-editorbar-label{display:none!important}</style><link rel="preload" href="https://fonts.gstatic.com/s/geistmono/v6/or3nQ6H-1_WfwkMZI_qYFrcdmg.woff2" as="font" type="font/woff2" crossorigin>`;
// 30秒以内に2度目が来たら転送しない（古い転送がブラウザに残っていたときの無限ループ止め）
const MOVE = `<script>(function(){var h=location.hostname;if(!/\\.framer\\.(website|app)$/.test(h))return;var m=location.pathname.match(/^\\/entries\\/([a-z0-9-]+)/);var u="https://motion-dict.monakadesign.com/"+(m?"entries/"+m[1]+"/":"");var c=document.querySelector('link[rel="canonical"]');if(c)c.href=u;try{var k="md-moved",t=+sessionStorage.getItem(k)||0;if(Date.now()-t<30000&&/motion-dict\\.monakadesign\\.com/.test(document.referrer))return;sessionStorage.setItem(k,Date.now())}catch(e){}location.replace(u+location.search+location.hash)})()</script>`;

const f = await connect("https://framer.com/projects/PnTJSNS3Yi1gInF6kBFb", key);
try {
  await f.setCustomCode({ html: mode === "on" ? MOVE + BASE : BASE, location: "headStart" });
  let dep = (await f.publish()).deployment;
  for (let i = 0; i < 60 && dep.status && !["ready", "failed"].includes(dep.status); i++) {
    await new Promise((r) => setTimeout(r, 5000));
    dep = await f.getDeployment(dep.id);
  }
  if (dep.status && dep.status !== "ready") throw new Error("publish 失敗: " + dep.status);
  await f.deploy(dep.id);
  console.log("OK", mode, dep.id, (await f.getPublishInfo()).production?.url);
} finally { await f.disconnect(); }
