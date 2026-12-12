import type { MotionEntry } from "@/lib/types";

export const longPressMenu: MotionEntry = {
  slug: "long-press-menu",
  category: "ui",
  nameJa: "長押しメニュー（押した指のまわりに丸いボタンが扇に開く）",
  nameEn: "long-press menu / press-and-hold radial menu / hold-to-reveal context menu / Pinterest-style long press",
  lede: "カードを長押しすると、まわりが暗くなってカードだけが少し浮いて傾き、押した指のまわりに丸いボタンが扇形にぽんぽんと開く。指を離さずにボタンまで滑らせて離せば、それで確定する。扇は画面の中心へ向けて開くので、端のカードでもボタンが画面の外に逃げない。",
  params: [
    {
      key: "hold",
      label: "hold(長押しの時間 ms)",
      min: 250,
      max: 900,
      step: 25,
      default: 450,
      desc: "押したまま待つとメニューが開くまでの時間(観察元450ms・その間に10px以上動いたら取り消し)。400〜550msが標準。300ms未満だとスクロールしようとした指でも開いてしまう。",
    },
    {
      key: "radius",
      label: "radius(指からボタンまで px)",
      min: 56,
      max: 130,
      step: 2,
      default: 80,
      desc: "押した点からボタンの中心までの距離(観察元80px)。指の腹(約44px)で隠れず、親指を少し滑らせれば届く70〜90pxが目安。110pxを超えると指が届く前に迷う。",
    },
    {
      key: "spread",
      label: "spread(ボタンどうしの角度 deg)",
      min: 25,
      max: 75,
      step: 1,
      default: 45,
      desc: "隣り合うボタンの中心がなす角(観察元45deg＝π/4)。radius 80px・48pxのボタンなら35deg未満で重なり、70degを超えると3つで140degに開いて扇ではなく指を囲む輪に見える。",
    },
    {
      key: "stagger",
      label: "stagger(ボタン1つあたりの遅れ ms)",
      min: 0,
      max: 120,
      step: 5,
      default: 40,
      desc: "i 番目のボタンの出現を i × stagger 遅らせる(観察元40ms)。30〜60msで「ぽんぽんぽん」と順に開く。0 だと一度に出て、100msを超えると最後のボタンが出る前に指が動き出す。",
    },
  ],
  promptTemplate: `画像カードの一覧に long-press menu(押した指のまわりに丸いボタンが扇形に開く長押しメニュー)を実装してください。

- きっかけ: カードへの pointerdown から {{hold}}ms 押し続けるとメニューを開く(その間にポインタが10px以上動くか、離したら取り消す)。開いたあとは指(ポインタ)を離さずにボタンの上へ滑らせると、そのボタンが「指されている」状態になり、その上で離すと実行して閉じる。ボタン以外で離したらメニューは開いたまま残し、ボタンのタップ・クリックでも実行できる。暗幕への pointerdown か Escape で閉じる。開いた瞬間に navigator.vibrate(10) があれば鳴らす。デモでは2.5秒何も操作しないと、5枚目を開く→ボタンを順に指す→Save で確定、を繰り返す
- 開くと、全面に rgba(0,0,0,0.55) の暗幕を 0.2s cubic-bezier(0.16, 1, 0.3, 1) でフェードインし、押したカードだけを暗幕より上(z-index)に出す
- カードは transform: scale(1.04) rotate(-2deg) にし、none から 0.32s のばねで浮かせる。ばねは CSS の linear() で書く: linear(0, 0.043, 0.15, 0.291, 0.444, 0.593, 0.727, 0.84, 0.929, 0.995, 1.041, 1.068, 1.081, 1.083, 1.078, 1.068, 1.056, 1.043, 1.031, 1.02, 1.011, 1.004, 0.999, 0.996, 0.994, 0.993, 0.993, 0.994, 0.995, 0.996, 0.997, 0.998, 1)(1.083まで行き過ぎて戻る)
- ボタンは直径48pxの丸を3つ。配置は JS で計算する: 押した点 (x, y) から舞台(画面)の中心へ向く角度 base = atan2(中心y − y, 中心x − x) を真ん中にし、i 番目を角度 base + (i − (個数−1)/2) × {{spread}}deg の方向へ {{radius}}px 離した点に中心を置く。中心は舞台の端から30px以内に入らないよう x・y それぞれを丸め込む(端のカードでも外に出ない)
- ボタンの出現: opacity 0・scale(0.4) から、カードと同じ 0.32s のばねで、i 番目に animation-delay: i × {{stagger}}ms を付けて開く。fill-mode は backwards にする(both にすると終わったあとも transform を握り続け、指したときの拡大が効かない)
- 指されている判定は、開いている間だけ window の pointermove で document.elementFromPoint(clientX, clientY) から最寄りのボタンを引く。指されたボタンは scale(1.18) に 0.2s cubic-bezier(0.16, 1, 0.3, 1) の transition で膨らませ、ボタンの名前(Save to Folio など)を文字でも出す
- 押したカードには setPointerCapture を掛け、touch-action: none・contextmenu の preventDefault・-webkit-touch-callout: none・user-select: none で、OS の長押しメニュー・文字選択・画像の保存が出ないようにする
- 動かすのは transform と opacity だけ。ボタンの位置は left / top で開いたときに1回決め、毎フレーム書き換えない
- prefers-reduced-motion 時は、カードの浮き・傾きとばねの出現を止め、暗幕とボタンはその場に出す。押したカードは枠線で、指されたボタンは拡大ではなく枠線で示す`,
  ngExample: {
    say: "「Pinterestみたいに長押しでメニューが出るようにして」",
    why: "長押しでカードの下に縦のリスト(ドロップダウン)が出る実装や、ブラウザ標準の contextmenu を上書きしただけの右クリックメニューが返ってくる。指のまわりに出す・画面の中心へ向けて開く・離さず滑らせて選ぶ、のどれも伝わらないので、端のカードではボタンが画面の外に切れ、選ぶのに一度指を離して押し直す二度手間になる。長押しの時間と取り消しの距離も決まらず、スクロールの途中で開いてしまう。",
  },
  okExample: {
    say: "「long-press menu を。450ms の長押し(10px動いたら取消)で開き、暗幕 rgba(0,0,0,.55) を0.2sで敷いて、押したカードだけ scale 1.04・rotate −2deg に0.32sのばねで浮かせる。押した点から画面中心へ向く角度を真ん中に、48pxの丸ボタン3つを45degおき・80px離して置き(端から30px以内は丸め込む)、40msずつ遅らせて scale 0.4 から開く。指を離さず滑らせて elementFromPoint で指したボタンを1.18倍に、その上で離したら実行。reduced-motion は浮き・ばね無しで枠線だけ」",
    why: "開く条件(時間と取消の距離)・暗幕とカードの浮き方・ボタンの並べ方(中心へ向ける角度・間隔・距離・端の逃がし方)・出方の遅れ・滑らせて選ぶ判定まで数値で揃っている。「画面の中心へ向けて開く」の一言で、端のカードでもメニューが切れない。",
  },
  vocab: [
    {
      term: "long press(長押し)",
      desc: "押したまま一定時間待つ操作。タップ・スクロールと区別するため、待ち時間(400〜550ms)と、その間に動いてよい距離(10px前後)を決めて判定する。",
    },
    {
      term: "radial menu / pie menu",
      desc: "項目を一列ではなく、中心のまわりに円(扇)状に並べるメニュー。どの項目も中心から同じ距離なので、指やマウスの移動量が揃い、方向だけで選べる。",
    },
    {
      term: "press-drag-release(押して滑らせて離す)",
      desc: "開く操作と選ぶ操作を1回の押下でつなぐ選び方。メニューを開いた指を離さずに項目の上へ動かし、離した位置で確定する。マーキングメニューとも呼ばれる。",
    },
    {
      term: "atan2",
      desc: "2点の差 (dy, dx) から向きの角度を返す関数。押した点から画面中心への角度を出し、扇の真ん中をそちらへ向けるのに使う。",
    },
    {
      term: "linear() イージング",
      desc: "CSS の easing 関数。通過点を並べた数列で任意のカーブを書けるので、1を超えて戻るばね(spring)を JS なしで表せる。",
    },
  ],
  titleAct: { act: "stagger-grid", map: { stagger: "stagger*0.001", duration: 0.32, direction: 0 } },
  aliases: ["ぽんぽん", "ふわっと浮く", "長押しで出るボタン", "指のまわりにメニュー", "ピンタレストの長押し"],
  related: ["jiggle-mode", "speed-dial", "hold-to-confirm", "radial-carousel", "press-feedback"],
};
