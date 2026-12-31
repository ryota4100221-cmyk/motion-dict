// 項目ごとの「初めて載せた日・最後に直した日」を git の履歴から取り、.dates.json に書く（サイトマップと構造化データが使う）。
// build-site.sh がビルドの前に呼ぶ。履歴が無い所（浅い clone）では空のまま＝日付を出さない（うその日付を出さない）。
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28 });
const out = {};
try {
  if (git("rev-parse", "--is-shallow-repository").trim() === "true") throw new Error("shallow");
  // 新しい順に並ぶので、最初に出た日＝最後に直した日、最後に出た日＝初めて載せた日
  let day = "";
  for (const l of git("log", "--no-renames", "--format=@%cs", "--name-only", "--", "content", "demos", "app/(site)/guide").split("\n")) {
    if (l[0] === "@") { day = l.slice(1); continue; }
    // 見本のファイル名は AiOrb.tsx、項目は ai-orb.ts。記号と大小をならして同じ項目に数える
    const m = l.replace(/"/g, "").match(/^(?:content|demos)\/([A-Za-z0-9-]+)(?:\.module)?\.(?:tsx?|css)$/), k = m ? m[1].replace(/-/g, "").toLowerCase() : /\(site\)\/guide\//.test(l) ? "_guide" : "";
    if (!k || k === "index") continue;
    out[k] ??= { mod: day };
    out[k].pub = day;
  }
} catch (e) { console.warn("[dates] 履歴が読めないので日付なしで続けます:", e.message.split("\n")[0]); }
writeFileSync(".dates.json", JSON.stringify(out));
console.log(`[dates] ${Object.keys(out).length}件`);
