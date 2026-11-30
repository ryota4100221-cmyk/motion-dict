import type { MotionEntry } from "@/lib/types";

export const topple: MotionEntry = {
  slug: "topple",
  category: "ui",
  nameJa: "倒れる（ぐらついてから横倒し）",
  nameEn: "topple / tip-over animation / fall over",
  lede: "立っている要素が一度後ろへぐらつき、前へ持ち直しかけてから、底の角を軸にゆっくり横倒しになる。ただ回すだけだと「回った」にしか見えないが、倒れる前のぐらつきと、底の角を回転の軸に置くことの2つで「重さのある物が倒れた」と読める。負け・中断・品切れなど、終わった状態を一目で伝える。",
  params: [
    {
      key: "teeter",
      label: "teeter(倒れる前のぐらつき deg)",
      min: 0,
      max: 14,
      step: 1,
      default: 6,
      desc: "後ろへ −teeter°、前へ +teeter × 5/6° と1往復ぐらつく(出典は −6°→+5°)。4〜8°で「こらえて、負けた」に見え、0だと溜めが無くただ回る。12°超はぐらつき自体が転倒に見える。",
    },
    {
      key: "angle",
      label: "angle(倒れきった角度 deg)",
      min: 60,
      max: 90,
      step: 1,
      default: 90,
      desc: "最後に寝る角度。角の立った箱・本は90°で床に平らに着く。出典の駒は頭が丸く84°で頭が床に触れる。形に合わせ、端が床から浮かない角度にする。",
    },
    {
      key: "duration",
      label: "duration(ぐらつきから倒れきるまで s)",
      min: 0.8,
      max: 3,
      step: 0.1,
      default: 1.6,
      desc: "キーフレーム全体の長さ(出典1.6s)。ぐらつきが前35%、倒れが残り65%。1.2〜2sで重さが出る。0.8sだと軽い物がはじかれたよう、2.5s超はスローモーションに見える。",
    },
    {
      key: "pause",
      label: "pause(倒れ始めるまでの間 s)",
      min: 0,
      max: 1.2,
      step: 0.05,
      default: 0.4,
      desc: "きっかけから最初のぐらつきまでの待ち(出典0.4s)。0.3〜0.5sの「一瞬こらえる」間があると、きっかけと倒れの因果が読める。0だと押された瞬間に倒れ、1s超はきっかけとつながらない。",
    },
  ],
  promptTemplate: `本棚に立った本(背表紙5冊・右端の1冊が主役)に topple(ぐらついてから底の角を軸に横倒しになる)を実装してください。

- きっかけ: 表示から自動で始まり、以後ずっと繰り返す。1周＝待ち {{pause}}s → ぐらついて倒れる {{duration}}s → 寝たまま1.4s → 0.5s ease-out で起き上がる → 立ったまま1.0s。「Knock over」ボタンの click(タッチはタップ)で今の周を cancel し、立った状態から1周目をやり直す
- 主役の本は棚板の上に立て、右側に本の高さ以上の空きを取る(倒れた先)。主役の背にだけライムの小さな印
- transform-origin は主役の右下の角(100% 100%)に固定する
- キーフレーム(全体 {{duration}}s、delay {{pause}}s、fill: forwards):
  - 0%: rotate(0deg)
  - 20%: 後ろへ −{{teeter}}deg。後ろへ傾くときは左下の角が軸なので translateX(−本の幅 px) rotate(−{{teeter}}deg) translateX(本の幅 px) と書く(右下軸のまま回すと左下の角が棚板にめり込む)
  - 35%: 前へ rotate({{teeter}} × 5/6 deg)
  - 100%: rotate({{angle}}deg)(棚板の右へ横倒し)
  - すべてのキーフレームを translateX() rotate() translateX() の同じ並びで書き、補間が崩れないようにする
- 緩急は区間ごとに cubic-bezier(0.6, 0, 0.3, 1)(CSS の animation-timing-function と同じ掛かり方。WAAPI なら options ではなく各キーフレームに easing を書く)
- left/top や width ではなく transform だけで動かす(リフローさせない)
- prefers-reduced-motion 時は自動では動かさず、ボタンで「立つ／倒れた」の2状態を回転の途中を見せずに即座に切り替える`,
  ngExample: {
    say: "「負けたときにキャラが倒れるアニメーションを付けて」",
    why: "中心を軸に rotate(90deg) をかけるだけの実装が返ってくる。要素がその場でくるっと回って宙に浮き、床に倒れたように見えない。倒れる前のぐらつきも無いので、押されたのか勝手に回ったのかが読めない。",
  },
  okExample: {
    say: "「toppleを。右下の角を軸に、1.6sで 0→−6°(20%)→+5°(35%)→90°(100%)。後ろへのぐらつきだけ左下の角が軸。各区間 cubic-bezier(0.6,0,0.3,1)、0.4s 待ってから」",
    why: "回転の軸(底の角)・倒れる前の溜め(−6°→+5°)・倒れきる角度が揃っている。軸が床に着いているので、倒れた後も物が床に寝たまま浮かない。",
  },
  vocab: [
    {
      term: "pivot corner(軸になる角)",
      desc: "倒れる側の底の角。transform-origin をここに置くと、回っても角が床から離れず「倒れた」に見える。中心で回すと宙で回転する。",
    },
    {
      term: "teeter(ぐらつき)",
      desc: "倒れる前に前後へ小さく揺れること。後ろへの揺れは反対側の角が軸になる。溜めとして働き、倒れの重さと因果を伝える。",
    },
    {
      term: "anticipation(予備動作)",
      desc: "本動作と逆向きに一度動く準備の動き。ここでは後ろへの −6° が、前への転倒を大きく見せる。",
    },
    {
      term: "rest angle(静止角)",
      desc: "倒れきって止まる角度。箱なら90°、丸い頭の駒なら頭が床に触れる手前(出典は84°)。形が床に接する角度で止めないと宙に浮く。",
    },
  ],
  titleAct: { act: "pendulum-swing", map: { angle: "teeter*2", period: "duration", pivot: 40 } },
  aliases: ["ぐらっ", "バタン", "パタッ", "横倒し", "ばたんきゅー"],
  related: ["pendulum-swing", "knock-on-nudge", "jello-wobble", "squash-stretch"],
};
