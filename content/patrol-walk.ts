import type { MotionEntry } from "@/lib/types";

export const patrolWalk: MotionEntry = {
  slug: "patrol-walk",
  category: "ui",
  nameJa: "行ったり来たり（端まで歩いて、くるりと向きを変える）",
  nameEn: "patrol walk / pacing character / walk back and forth",
  lede: "帯や床の線の上を、キャラクターが一定の速さで端まで歩き、そこで向きを反転して戻ってくる。マスコットに「この場所に住んでいる」気配を持たせる定番で、肝は横移動を等速にすること・折り返しで scaleX を 1→−1 へ潰して振り向かせること・歩いている間ずっと足元を支点に小さく弾ませることの3つ。",
  params: [
    {
      key: "speed",
      label: "speed(歩く速さ px/s)",
      min: 40,
      max: 360,
      step: 4,
      default: 128,
      desc: "端から端へ移動する速さ。観察元は幅1440pxの画面で 1296px を10.1sで歩く＝約128px/s。80px/s を切るとのんびり散歩、240px/s を超えると小走りに見え、弾み(step)と足並みが合わなくなる。",
    },
    {
      key: "turn",
      label: "turn(振り向く時間 s)",
      min: 0,
      max: 2,
      step: 0.04,
      default: 0.88,
      desc: "端で立ち止まり、scaleX を 1→−1 へ潰して向きを変える時間。観察元は0.88s(周期22sの4%)。0にすると一瞬で裏返る(パラパラ漫画のキャラ向き)。1.5sを超えると端で間が空きすぎて止まったように見える。",
    },
    {
      key: "step",
      label: "step(一歩の周期 s)",
      min: 0.3,
      max: 1.2,
      step: 0.05,
      default: 0.6,
      desc: "足元を支点に弾んで傾く1サイクル(2歩ぶん)。観察元は0.6s。速さに対して短すぎるとせかせか、長すぎると滑って見える。目安は speed 128px/s で0.5〜0.7s。",
    },
    {
      key: "lift",
      label: "lift(弾む高さ px)",
      min: 0,
      max: 12,
      step: 1,
      default: 4,
      desc: "一歩ごとに浮く高さ(2歩目はこの0.75倍)。観察元は高さ96pxのキャラで4px・3px。0にすると傾きだけになり、キャラの1割(10px)を超えるとスキップや跳ねに見える。",
    },
  ],
  promptTemplate: `帯(マーキーの下の余白など)の下端に、patrol walk(端まで歩いて向きを変え、また戻ってくるキャラクター)を実装してください。

- きっかけ: 操作は要らない。ページを表示した時点から自動で歩き始め、往復をずっと繰り返す(infinite)。ホバー・クリック・タッチで止めたり変えたりしない(タッチ端末でも同じ)。帯の幅が変わったら(resize)、歩く距離を測り直してアニメーションを作り直す
- 構成: 帯を position: relative; overflow: hidden にし、キャラクター(幅72px・右向きの絵)を「歩く箱」と「弾む絵」の二重の要素にして帯の左下(bottom: 0)に置く。箱は横移動と向き、絵は弾みだけを受け持つ(transform を1つの要素で兼ねない)
- 歩く距離 D = 帯の内幅 − キャラの幅(px)。片道の時間 W = D ÷ {{speed}} 秒、1周 T = 2 × (W + {{turn}}) 秒
- 歩く箱: Web Animations API で duration T・iterations Infinity・easing linear。キーフレームは offset で置く(transform-origin は中心のまま)
  - 0: translateX(0) scaleX(1)
  - W ÷ T: translateX(D px) scaleX(1)(右端に着く)
  - 0.5: translateX(D px) scaleX(-1)(その場で {{turn}}s かけて左向きに振り向く)
  - 0.5 + W ÷ T: translateX(0) scaleX(-1)(左端に戻る)
  - 1: translateX(0) scaleX(1)(また右を向く)
  - 各区間は linear(等速で歩き、振り向きは途中で幅0を通って潰れるように裏返る)。turn が0なら同じ offset が並び、一瞬で裏返る
- 弾む絵: transform-origin: 50% 100%(足元)で {{step}}s・ease-in-out・infinite の @keyframes。0%/100% translateY(0) rotate(-1.5deg) → 25% translateY(-{{lift}}px) rotate(1.5deg) → 50% translateY(0) rotate(-1deg) → 75% translateY(-{{lift}}×0.75 px) rotate(2deg)。振り向いている間も止めない
- 動かすのは transform だけ(left や margin を動かさない)。歩く箱に will-change: transform。キャラクターは装飾なので aria-hidden にする
- prefers-reduced-motion 時は両方のアニメーションを付けず、キャラクターを左端で右向きのまま静止させる`,
  ngExample: {
    say: "「フッターの帯の上を猫がテクテク行ったり来たりするアニメを入れて」",
    why: "「テクテク」が数値にならず、left を 0→100% へ ease-in-out で alternate させるだけになりがち。端で減速して止まりかけるので歩いているより振り子に見え、向きも変わらないので戻りは後ろ向きに滑って帰る。足元の弾みも無く、絵が板のまま平行移動するだけになる。",
  },
  okExample: {
    say: "「帯の内幅−キャラ幅を D として、箱を WAAPI で linear に translateX(0→D)、端で0.88sかけて scaleX(1→−1)、また D→0、0.88sで戻す。速さ128px/s。中の絵は足元を支点に0.6sで -4px・±1.5deg 弾ませる。reduced-motion は左端で静止」",
    why: "等速の移動・端での振り向きの時間と潰れ方・足元の弾みの周期と高さを分けて数値で決めたので、端まで歩いてくるりと振り向き、また戻ってくる「見回り」の動きがそのまま再現される。",
  },
  vocab: [
    {
      term: "patrol(見回り)",
      desc: "ゲームの敵キャラが決まった区間を往復する動きの呼び名。Web ではマスコットが帯や床を行き来する演出をこう呼ぶ。端で必ず向きを変えるのが「滑る往復」との違い。",
    },
    {
      term: "scaleX(-1)(左右反転)",
      desc: "横方向だけ −1 倍して絵を裏返す。左向きの絵を別に用意せずに振り向かせられる。1→−1 を時間をかけて補間すると、途中で幅0を通って紙が裏返るように振り向く。",
    },
    {
      term: "linear(等速)",
      desc: "速さが一定のイージング。歩く・流れるなど持続する移動に使う。ease-in-out にすると端で減速して止まりかけ、歩くより振り子に見える。",
    },
    {
      term: "transform-origin: bottom(足元の支点)",
      desc: "回転や拡大の中心を要素の下端に置く。弾みの傾きが足元を軸に起きるので、地面に立ったまま体を揺らして歩いて見える。",
    },
  ],
  titleAct: { act: "hover-wave", map: { duration: "step", height: "lift", delay: 0.06 } },
  aliases: ["テクテク", "とことこ", "うろうろ", "見回り", "往復して振り向く"],
  related: ["peek-a-boo", "sprite-sheet", "dvd-bounce", "sleeping-zzz"],
};
