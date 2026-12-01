import type { MotionEntry } from "@/lib/types";

export const segmentSpinner: MotionEntry = {
  slug: "segment-spinner",
  category: "loading",
  nameJa: "セグメントスピナー（一片ずつ灯って一周）",
  nameEn: "segmented spinner / spoke spinner / sequential segment loader",
  lede: "輪に並べた小さな札（スポーク）を、決まった間隔で1枚ずつ順に灯して一周させる待ち表現。弧が滑らかに回るリングスピナーと違い、コマで進むので「1つずつ片付けている」手触りが出る。全部そろったら一斉に消して最初から積む build と、灯った札が尾を引いて薄れる trail（iOS 型）の2つの型がある。",
  params: [
    {
      key: "segments",
      label: "segments(輪に並べる札の数)",
      min: 8,
      max: 20,
      step: 1,
      default: 14,
      desc: "輪を何等分するか(観察元は14枠)。8〜12だと1枚ずつの歩みがはっきり見え、14〜16で輪として読める。20を超えると札が細く、滑らかなリングスピナーに近づく。",
    },
    {
      key: "step",
      label: "step(1枚灯るごとの間隔 s)",
      min: 0.08,
      max: 0.4,
      step: 0.01,
      default: 0.2,
      desc: "次の札が灯るまでの時間で、1枚の灯り方(ease-out)もこの長さ(観察元0.2s)。周期は build で(枚数+2)×step、trail で 枚数×step。0.1s 以下はちらつき、0.3s 超は止まりかけに見える。",
    },
    {
      key: "spin",
      label: "spin(輪全体の1回転 s・0で回さない)",
      min: 0,
      max: 24,
      step: 1,
      default: 12,
      desc: "灯り方とは別に、輪ごと linear で回す速さ(観察元12s)。8〜16sの遅い回転を重ねると、輪が閉じて一斉に消える瞬間にも「止まっていない」ことが伝わる。0で回さない。",
    },
    {
      key: "mode",
      label: "mode(灯し方の型)",
      min: 0,
      max: 1,
      step: 1,
      default: 0,
      options: ["build", "trail"],
      desc: "build は起点の1枚を残して時計回りに1枚ずつ足し、そろったら全員で消えて最初から(観察元)。trail は全札を薄く置き、濃い1枚が回って後ろが linear で薄れる(iOS の活動インジケータ型)。build は進み具合、trail は終わりの無い待ちに向く。",
    },
  ],
  promptTemplate: `読み込み中の画面に segmented spinner(輪に並べた札を1枚ずつ順に灯して一周させるローダー)を実装してください。

- きっかけ: 表示した瞬間から自動で始まり、操作なしで無限に繰り返す。「Load again」ボタンの click(タッチはタップ)で札のアニメーションを cancel し、1枚目から流し直す。読み込みが終わったら要素ごと外す
- 輪は SVG で描き、角丸の小さな札 {{segments}} 枚を円周上に等間隔(360 / {{segments}} deg ずつ)に置く。札の長辺は半径方向に向け、隣と重ならないよう短辺は円周の割り当ての 0.8 倍以下にする
- 札の並びは 9時の位置を起点(k=0)に時計回り。灯し方は {{mode}}:
  - build の場合: 周期 T = ({{segments}} + 2) × {{step}}s。起点の札は常に灯したまま(印を1つ付ける)。札 k(1〜{{segments}}−1)は opacity を 0 → k/({{segments}}+2) まで 0 → (k+1)/({{segments}}+2) で 1 → 0.94 まで 1 → 1.0 で 0。各区間 ease-out
  - trail の場合: 周期 T = {{segments}} × {{step}}s。各札は opacity 1 → 0.15 を T かけて linear で薄くし、札 k の delay を (k − {{segments}}) × {{step}}s(負の値)にして、濃い1枚が時計回りに進むように見せる
- 札の数で keyframe の位置が変わるので、CSS @keyframes ではなく札ごとに WAAPI(element.animate)で書く。WAAPI の easing オプションは反復全体に掛かるので、ease-out は各キーフレームに書く
- それとは別に、輪全体の g を {{spin}}s で rotate(360deg) linear infinite に回す(0 のときは回さない)
- 輪の下に「Loading the index」と添え、末尾の3点を 1.6s の step-end で 1つ→2つ→3つと足す
- 動かすのは opacity と transform だけにし、レイアウトを変化させない
- prefers-reduced-motion 時は輪を回さず、札を全部灯した静止の輪と、3点を並べた文を表示する`,
  ngExample: {
    say: "「くるくる回るローディングアイコンを付けて」",
    why: "border の一部に色を付けた円を回すだけのリングスピナーが返ってくる。札の数・灯る間隔・一周したあとどう消えるかが何も決まらないので、コマ送りで1枚ずつ進む手触りも、輪が閉じた瞬間の区切りも出ない。",
  },
  okExample: {
    say: "「segmented spinner を build で。14枚の札を9時起点で時計回りに0.2sごとに1枚ずつ ease-out で灯し、周期3.2sの94%で全員を消して最初から。輪ごと12sで linear に回す」",
    why: "札の数・1枚ごとの間隔・そろったあとの消し方・輪の回転が数値で揃っている。周期が (14+2)×0.2s と式で決まるので、枚数を変えても歩みの速さが保たれる。",
  },
  vocab: [
    {
      term: "segment / spoke(札・スポーク)",
      desc: "輪を等分して置く1つ1つの部品。棒なら spoke、カードなら segment と呼ぶことが多い。数が少ないほど1歩ずつの進みが目に見える。",
    },
    {
      term: "build-up(積み上げ型)",
      desc: "灯った札を残したまま次を足していき、輪が閉じたら一斉に消す型。進み具合を数えているように見える。",
    },
    {
      term: "trail / tail(尾を引く型)",
      desc: "いちばん濃い札が回り、通った札が少しずつ薄れて尾になる型。iOS / macOS の活動インジケータがこれ。負の delay で位相をずらして作る。",
    },
    {
      term: "negative animation-delay(負の遅延)",
      desc: "delay をマイナスにすると、アニメーションが途中から始まる。札ごとに −(n−k)×step を与えると、最初の1フレームから尾がそろって見える。",
    },
  ],
  titleAct: { act: "color-wave", map: { stagger: "step*1000", hold: 300, dim: 0, batch: 1 } },
  aliases: ["くるくる", "パッパッパッ", "ぐるぐるローディング", "iOSのスピナー", "読み込み中の輪"],
  related: ["spinner-ring", "dots-pulse", "circular-progress", "story-progress"],
};
