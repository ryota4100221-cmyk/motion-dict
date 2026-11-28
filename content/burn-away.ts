import type { MotionEntry } from "@/lib/types";

export const burnAway: MotionEntry = {
  slug: "burn-away",
  category: "transition",
  nameJa: "燃え尽きる（紙が端から焦げて消える）",
  nameEn: "burn away / paper burn effect / burning page transition",
  lede: "紙面の上端からギザギザの焼け際が降りていき、残った部分が茶色く焦げて暗く沈み、最後は何も残らずに消える退場。フェードアウトと違って「取り返しがつかない」という意味が画に乗るので、破棄・既読で消えるメッセージ・一度きりの演出に強い。",
  params: [
    {
      key: "duration",
      label: "duration(燃え尽きるまでの時間 s)",
      min: 0.8,
      max: 4,
      step: 0.1,
      default: 2.6,
      desc: "出典は2.6s。2〜3sで「燃えている」のを見届けられる。1.2sを切ると焦げる色の変化が読めず、黒いワイプに見える。",
    },
    {
      key: "jag",
      label: "jag(焼け際のギザつき %)",
      min: 0,
      max: 40,
      step: 1,
      default: 24,
      desc: "焼け際の上下の振れ幅(紙の高さに対する%)。20〜28%で炎がまだらに食う感じが出る。0だと水平な直線＝ただのクリップワイプ、35%を超えると焼け際が尖りすぎて歯形に見える。",
    },
    {
      key: "glow",
      label: "glow(焼け際の残り火 px)",
      min: 0,
      max: 12,
      step: 0.5,
      default: 3,
      desc: "焼け際に沿って上へにじむ橙(rgb(233,110,34))の drop-shadow の距離とぼかし。2〜4pxで火の粉の縁に見え、8pxを超えると炎そのものに見えて紙の焦げが負ける。",
    },
  ],
  promptTemplate: `紙面(カード・メッセージ・ページ)を消すときに burn away を実装してください。

- きっかけ: 紙面かその下の「Burn this page」ボタンをクリック/タップしたら1回だけ燃え尽きる(本番では「放置したら」「破棄を押したら」等の1回きりの合図)。燃えている間の操作は無視し、燃え尽きた後にもう一度押すと新しい紙面を0.3sのフェードで置き直す(燃えた紙を逆再生で戻さない)
- 紙面は2層にする: 外枠(残り火の影を付ける)と、内側の紙(clip-path と色を変える)
- 焼け際は clip-path: polygon で作る。x を 0/13/27/45/60/78/100% の7点に固定し、各点の y だけを動かして、最後に 100% 100%・0 100% で閉じる。キーフレームのどこでも点の数を7＋2点で揃える(点の数が変わると補間されずに形が飛ぶ)
- 焼け際の y: 0% で全点 0(平らな上辺)、35% で 7% ± {{jag}}×0.3%、70% で 65% ± {{jag}}×0.5%、100% で全点 100%(何も残らない)。±は点ごと・キーフレームごとに別の乱数を振る
- 内側の紙の filter: 0% sepia(0) brightness(1) → 35% sepia(0.6) brightness(0.85) → 70% sepia(1) brightness(0.4) → 100% sepia(1) brightness(0)。焦げて茶色くなり、暗く沈んで消える
- 外枠の filter: drop-shadow(0 -{{glow}}px {{glow}}px rgb(233,110,34)) を 70% で最大に、35% はその半分の距離で不透明度0.6、0% と 100% は透明。影は clip-path を持つ内側ではなく外枠に付ける(同じ要素だと影が切り取られて残り火が出ない)
- clip-path と filter は {{duration}}s で、各キーフレームの区間ごとに ease-in を掛ける(WAAPI なら各キーフレームに easing: "ease-in" を書く)。外枠の opacity は 1→0 を全体に ease-in で1本。fill: forwards で止める
- 動かすのは clip-path・filter・opacity だけ(height や top は触らない)
- prefers-reduced-motion 時は焦げる動きをせず、0.2s のフェードで消す`,
  ngExample: {
    say: "「メッセージが燃えて消える感じにして」",
    why: "どこから燃えるか、焼け際の形、焦げる色、何秒で消えるかが全部未定義。炎の画像やパーティクルを上に重ねる重い実装や、ただ暗くなってフェードするだけの実装が返ってきがち。clip-path の点数が途中で変わって焼け際がガクッと飛ぶ事故も起きやすい。",
  },
  okExample: {
    say: "「burn awayを実装。clip-path: polygonの焼け際をx固定の7点で上から下へ降ろす(35%で7%±7%、70%で65%±12%)。内側はsepia(0.6)→sepia(1) brightness(0.4)→brightness(0)へ焦がし、外枠にdrop-shadow(0 -3px 3px rgb(233,110,34))の残り火。2.6s・区間ごとにease-in。reduced-motionは0.2sフェード」",
    why: "焼け際の作り方(点数固定の多角形)・降りる位置・焦げる色の段階・残り火の色と付け先・時間とイージングまで固定。「影は外枠に」「点数を揃える」の2つで、残り火が消える事故と形が飛ぶ事故を防げる。",
  },
  vocab: [
    {
      term: "clip-path: polygon",
      desc: "要素を多角形で切り抜くCSS。焼け際は上辺の折れ線として書き、各点の y だけをキーフレームで動かす。点の数が揃っていれば頂点ごとに滑らかに補間される。",
    },
    {
      term: "焼け際(burn edge)",
      desc: "燃えている部分と残っている部分の境目。水平な直線だとワイプにしか見えないので、点ごとに高さを不揃いにして「まだらに食われる」形にする。",
    },
    {
      term: "sepia → brightness",
      desc: "紙が焦げる色の変化を filter の2つで作る。sepia で茶色く、brightness で暗く沈める。順に重ねると「焦げて炭になる」段階が出る。",
    },
    {
      term: "drop-shadow(残り火)",
      desc: "切り抜いた形に沿って落ちる影。上向きにずらした橙の影を外枠に付けると、焼け際だけがじわっと光る。clip-path と同じ要素に付けると影ごと切り取られる。",
    },
    {
      term: "区間ごとのイージング",
      desc: "CSS の @keyframes に付けた timing function はキーフレームの区間ごとに掛かる。WAAPI に移すときは easing オプションではなく各キーフレームに easing を書かないと緩急が変わる。",
    },
  ],
  titleAct: { act: "gradient-wipe", map: { duration: "duration", softness: "jag", angle: 90, easing: 0 } },
  aliases: ["ジリジリ", "メラメラ", "焦げる", "燃えて消える", "灰になる"],
  related: ["torn-paper-reveal", "crt-power-off", "paper-crumple"],
};
