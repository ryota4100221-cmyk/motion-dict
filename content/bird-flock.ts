import type { MotionEntry } from "@/lib/types";

export const birdFlock: MotionEntry = {
  slug: "bird-flock",
  category: "ui",
  nameJa: "鳥の群れ（空を押すと、V字に並んで羽ばたき飛び去る）",
  nameEn: "flying birds / bird flock animation / V formation",
  lede: "空(背景)を押した地点から、数羽の鳥がV字に並んで羽ばたきながら斜め上へ飛び去る。触った場所に小さな命が返ってくる、背景を「遊べる景色」に変えるための定番の仕掛けで、肝は翼の弧を根元を軸に上下へ裏返すだけの羽ばたきと、群れ全体を1本のカーブでゆっくり運ぶことの2層に分けること。",
  params: [
    {
      key: "count",
      label: "count(群れの羽数)",
      min: 1,
      max: 9,
      step: 1,
      default: 5,
      desc: "1回に飛ぶ鳥の数。観察元は1〜7羽をランダム。3〜7羽でV字が読める。1羽は迷い鳥、9羽を超えると渡りの大群になり背景の主張が強くなる。",
    },
    {
      key: "spacing",
      label: "spacing(V字の間隔 px)",
      min: 16,
      max: 60,
      step: 1,
      default: 36,
      desc: "後ろの列へ下がる量。上下の開きはその0.56倍。幅32pxの鳥で30〜40pxが自然(観察元は幅14pxの鳥で16px)。詰めすぎると1つの塊、開きすぎると別々の鳥に見える。",
    },
    {
      key: "flap",
      label: "flap(羽ばたき片道 s)",
      min: 0.15,
      max: 1,
      step: 0.01,
      default: 0.38,
      desc: "翼が上から下へ(または戻る)片道の時間。観察元は0.38s。0.25sを切ると虫や小鳥のせわしなさに、0.6sを超えると鷺や鷹の大きな鳥のゆったりした羽ばたきになる。",
    },
    {
      key: "flight",
      label: "flight(飛び去る時間 s)",
      min: 2,
      max: 12,
      step: 0.1,
      default: 7,
      desc: "押した地点から左上へ780px・上へ180px進んで消えるまで。観察元は7s。4sを切ると逃げる鳥、10sを超えると漂う雲のように遅く、押した手応えが薄れる。",
    },
  ],
  promptTemplate: `ページの背景(空)に flying birds(押した地点から鳥の群れがV字で飛び去る演出)を実装してください。

- きっかけ: 空の面(全面の button)の click で、押した座標(要素内の相対座標)に群れを1つ生む。タッチ端末ではタップで同じ。キーボード(Enter / Space・座標なし)は空の右寄り中央(幅75%・高さ45%)から放つ。連打すると群れが重なって飛び、同時に空にいる群れは6つまで(古いものから消す)。放っておかれたら最後に放ってから3.2sおきに、空の決まった3地点から順に自分で放つ
- 鳥は1羽ずつ SVG の path「M-7,0 q3.5,-4.2 7,0 q3.5,-4.2 7,0」(二つの弧＝M字の翼)を viewBox -7.5 -3 15 6・幅32pxで描く。stroke だけで塗らない(stroke-width 1.1・round)
- 群れは {{count}} 羽。a 番目(0始まり)を、列 l = ceil(a/2)・左右 h = a が奇数なら -1／偶数なら +1 として、先頭からの位置 x = l × {{spacing}}px(進行方向の後ろ＝右)、y = h × l × {{spacing}}px × 0.56 に置き、x・y それぞれ ±{{spacing}}×0.18px のゆらぎを足す(V字)。1羽ずつ scale 0.8〜1.3 をランダムに掛ける
- 羽ばたき: 翼の path に transform-box: fill-box; transform-origin: 50% 100%(弧の根元の線)を指定し、@keyframes で transform: scaleY(1) → scaleY(-0.55) を {{flap}}s・ease-in-out・infinite・alternate で往復。1羽ずつ animation-delay を 0〜-0.4s ずらす(揃えない)
- 飛行: 群れの入れ物(幅0・高さ0を押した地点に置く)に @keyframes 0% { transform: translate(0,0); opacity: 0 } 8%, 82% { opacity: 1 } 100% { transform: translate(-780px, -180px); opacity: 0 } を {{flight}}s・cubic-bezier(0.35, 0.1, 0.6, 1)・forwards で掛ける。transform は 0% と 100% にだけ書き、全体を1本のカーブで運ぶ
- 群れの値(羽数・間隔・羽ばたき・飛行時間)は放った瞬間に焼き込み、後から値を変えても飛んでいる群れは変えない。飛行の animationend で DOM から外す(羽ばたきは infinite なので終わりの判定に使わない)。空は overflow: hidden で、外へ出た鳥は見せない
- 動かすのは transform と opacity だけ。群れのランダムは群れの id から作る擬似乱数にして、再描画で並びが変わらないようにする
- 空に群れがいる間だけ点く印と、羽数を伝える文言(5 birds in the sky)を aria-live で添える
- prefers-reduced-motion 時は飛ばさず羽ばたかせず、押した地点にV字の群れ(翼は上の弧)を opacity だけで 1.6s 出して消す(0→1 を20%まで・70%から→0)。自動で放つのも止める`,
  ngExample: {
    say: "「背景をクリックしたら鳥が飛んでいくようにして」",
    why: "鳥が1羽の画像で、クリック地点から真上へ直線で一定速度に動いて終わりがち。羽ばたきは画像の差し替え(コマ送り)か、鳥全体を上下にゆらすだけになり、並び方も決まらないので群れに見えない。飛んだ要素が DOM に残り続けることも多い。",
  },
  okExample: {
    say: "「押した地点に5羽をV字(後ろへ36px・上下へその0.56倍)で置く。翼はM字の弧を根元を軸に scaleY 1↔-0.55 で 0.38s alternate、1羽ずつ位相をずらす。群れは translate(-780px,-180px) を 7s・cubic-bezier(.35,.1,.6,1)、opacity は8%で出て82%から消す。終わったら外す。reduced-motion は静止で1.6s」",
    why: "羽ばたき(翼の裏返し)と飛行(群れの運搬)を別の層に分け、並び方・周期・軌道・カーブを数値で決めたので、てんでに羽ばたく小さな群れが加速しながら遠ざかる景色がそのまま再現される。",
  },
  vocab: [
    {
      term: "V formation(V字編隊)",
      desc: "渡り鳥が先頭の後ろへ左右交互に下がって並ぶ隊形。a 番目を ceil(a/2) 列目・左右交互に置くだけで作れ、1〜2羽でも破綻しない。",
    },
    {
      term: "transform-box: fill-box",
      desc: "SVG の要素で transform-origin の % を、その図形自身の外接矩形に対して測らせる指定。既定(view-box)だと原点が SVG 全体の左上になり、翼が根元で裏返らない。",
    },
    {
      term: "animation-direction: alternate",
      desc: "反復ごとに再生方向を往復させる指定。from→to の2コマだけで羽ばたきの上げ下げが滑らかにつながり、イージングも往路・復路の両方に掛かる。",
    },
    {
      term: "二層アニメーション(nested transforms)",
      desc: "入れ物に移動、中身に局所の動き(羽ばたき・回転)を別々に掛ける組み立て。1つの transform に混ぜずに済み、周期の違う動きを独立に調整できる。",
    },
  ],
  titleAct: { act: "motion-path", map: { duration: "flight*0.2", stagger: 0.06, curve: 40 } },
  aliases: ["ぱたぱた", "ばさばさ", "鳥が飛ぶ", "渡り鳥", "群れ"],
  related: ["ripple-tap", "motion-path", "floating-reactions", "wave-hello", "ambient-float"],
};
