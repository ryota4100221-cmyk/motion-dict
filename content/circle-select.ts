import type { MotionEntry } from "@/lib/types";

export const circleSelect: MotionEntry = {
  slug: "circle-select",
  category: "ui",
  nameJa: "丸で囲む（選んだ答えにペンで丸がつく）",
  nameEn: "hand-drawn circle select / circled choice / hand-drawn annotation circle / rough notation circle",
  lede: "選択肢を選んだ瞬間、その語のまわりにペンで描いたような楕円が一筆でぐるっと引かれ、書き終わりが書き出しを少し通り越して止まる選択の印。ホバーでは同じ丸が薄く下書きされ、選ぶと濃く描き直される。塗りやラジオの点では出せない「紙に答えを書き込んだ」手応えが、アンケート・RSVP・クイズの選択を記入らしくする。",
  params: [
    {
      key: "duration",
      label: "duration(丸を描く時間 s)",
      min: 0.2,
      max: 1.2,
      step: 0.02,
      default: 0.44,
      desc: "書き出しから書き終わりまでの時間(観察元0.44s)。0.35〜0.55sがペンを回す速さに見える。0.25sを切ると描く過程が見えず、0.8sを超えると選んだのに待たされる。",
    },
    {
      key: "overshoot",
      label: "overshoot(書き終わりの行き過ぎ deg)",
      min: 0,
      max: 90,
      step: 1,
      default: 24,
      desc: "一周したあと書き出しを通り越して描き続ける角度(観察元は約24°)。15〜40°で「手で丸をつけた」重なりが出る。0だと閉じた楕円になり図形ツールの枠に見え、60°を超えると二重丸に近づく。",
    },
    {
      key: "tilt",
      label: "tilt(丸の傾き deg)",
      min: 0,
      max: 6,
      step: 0.1,
      default: 1.5,
      desc: "選択肢ごとに左右交互に丸を傾ける角度(観察元 -1.5°／+1.4°)。1〜2.5°で手描きの揺らぎになる。0だと機械的にそろい、4°を超えると雑に見える。",
    },
    {
      key: "ghost",
      label: "ghost(ホバーの下書きの濃さ)",
      min: 0,
      max: 0.8,
      step: 0.02,
      default: 0.42,
      desc: "まだ選んでいない選択肢にホバー(キーボードはフォーカス)したとき、薄く描く丸の不透明度(観察元0.42)。0.3〜0.5で「ここに丸がつく」予告になる。0で下書きなし、0.7を超えると選んだ丸と見分けにくい。",
    },
  ],
  promptTemplate: `アンケートの選択肢に hand-drawn circle select(選んだ答えのまわりにペンで描いたような楕円が一筆で引かれる選択の印)を実装してください。

- きっかけ: 選択肢(label で包んだ input[type=radio])の change(クリック・タップ・矢印キー)で、選んだ語の丸を1回描く。前に選んでいた語の丸は 120ms の opacity で消す。選んでいない語への mouseenter(キーボードは focus-visible)では同じ丸を不透明度 {{ghost}} で下書きし、離れたら消す。デモは2.4秒何も操作が無いと、次の選択肢を 0.6 秒下書きしてから選ぶ、を 1.6 秒ごとに左から順に繰り返す
- 丸は各選択肢の上に重ねた SVG の path 1本。楕円を書き出し右上(中心から -43°)から反時計回りに 360+{{overshoot}}° ぶん回して描き、半径を書き出し 0.97 倍→書き終わり 1.05 倍へ少しずつ広げて、通り越した書き終わりが書き出しの外側に重なるようにする
- 丸は選択肢ごとに左右交互に {{tilt}}deg 傾ける(-{{tilt}}deg、+{{tilt}}deg×0.93、…)
- 描画は path に pathLength="100" を付け、stroke-dasharray: 100 にして stroke-dashoffset を 100→0 へ {{duration}}s、cubic-bezier(0.34, 0.02, 0.22, 1) で動かす(書き出しで少し溜めてから回し、書き終わりはゆっくり止まる)。下書きと選択は別名の @keyframes にして、ホバーで下書きした語を選んだときも頭から描き直す
- path は SVG の viewBox を選択肢の実寸(ResizeObserver で測る)に合わせて px で組み立てる。preserveAspectRatio="none" で引き伸ばすと線幅と破線がゆがむ
- 線は 2.8px・stroke-linecap: round。色はアクセント色1色。動かすのは stroke-dashoffset と opacity だけ
- 丸はポインタを受けない(pointer-events: none)。選択状態は input の checked が持ち、丸は見た目だけにする(Tab と矢印キーで選べ、読み上げも radio のまま)
- prefers-reduced-motion 時は描画を省き、丸を最初から描き終えた姿で表示／非表示だけ切り替える`,
  ngExample: {
    say: "「選んだ選択肢に、手書きっぽい丸がつくようにして」",
    why: "border-radius: 50% の枠線を表示するだけか、丸の画像をフェードで出す実装が返ってくる。線が「描かれる」過程も、書き終わりが書き出しを通り越す重なりも無いので、手書きではなく図形ツールの枠に見える。div で選択肢を作り直してキーボードで選べなくなる実装も多い。",
  },
  okExample: {
    say: "「hand-drawn circle select を。radio はそのまま残し、選択肢の実寸の SVG に楕円の path を右上から反時計回りに 360+24° 描き、半径を 0.97→1.05 倍に広げて書き終わりを外側に重ねる。pathLength=100 の dashoffset 100→0 を 0.44s cubic-bezier(.34,.02,.22,1)。丸は ±1.5° 交互に傾け、ホバーは 0.42 で下書き。reduced-motion は即表示」",
    why: "丸の形(どこから・どちら回りに・どれだけ通り越すか)・描く速さと緩急・傾き・下書きの濃さが数値で揃っている。radio を残すことで、見た目だけでなく選択肢として正しく動くものが返ってくる。",
  },
  vocab: [
    {
      term: "hand-drawn annotation / rough notation",
      desc: "語に丸・下線・囲み・取り消し線を手描き風に描き足す注釈の演出。Rough Notation という同名のライブラリがあり、英語圏ではこの呼び名で通じる。",
    },
    {
      term: "stroke-dashoffset",
      desc: "破線の開始位置をずらす SVG のプロパティ。全長ぶんの破線を全長ぶんずらして隠し、0 へ戻すと書き出しから線が引かれていく。",
    },
    {
      term: "pathLength",
      desc: "パスの全長を任意の値(100 など)とみなす SVG 属性。丸の大きさが選択肢ごとに違っても、dasharray / dashoffset を同じ 100 基準で書ける。",
    },
    {
      term: "overshoot(書き終わりの行き過ぎ)",
      desc: "一周で止めずに書き出しを通り越して描く余り。人が丸をつけると必ず重なりができるので、この余りが手描きらしさの正体になる。",
    },
    {
      term: "ghost(下書き)",
      desc: "選ぶ前のホバーで、選んだときと同じ印を薄く出す予告。押したら何が起きるかを先に見せ、選択の迷いを減らす。",
    },
  ],
  titleAct: { act: "border-draw", map: { duration: "duration", thickness: 2 } },
  aliases: ["ぐるっと", "くるっと丸", "まるをつける", "手書きの丸", "○で囲む"],
  related: ["checkbox-check", "line-draw", "border-draw", "tab-indicator"],
};
