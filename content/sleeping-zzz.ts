import type { MotionEntry } from "@/lib/types";

export const sleepingZzz: MotionEntry = {
  slug: "sleeping-zzz",
  category: "ui",
  nameJa: "居眠りのZzz（放っておくと眠って、Zが浮かぶ）",
  nameEn: "sleeping Zzz / snoring Z's / idle sleep animation",
  lede: "しばらく操作が無いとキャラやアイコンが眠り、斜め上へZが1つずつ浮かんでは消える。「離席中」「待機中」を文字なしで伝える定番の記号で、肝はZを同じ周期のまま時間差で出して常に1〜2個だけ見せることと、触れた瞬間に起こすこと。",
  params: [
    {
      key: "idle",
      label: "idle(眠るまでの無操作 s)",
      min: 1,
      max: 15,
      step: 0.5,
      default: 5,
      desc: "最後の操作から何秒で眠るか。観察元は5s。3s未満は読んでいる途中で寝てしまい、10sを超えると眠る姿にまず気付かれない。",
    },
    {
      key: "cycle",
      label: "cycle(Z 1つの周期 s)",
      min: 1.5,
      max: 6,
      step: 0.1,
      default: 3,
      desc: "1つのZが現れて浮かび、消えるまで。観察元は3s。2sを切るとせわしなく息が荒い感じに、4sを超えると深く眠り込んだ間延びになる。",
    },
    {
      key: "rise",
      label: "rise(浮かぶ高さ px)",
      min: 10,
      max: 80,
      step: 1,
      default: 34,
      desc: "1周期でZが上へ進む量。横へはその0.6倍だけ右へ流れる(観察元は12pxの字で上20px・右12px)。字の大きさの1.2〜2倍が目安で、大きすぎるとZが吹き飛ばされて見える。",
    },
    {
      key: "count",
      label: "count(Z の数)",
      min: 2,
      max: 5,
      step: 1,
      default: 3,
      desc: "同時に回すZの数。時間差は周期÷数で自動で決まる。3つが「Zzz」の字面どおりで、2つは寂しく、5つは湯気のように連なって眠りの記号に読めなくなる。",
    },
  ],
  promptTemplate: `アバター(マスコット)に sleeping Zzz(無操作で眠り、Zが浮かぶ演出)を実装してください。

- きっかけ: ページ全体の pointermove・pointerdown・keydown・wheel を「操作」とし、最後の操作から {{idle}}s たつとアバターを眠らせる。眠っている間に次の操作が1つでもあれば即座に起こす(フェードなし)。タッチ端末ではタップで起き、指を離して {{idle}}s 置くとまた眠る。眠っている間はずっとZが繰り返される
- 経過時間は requestAnimationFrame の time で測り、イベント側では「操作があった」印を立てるだけにする(setTimeout を操作ごとに張り直さない)
- 眠ったら目を閉じ(●→‿)、アバター本体を transform: scale(1 ↔ 1.05) で 2.4s・ease-in-out・alternate・infinite でゆっくり呼吸させる
- Z はアバターの右上に {{count}} 個、同じ位置に重ねて絶対配置する。i 番目(0始まり)の font-size は 21px × (1 + i/6)、font-style: italic
- 各Zに同じ @keyframes を {{cycle}}s・infinite で掛け、animation-delay を i × {{cycle}}s ÷ {{count}} にずらす(常に1〜2個だけ見える)
- @keyframes: 0% { opacity: 0; transform: none } 25% { opacity: 0.9 } 100% { opacity: 0; transform: translate(右へ {{rise}}×0.6 px, 上へ {{rise}}px) }。transform は 25% に書かず、0%→100% を一続きで補間させる
- animation-timing-function は cubic-bezier(0.2, 0.7, 0.1, 1)(各キーフレーム区間に掛かる＝出てすぐ浮き、上で減速して溶ける)
- Z の要素は眠っている間だけ DOM に出し、眠るたびに1つ目から頭出しする。opacity と transform だけで動かす
- 状態の文言(Awake / Dozing)と在席の印(起きている間だけ塗る)を添え、スクリーンリーダーには aria-live で伝える
- prefers-reduced-motion 時は呼吸とZの動きを止め、Zを最終位置へ等間隔に斜めに並べて opacity 0.8 で静止表示する(眠る・起きるの切り替えだけは残す)`,
  ngExample: {
    say: "「しばらく放置したらキャラが寝て、Zzzが出るようにして」",
    why: "「しばらく」が数値にならず、setTimeout を mousemove のたびに作り直す重い実装になりがち。Zzz も1つのテキストを丸ごと上下にふわふわさせるだけか、3つのZを同時に出して一斉に消すので、規則的な点滅に見えて寝息の間が出ない。",
  },
  okExample: {
    say: "「無操作5sで眠らせ、操作で即起こす。経過は rAF の time で測る。Zは3つを重ねて 3s infinite・delay を周期÷3 ずつずらし、opacity 0→0.9(25%)→0 と translate(20px,-34px) を cubic-bezier(.2,.7,.1,1) で。本体は scale 1.05 で 2.4s 呼吸。reduced-motion は斜めに並べて静止」",
    why: "眠るまでの秒数・起こす条件・Zの周期と時間差・軌道と減速カーブまで数値で決めたので、常に1〜2個のZが斜め上へ溶けていく寝息のリズムがそのまま再現される。",
  },
  vocab: [
    {
      term: "idle detection(無操作検知)",
      desc: "最後の入力からの経過時間で「放置」を判定すること。イベントでは時刻か印だけを記録し、判定は rAF やタイマー1本で行うと軽い。",
    },
    {
      term: "animation-delay の時間差",
      desc: "同じ周期のアニメーションを周期÷個数ずつずらして重ねると、途切れずに順番に湧き続ける流れになる。個数を変えても間隔が自動で揃う。",
    },
    {
      term: "per-keyframe easing",
      desc: "CSS の animation-timing-function はキーフレームの区間ごとに掛かる。25% に opacity だけ書くと、opacity は2区間・transform は全体で1区間として別々にイージングされる。",
    },
    {
      term: "presence indicator(在席表示)",
      desc: "アバター右下の丸などで在席/離席を示す印。Zzz は「離席・待機中」をアイコンだけで伝える記号として、チャットやゲームのUIで使われる。",
    },
  ],
  titleAct: { act: "hover-wave", map: { height: "rise", delay: 0.15, duration: 0.9 } },
  aliases: ["すやすや", "ぐうぐう", "Zzz", "離席中", "寝落ち"],
  related: ["eye-blink", "breathing-glow", "steam-rise", "floating-reactions"],
};
