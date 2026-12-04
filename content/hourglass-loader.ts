import type { MotionEntry } from "@/lib/types";

export const hourglassLoader: MotionEntry = {
  slug: "hourglass-loader",
  category: "loading",
  nameJa: "砂時計（溜めてからくるっと返す）",
  nameEn: "hourglass loader / hourglass spinner / sand timer animation / flipping hourglass",
  lede: "砂時計のアイコンを、周期の大半はじっと止めて砂を落とし、最後の短い区間だけ ease-in-out で 180° ひっくり返す待ち表現。回りっぱなしのスピナーと違い「溜め→返す」の拍があるので、「時間が掛かる処理を待っている」ことが一目で伝わる。",
  params: [
    {
      key: "duration",
      label: "duration(1周期 s)",
      min: 0.8,
      max: 6,
      step: 0.1,
      default: 1.6,
      desc: "止まって砂が落ちる区間と、返す区間を合わせた1周期(観察元1.6s)。1.2〜2sがアイコン用の待ちとして自然。3s を超えると砂の落ちる様子をじっくり見せる「タイマー」寄りになる。",
    },
    {
      key: "hold",
      label: "hold(止めて砂を落とす割合 %)",
      min: 40,
      max: 90,
      step: 5,
      default: 70,
      desc: "周期のうち、回さずに止めておく割合(観察元70%)。残り(100−hold)%で 180° 返す。60〜75%で「溜めて返す」拍がはっきりし、85%以上だと返しが一瞬で跳ねて見え、50%を切ると回り続けるスピナーに近づく。",
    },
  ],
  promptTemplate: `読み込み中の画面に hourglass loader(止めて砂を落とし、最後に 180° ひっくり返す砂時計)を実装してください。

- きっかけ: 表示した瞬間から自動で始まり、操作なしで無限に繰り返す。「Load again」ボタンの click(タッチはタップ)で全アニメーションを cancel し、砂が上に満ちた状態から流し直す。読み込みが終わったら要素ごと外す
- 砂時計は SVG で、上下のふた(横線)と、首でくびれた2つのふくらみを線で描く。砂は上のふくらみの中の多角形、下に積もる山、首から落ちる細い糸の3つ。下の山は上の砂を中心で 180° 回した形にして、返したあとの見た目が周期の頭とぴったり一致するようにする
- 1周期は {{duration}}s。砂時計の外枠(HTML 要素)の rotate を 0〜{{hold}}% は 0deg のまま止め、{{hold}}%〜100% で 0deg → 180deg に ease-in-out で返す。周期の頭で 0deg に戻るが、上下対称なので継ぎ目は見えない
- 止めている 0〜{{hold}}% の間に、上の砂を transform-origin を首側(下端中央)にして scaleY 1 → 0、下の山を transform-origin を底側(下端中央)にして scaleY 0 → 1 に、どちらも linear で動かす。返している間は砂を動かさない
- 落ちる糸は 0〜{{hold}}% の手前まで見せ、返し始める直前に opacity 0 にする。糸の中は stroke-dasharray を流して砂が動いているように見せる
- hold の割合でキーフレームの位置が変わるので、CSS @keyframes ではなく WAAPI(element.animate)で書く。WAAPI の easing オプションは反復全体に掛かるので、ease-in-out / linear は各キーフレームに書く
- 動かすのは transform と opacity だけにし、レイアウトを変化させない
- prefers-reduced-motion 時は回さず、砂が上下に半分ずつ入った静止の砂時計と「Loading the index…」の文だけを表示する`,
  ngExample: {
    say: "「待ち時間に砂時計のアイコンをくるくる回して」",
    why: "アイコンが linear で回り続けるだけのスピナーが返ってくる。止めておく割合と返す速さが決まらないので「溜めて、返す」拍が消え、砂も落ちないので砂時計である意味が無くなる。",
  },
  okExample: {
    say: "「hourglass loader を1.6s周期で。70%までは止めて上の砂を首に向けて scaleY で減らし下の山を積み、残り30%で ease-in-out に180°返す。返す直前に落ちる糸を消す」",
    why: "周期・止める割合・返しのイージング・砂の減り方と消すタイミングが揃っている。上下対称の形なので 180° で周期を切っても継ぎ目が出ないことまで伝わる。",
  },
  vocab: [
    {
      term: "hold / dwell(溜め・静止区間)",
      desc: "キーフレームの前半で値を変えずに止めておく区間。0% と 70% に同じ値を書くと、その間は動かない。動く区間が短いほど拍がはっきりする。",
    },
    {
      term: "half-turn loop(半回転ループ)",
      desc: "上下対称の図形を 180° で周期を切る作り。360° 回さなくても、最終フレームと最初のフレームが同じに見えるので継ぎ目なくループする。",
    },
    {
      term: "transform-origin(変形の基準点)",
      desc: "scale や rotate の中心。上の砂は首側、下の山は底側に置くと、砂が首へ吸い込まれ、底から積もって見える。SVG 要素では transform-box: fill-box と組で使う。",
    },
    {
      term: "ease-in-out(ゆっくり出てゆっくり着く)",
      desc: "動き始めと終わりが遅く、中ほどが速い緩急。返しを重いものがゴロンと回る手触りにする。",
    },
  ],
  titleAct: { act: "prize-wheel", map: { turns: 1, duration: "duration" } },
  aliases: ["くるっ", "クルン", "ひっくり返る砂時計", "砂時計アイコン", "サラサラ"],
  related: ["segment-spinner", "spinner-ring", "topple", "countdown-timer"],
};
