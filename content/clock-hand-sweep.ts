import type { MotionEntry } from "@/lib/types";

export const clockHandSweep: MotionEntry = {
  slug: "clock-hand-sweep",
  category: "hover",
  nameJa: "時計の針がひと回り（あとで見るのアイコンで分針が一周する）",
  nameEn: "clock hand sweep / animated clock icon / watch later clock / time-lapse clock hover",
  lede: "時計のアイコンにホバーすると、分針だけが勢いよく走り出してゆっくり一周して止まり、アイコン全体が一瞬ぽんと膨らむ。保存すると時針も少し進んで円が塗られ、外すと針が逆回りに戻る。「あとで見る」「履歴」「予約」のような時間にまつわる操作を、文字を読まなくても時間が進む絵で伝える。",
  params: [
    {
      key: "duration",
      label: "duration(針が回る時間 s)",
      min: 0.4,
      max: 2,
      step: 0.05,
      default: 1,
      desc: "分針が一周する時間(観察元1s・ホバーから0.1s遅れて走り出す)。0.8〜1.2sで「時間が早送りされた」に見える。0.5sを切るとスピナーの空転に、1.6sを超えるとホバーを外した後まで回り続ける。",
    },
    {
      key: "laps",
      label: "laps(分針の周回数)",
      min: 1,
      max: 3,
      step: 1,
      default: 1,
      desc: "ホバー・保存1回で分針が回る周数(観察元1周)。必ず整数にする＝止まった針が元の12時に重なり、戻しの瞬間が見えない。2周以上は「長い時間」を強調できるが、同じ duration だと速く見えるので duration も延ばす。",
    },
    {
      key: "hourTurn",
      label: "hourTurn(保存で時針が進む角度 deg)",
      min: 0,
      max: 90,
      step: 1,
      default: 30,
      desc: "保存したとき時針を進めて止めておく角度(観察元の部品に定義された値は45°)。30°がちょうど分針1周＝1時間ぶん。この文字盤は時針が4時を指しているので、45°を超えると分針と一直線に並んで針が1本の斜線に見える。0にすると保存しても時針は動かず、塗りの変化だけで状態を伝えることになる。",
    },
    {
      key: "pop",
      label: "pop(ホバーで膨らむ倍率)",
      min: 1,
      max: 1.4,
      step: 0.01,
      default: 1.15,
      desc: "ホバーした瞬間にアイコン全体が膨らむ最大倍率(観察元1.15・0.25sのうち最初の10%で膨らみ残りで戻る)。1.1〜1.2で「押せる」合図になる。1にすると針だけが動き、1.3を超えるとボタンの枠から飛び出して見える。",
    },
  ],
  promptTemplate: `「あとで見る」ボタンの時計アイコンに clock hand sweep(分針が一周して時間が進む絵を見せるアイコンの演出)を実装してください。

- きっかけ: ボタン(button 要素)に pointerenter(マウスのみ)・focus-visible で、分針の一周とアイコンの pop を1回再生する(ホバーし直すたびに頭から)。click(タップ・Enter・Space)で保存／解除を切り替え、保存では分針と時針を正方向に、解除では逆方向に1回回す。デモは1.8秒何も操作が無いと、3つの行を上から保存→上から解除の順に1.2秒ごとに繰り返す
- アイコンは viewBox 0 0 24 24 の SVG。円 cx=12 cy=12 r=10.77(線幅2.46)、分針は path "M11.94 11.61V5.49"、時針は path "M15.19 13.97L11.94 11.97"(どちらも線幅2.08・stroke-linecap: round)。針の回転軸は transform-box: view-box; transform-origin: 12px 12px(文字盤の中心)
- 分針: rotate(0) → rotate({{laps}}×360deg) を {{duration}}s、delay 0.1s、cubic-bezier(0.2, 0.9, 1, 1)(走り出しが速く、終わりに向けて減速する)。周回は整数なので終わったら transform を外しても見た目は飛ばない。解除では -{{laps}}×360deg に回す
- 時針: 保存で rotate(0) → rotate({{hourTurn}}deg)、解除で rotate({{hourTurn}}deg) → rotate(0) を、分針と同じ {{duration}}s・delay 0.1s・同じ cubic-bezier で回し、終わった角度にとどめる(保存中は時針が進んだまま＝状態が針の位置でも読める)
- pop: ホバーでアイコン全体を scale(1) → scale({{pop}})(10%の位置) → scale(1) へ 0.25s ease-in-out、delay 0.1s。保存・解除の回転中はホバーの pop と分針を重ねて再生しない
- 保存状態は円の塗りで示す: 未保存は塗りなし＋線だけ、保存で円をアクセント色で塗り針を地の色にする(fill / stroke の transition 250ms ease-in-out)。aria-pressed と aria-label("Save for later" / "Saved")を切り替える
- 動かすのは transform(rotate・scale)と fill / stroke の色だけ。回転は Web Animations API で毎回 cancel してから掛け直し、連打で角度が積み重ならないようにする
- prefers-reduced-motion 時は回転と pop を省き、時針は保存状態に合わせて最初から {{hourTurn}}deg／0deg に置き、塗りの切り替えだけにする`,
  ngExample: {
    say: "「あとで見るボタンの時計アイコンを、ホバーでくるっと回して」",
    why: "アイコン全体を rotate(360deg) で回す実装が返ってくる。文字盤ごと回るので時計に見えず、ただの読み込みスピナーになる。針を分けたとしても linear で一定速度に回すか、周回が半端な角度で終わって戻る瞬間に針が跳ぶ。保存状態は色だけで、時針が進んだ絵にはならない。",
  },
  okExample: {
    say: "「clock hand sweep を。円と分針・時針を別の path にし、回転軸は transform-box: view-box; transform-origin: 12px 12px。ホバーで分針だけ 0→360deg を 1s・delay 0.1s・cubic-bezier(.2,.9,1,1)、アイコンは 0.25s で 1→1.15→1 の pop。クリックで保存したら時針も 30deg(1時間ぶん)進めて止め円を塗る、解除では逆回し。reduced-motion は回さず塗りだけ」",
    why: "どの部品を・どこを軸に・何度・どの緩急で回すかと、保存と解除で回る向きが変わることまで数値で揃っている。周回を整数にすることで戻しの瞬間が見えず、時針の角度が保存状態そのものを表すので、色が見分けにくい環境でも状態が読める。",
  },
  vocab: [
    {
      term: "animated icon / icon micro-interaction",
      desc: "アイコンの部品(針・矢印・線)だけをホバーやクリックで動かし、操作の意味を絵で伝える小さな演出。アイコン全体を回したり揺らしたりするのとは別物として扱う。",
    },
    {
      term: "transform-box: view-box",
      desc: "SVG の要素を回すときの基準の箱を viewBox 全体にする指定。これで transform-origin: 12px 12px が文字盤の中心を指し、針の根元を軸に回せる(既定の fill-box だと針自身の箱の中心で回ってしまう)。",
    },
    {
      term: "ease-out spin(減速で止まる回転)",
      desc: "走り出しが速く終わりに向けて減速する回転。cubic-bezier(0.2, 0.9, 1, 1) は最初の2割で半周近く進み、残りでじわっと12時に戻る＝時間を早送りして止めた絵になる。",
    },
    {
      term: "reverse(逆回し)",
      desc: "同じ演出を回転方向だけ反対にして再生すること。保存を解除したときに針を逆に回すと「時間を巻き戻した＝取り消した」と読め、オン／オフの区別が向きでも伝わる。",
    },
    {
      term: "watch later / save for later",
      desc: "動画や記事をあとで見るために一時保存する操作。時計のアイコンが慣習で、YouTube・Vimeo などの動画プレイヤーにある。",
    },
  ],
  titleAct: { act: "prize-wheel", map: { turns: "laps", duration: "duration" } },
  aliases: ["くるっと", "ぐるり", "チクタク", "あとで見る", "時計が回る"],
  related: ["arrow-slide-through", "hourglass-loader", "rotating-badge", "like-burst"],
};
