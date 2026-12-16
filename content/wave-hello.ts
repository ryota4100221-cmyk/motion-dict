import type { MotionEntry } from "@/lib/types";

export const waveHello: MotionEntry = {
  slug: "wave-hello",
  category: "ui",
  nameJa: "手を振る挨拶（触れると腕を上げて、2回ふりふり）",
  nameEn: "waving hand / wave hello / hand wave animation",
  lede: "マスコットにカーソルが乗る・タップされると、下ろしていた腕を肩から振り上げ、頭の上で2往復ふって「こんにちは」と挨拶し、また下ろす。人に向けた最初の反応として一番伝わる身ぶりで、肝は回転の中心を腕の付け根(肩)に置くことと、上げ切る前から振り始めて最後は少し下げてから下ろす、という往復の段取り。",
  params: [
    {
      key: "lift",
      label: "lift(振る中心の角度 deg)",
      min: 60,
      max: 160,
      step: 1,
      default: 129,
      desc: "下ろした腕(0°)から、振っている間の中心までの回転量。観察元は129°(112°↔146°の真ん中)。90°前後だと横に差し出す手振りに、150°を超えると頭の真上でバンザイに近づく。",
    },
    {
      key: "amp",
      label: "amp(振り幅の片側 deg)",
      min: 4,
      max: 40,
      step: 1,
      default: 17,
      desc: "中心から左右へ振る角度。観察元は±17°。10°未満は手首だけの小さな会釈に、30°を超えると大きく手を振る「おーい」になる。",
    },
    {
      key: "waves",
      label: "waves(振る回数)",
      min: 1,
      max: 4,
      step: 1,
      default: 2,
      desc: "外側に振り切る回数(観察元は2回)。1回は軽い会釈、2回が「やあ」、3〜4回は呼び止める・見送る手振りに読める。回数を増やすと1回あたりの区間はそのぶん短くなる。",
    },
    {
      key: "duration",
      label: "duration(挨拶1回の長さ s)",
      min: 0.6,
      max: 3,
      step: 0.1,
      default: 1.6,
      desc: "腕を上げ始めてから下ろし終えるまで。観察元は1.6s(1往復あたり約0.45s)。1sを切ると慌ただしい振り方に、2.5sを超えるとゆっくりした見送りになる。",
    },
  ],
  promptTemplate: `マスコット(人物のイラスト)に wave hello(触れると手を振って挨拶する動き)を実装してください。

- きっかけ: マスコット全体を1つの button にし、マウスの pointerenter(pointerType === "mouse" のときだけ)・click/タップ・Enter/Space で挨拶を1回再生する。再生中にもう一度触れたら頭から再生し直す。誰も触れていない間は、最後の挨拶が終わってから4s たつと自分から1回挨拶する(触れたら数え直す)
- 動かすのは振る側の腕だけ。腕は肩から手先へ下ろした線として描き、transform-origin を肩(腕の付け根)に置いて rotate だけで動かす(中心で回すとプロペラになる)
- 回転のキーフレーム(角度は下ろした腕=0° からの量): 0° → {{lift}}−{{amp}}×0.65 → {{lift}}+{{amp}} → {{lift}}−{{amp}} → … と外側(+{{amp}})に {{waves}} 回振り切るまで交互に続け → {{lift}}−{{amp}}×0.65 → 0°
- 各区間の長さは「上げ 9 : 振り1区間 7 : 下ろし 13」の比で {{duration}}s を割る(振りの区間数は {{waves}}×2)。{{waves}}=2 なら 0% / 18% / 32% / 46% / 60% / 74% / 100%
- イージングは各区間ごとに ease-in-out(Web Animations API なら全体の easing ではなく各キーフレームに easing を書く)
- 再生し直すときは前のアニメーションを cancel してから掛け直す。挨拶中だけ状態の文言を「Waving hello」にし、印をアクセントで塗る。aria-live で伝える
- prefers-reduced-motion 時は振らない: 腕を {{lift}}° の位置へ回転なしで切り替えて {{duration}}s 保ち、0° へ戻すだけにする(自分からの挨拶もしない)`,
  ngExample: {
    say: "「キャラにホバーしたら手を振るようにして」",
    why: "腕の要素を中心で rotate(±20deg) と往復させるだけになり、腕がその場でプロペラのように回るか、下ろしたまま揺れて「手を振る」に見えない。上げる・振る・下ろすの段取りも無く、回数も速さも決まらないので軽い会釈なのか呼び止めなのかが伝わらない。",
  },
  okExample: {
    say: "「腕の transform-origin を肩に。0°→118°→146°→112°→146°→118°→0° を 1.6s、区間は 18/32/46/60/74/100%、各区間 ease-in-out。ホバー・タップ・Enter で頭から再生、放置中は4sごとに自分から。reduced-motion は129°で止めて戻すだけ」",
    why: "回転の軸・振り上げる角度・往復の回数と区間・各区間のカーブまで決めたので、上げ切る前から振り始め、最後に一度下げてからすとんと下ろす「やあ」の手振りがそのまま再現される。",
  },
  vocab: [
    {
      term: "transform-origin(回転の中心)",
      desc: "rotate の軸になる点。腕なら肩、ドアなら蝶番に置く。SVG の部品では transform-box と組み合わせて、座標の原点を腕の付け根にしておくと 0 0 で済む。",
    },
    {
      term: "anticipation と follow-through(予備動作と後追い)",
      desc: "動きの前後に付ける小さな逆向きの動き。手を振る挨拶では、振り終えた腕を一度少し下げてから下ろす段が後追いにあたり、止まり方が人の手らしくなる。",
    },
    {
      term: "per-keyframe easing",
      desc: "CSS の animation-timing-function はキーフレームの区間ごとに掛かる。Web Animations API の easing オプションは全体に1本だけ掛かるので、往復ごとに減速させたいときは各キーフレームに easing を書く。",
    },
    {
      term: "restartable animation(頭から再生し直す)",
      desc: "同じ演出を連続で起こすとき、前のアニメーションを cancel(CSS ならクラスを外して reflow してから付け直す)して最初から掛け直すこと。付けっぱなしのクラスでは2回目が再生されない。",
    },
  ],
  titleAct: { act: "pendulum-swing", map: { angle: "amp", period: "duration", pivot: 0, damping: 85 } },
  aliases: ["ふりふり", "バイバイ", "やっほー", "手を振る", "こんにちは"],
  related: ["peek-a-boo", "patrol-walk", "pendulum-swing", "eyes-follow-cursor"],
};
