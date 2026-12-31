// 使い方: npx tsx scripts/sync-to-framer.mts <slug>
// 毎朝ルーティンが「1項目をリポに追加→main push」した後に呼ぶ（ファイル名は Framer 時代のまま。daily.sh が呼ぶので変えない）。
// その項目のデモを録画し、動画・ポスター・一覧JSONを push → サイトがビルドし直される
// →**公開URLが200になったことを実測**して初めて成功とする。
// 2026-12-31：辞典の画面を Framer から GitHub Pages（motion-dict.monakadesign.com）へ移した。CMS への投入と publish は無くなった。
// 🔴 成功の定義は「motion-dict.monakadesign.com/entries/<slug>/ が 200 を返すこと」（push 成功を証拠にしない）。
// 依存: tsx / ffmpeg / Playwright(環境変数 MONACA_PW_PATH で場所指定・既定 ~/projects/anime-demo/node_modules)
import { execSync, execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";

const slug = process.argv[2];
if (!slug) { console.error("usage: sync-to-framer.mts <slug>"); process.exit(2); }

const REPO = process.cwd();
const SITE = "https://motion-dict.monakadesign.com";
const GH = SITE; // デモ・動画も同じサイトにある
const PW_PATH = process.env.MONACA_PW_PATH || path.join(os.homedir(), "projects/anime-demo/node_modules");

type Entry = { slug: string; category: string };

async function waitUrl(url: string, label: string, tries = 40) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { method: "HEAD" }); if (r.ok) { console.log(`[ok] ${label} live`); return; } } catch {}
    await new Promise((r) => setTimeout(r, 15000));
  }
  throw new Error(`timeout waiting ${label}: ${url}`);
}

const run = (cmd: string, opts: any = {}) => execSync(cmd, { cwd: REPO, stdio: "inherit", ...opts });

(async () => {
  const mod = await import(path.join(REPO, "content/index.ts"));
  const e: Entry = (mod.entries as Record<string, Entry>)[slug];
  if (!e) throw new Error(`entry not found in content: ${slug}`);

  // 1) デモがGH Pagesに載るのを待つ（skillのpush→Pagesデプロイ）
  await waitUrl(`${GH}/demo/${slug}/`, `demo/${slug}`);

  // 2) 録画 → public/videos/<slug>.mp4 ＋ public/posters/<slug>.jpg（record-oneが両方生成）
  console.log(`[rec] recording ${slug} (${e.category})`);
  execFileSync("node", [path.join(REPO, "scripts/record-one.cjs"), slug, e.category],
    { cwd: REPO, stdio: "inherit", env: { ...process.env, NODE_PATH: PW_PATH } });

  // 2.2) 録画v2（2026-10-24〜）：ステージ全面・60fps・台本 rec/<slug>.json（無ければヒント文から推定）。
  //      新しい一覧/詳細（entries-v2.json・public/v2/）が使う。旧録画(上)は現行本番の一覧のために並行で残す。
  //      v2 の失敗は非致命（旧の公開は止めない）。
  await waitUrl(`${GH}/stage/${slug}/`, `stage/${slug}`).catch(() => {});
  let v2ok = false;
  try {
    execFileSync("node", [path.join(REPO, "scripts/record-v2.cjs"), slug, "--base", GH],
      { cwd: REPO, stdio: "inherit", env: { ...process.env, NODE_PATH: PW_PATH } });
    // 見せ場から始まるようにループを回し、ポスターをその1コマ目で作り直す（一覧の切り替えで巻き戻って見えないように）
    execFileSync("python3", [path.join(REPO, "scripts/rotate-loops.py"), slug], { cwd: REPO, stdio: "inherit" });
    v2ok = true;
  } catch (err) { console.error("[rec-v2] failed (non-fatal):", (err as Error).message); }

  // 2.3) ポスターから一覧の下地（96×54 WebP）と明るさ補正を作る（2026-10-26〜。旧：一覧のコードの定数＝新項目は下地なし）
  //      ポスターが出来た後・entries-v2.json を書き出す前に。失敗は非致命（一覧は下地なしで出る）
  let derived = false;
  if (v2ok) {
    try { execFileSync("python3", [path.join(REPO, "scripts/poster-derive.py"), slug], { cwd: REPO, stdio: "inherit" }); derived = true; }
    catch (err) { console.error("[derive] failed (non-fatal):", (err as Error).message); }
  }

  // 2.5) ホーム一覧(コードコンポーネントMotionDictionary)が読む entries.json を再生成
  //      ＝これを忘れると新項目が一覧に出てこない。
  //      2026-10-26〜：各項目に titleAct（見出し・カード名の演技）・aliases（検索の別名）・defaults・dim が載り、
  //      下地は public/v2/lqip.json に出る（content の titleAct・aliases は validate-content が必須にしている）
  run(`npx --yes tsx ${path.join(REPO, "scripts/export-entries-json.mts")}`);

  // 2.7) SNSでシェアしたときの画像（OGP・1200×630）。entries-v2.json の名前とポスターから作る。失敗は非致命（ページは見本の絵で代える）
  let ogp = false;
  if (v2ok) {
    try { execFileSync("node", [path.join(REPO, "scripts/og.cjs"), slug], { cwd: REPO, stdio: "inherit", env: { ...process.env, MONACA_PW_PATH: PW_PATH } }); ogp = true; }
    catch (err) { console.error("[ogp] failed (non-fatal):", (err as Error).message); }
  }

  // 3) 動画・ポスター・entries.json をpush
  run(`git add public/videos/${slug}.mp4 public/posters/${slug}.jpg public/entries.json public/entries-v2.json public/entry public/v2/lqip.json`);
  if (v2ok) run(`git add public/v2/videos/${slug}.mp4 public/v2/posters/${slug}.jpg public/v2/meta/${slug}.json public/rec/${slug}.json`);
  if (ogp) run(`git add public/v2/og/${slug}.jpg`);
  if (derived) run(`git add public/v2/derived/${slug}.json public/v2/thumbs/${slug}.webp`);
  run(`git add -A rec`);
  try { run(`git commit -q -m "video: ${slug} ループ動画＋ポスター＋一覧（毎朝同期）"`); run(`git push origin main`); }
  catch { console.log("[git] nothing to commit (unchanged) — skip push"); }

  // 4) 🔴 公開URLが実際に200を返すまで確認する。ここを通って初めて「成功」。
  //    詳細ページは上の push（entries-v2.json の更新）で初めて作られる。GitHub の混雑に備えて最大20分待つ
  await waitUrl(`${SITE}/entries/${slug}/`, `公開ページ ${slug}`, 80);
  await waitUrl(`${SITE}/v2/posters/${slug}.jpg`, `ポスター ${slug}`);

  console.log(`[done] published ${slug} → ${SITE}/entries/${slug}/`);
})().catch((err) => { console.error("SYNC FAIL:", err); process.exit(1); });
