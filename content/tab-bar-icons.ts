import type { MotionEntry } from "@/lib/types";

export const tabBarIcons: MotionEntry = {
  slug: "tab-bar-icons",
  category: "ui",
  nameJa: "タブアイコンのひと芝居（選んだタブの絵だけが意味どおりに動く）",
  nameEn: "animated tab bar icons / tab bar icon animation / active tab micro-interaction / bottom navigation icon animation",
  lede: "タブを選んだ瞬間、そのタブのアイコンだけが絵の意味どおりの小さな動きを1回する。ペン先はキュッと縮んでインクが垂れ、一覧の線は風に押されたように右へずれ、花はふわっと開く。下線や色の切り替えだけでは「どこに移ったか」しか伝わらないが、アイコンが演じると「何の画面に来たか」まで一瞬で伝わる。",
  params: [
    {
      key: "duration",
      label: "duration(1回の動きの長さ s)",
      min: 0.2,
      max: 1,
      step: 0.02,
      default: 0.42,
      desc: "アイコン1つの動きの長さ(観察元0.38〜0.44s)。0.35〜0.5sならタップの手応えとして収まる。0.6sを超えると画面の切り替わりより長く残り、操作の邪魔に見える。",
    },
    {
      key: "amount",
      label: "amount(動きの大きさ 倍率)",
      min: 0,
      max: 2.5,
      step: 0.1,
      default: 1,
      desc: "観察元の振れ幅を1とした倍率(1でペン先の縮み横1.06・縦0.9、インクの垂れ4、線の押し1.6、花の開き0.82→1、指の沈み0.86。長さは viewBox 24 の単位)。0.6〜1.2が上品。2を超えるとアイコンが枠からはみ出して跳ね回るおもちゃに見える。",
    },
    {
      key: "lag",
      label: "lag(後から付いてくる部品の遅れ s)",
      min: 0,
      max: 0.3,
      step: 0.01,
      default: 0.09,
      desc: "アイコンの2つ目の部品(インクの滴・2本目の線・花の芯)が本体より遅れて動き出す時間(観察元0.09s・インクの滴だけ0.12s)。0.06〜0.12sで「本体が動いたから続いた」と読める。0だと1枚の絵が動いただけに、0.2sを超えると別々の動きに見える。",
    },
  ],
  promptTemplate: `下部のタブバーに animated tab bar icons(選んだタブのアイコンだけが、絵の意味どおりの小さな動きを1回する)を実装してください。

- きっかけ: タブ(role="tab" の button)の click(タップ・Enter・Space を含む)と、タブ列での ← → キーで選択を移し、選ばれたタブのアイコンだけが動きを1回再生する(既に選ばれているタブを押し直しても再生しない)。デモは1.8秒何も操作が無いと、1.4秒ごとに右隣のタブへ選択を送り、最後のタブの次は最初に戻る
- アイコンは viewBox 0 0 24 24 の線画 SVG で、動かす部品ごとに要素を分ける。どの部品も transform-box: fill-box にして、部品自身の箱を基準に動かす
- 動きは選択を表す属性(aria-selected="true")に CSS の animation を掛けて起こし、どれも {{duration}}s・cubic-bezier(0.32, 0.72, 0, 1)(すっと動いて長く落ち着く)・animation-fill-mode: both・1回だけ。長さは下の値に倍率 {{amount}} を掛けたもの(単位は viewBox の単位)
- Index(一覧の3本線): 1本目と3本目の線を translate 0 → 1.6(40%の位置)→ 0 で右へ押し、2本目の線は {{lag}}s 遅れて同じ動き。この線だけ緩急を cubic-bezier(0.65, 0, 0.35, 1) にする
- Ink(ペン先と滴): ペン先を transform-origin: 50% 100%(先端)で scale 1 → 1.06, 0.9(35%)→ 1 と横に広がりながら縦に縮め、インクの滴は {{lag}}s + 0.03s 遅れて translate 0 -4 → 0・opacity 0 → 1 で先端の下へ垂らす
- Saved(押し花): 花びら4枚を transform-origin: 50% 50% で scale 0.82 → 1・opacity 0.4 → 1 に開き(opacity の始点は 1 − 0.6 × min({{amount}}, 1))、芯は {{lag}}s 遅れて同じ動きで開く
- Try(指先と波紋): 全体を scale 1 → 0.86(35%)→ 1 と同時に translate 0 → 1 → 0 で下へ沈めて戻す
- 選択中のタブは文字とアイコンを明るい色に、下にアクセント色の小さな点を出す。選ばれていないタブのアイコンは動かさない
- 動かすのは scale・translate・opacity だけ(サイズや位置のプロパティは触らない)。振れ幅が小さいのが肝で、どれも元の位置・大きさに戻って終わる
- prefers-reduced-motion 時はアイコンの動きと自動送りを止め、選択中の色と点の切り替えだけにする`,
  ngExample: {
    say: "「タブバーのアイコンを、押したときにかわいく動かして」",
    why: "全部のタブに同じバウンス(scale 1.2 のぽよん)か、くるっと一回転が返ってくる。どのアイコンも同じ動きなので「どの画面に来たか」は何も伝わらず、振れ幅が大きいのでタブを押すたびにバーが騒がしくなる。押し直すたびに再生される実装も多く、選択が変わっていないのに動く。",
  },
  okExample: {
    say: "「animated tab bar icons を。選ばれた瞬間だけ、アイコンの部品を絵の意味どおりに1回動かす。ペン先は先端を軸に 1.06×0.9 に縮めてインクの滴を0.12s遅れで垂らす、一覧の線は1.6だけ右へ押して2本目を0.09s遅らせる、花は0.82→1で開いて芯が遅れて続く。どれも0.42s・cubic-bezier(.32,.72,0,1)。reduced-motion は色と点だけ」",
    why: "アイコンごとに「何を・どこを軸に・どれだけ」動かすかが決まり、2つ目の部品を遅らせる追従まで数値で揃っている。振れ幅が viewBox の数単位に収まっているので、何度切り替えても上品なまま、アイコンの意味だけが伝わる。",
  },
  vocab: [
    {
      term: "tab bar / bottom navigation",
      desc: "画面の下に並ぶ、主要な画面を切り替えるボタンの列。アプリの「ホーム・検索・保存・設定」のような並び。選択中のタブを色・点・下線で示す。",
    },
    {
      term: "icon micro-interaction",
      desc: "アイコンの部品だけを操作のきっかけで小さく動かし、意味を絵で伝える演出。アイコン全体を揺らすのとは別物で、部品を分けて描いておくのが前提。",
    },
    {
      term: "follow-through(追従)",
      desc: "本体が動いた後に、付属の部品が少し遅れて同じ動きを追う原理。ペン先が縮んだ後に滴が垂れる、1本目の線の後に2本目が続く、の遅れがこれ。",
    },
    {
      term: "transform-box: fill-box",
      desc: "SVG の要素を拡縮・移動するときの基準の箱を、その要素自身の外接の箱にする指定。transform-origin: 50% 100% が「その部品の下端」を指すようになる。",
    },
    {
      term: "cubic-bezier(0.32, 0.72, 0, 1)",
      desc: "頭で一気に動き、後半を長く使って落ち着く緩急。iOS の画面の動きに近い手触りで、短い振れ幅の動きを「弾んだ」ではなく「すっと効いた」に見せる。",
    },
  ],
  titleAct: { act: "hover-wave", map: { duration: "duration", delay: "lag", height: "amount*6" } },
  aliases: ["ぴょこっ", "キュッ", "ふわっと開く", "タブバー", "ボトムナビ"],
  related: ["tab-indicator", "clock-hand-sweep", "press-feedback", "like-burst"],
};
