import type { MotionEntry } from "@/lib/types";

export const scrollingScreenshot: MotionEntry = {
  slug: "scrolling-screenshot",
  category: "media",
  nameJa: "スクロールするスクショ",
  nameEn: "scrolling screenshot / auto-scrolling website preview / long page thumbnail",
  lede: "縦に長いページのスクリーンショットを横長の小さな枠に収め、中身だけを上から下へゆっくり送って戻す動き。ポートフォリオの作品タイルやテンプレートの一覧で「1枚の絵ではなく、長いページ全体を作った」ことを伝える定番で、上下の端で溜める時間が読みやすさを決める。",
  params: [
    {
      key: "duration",
      label: "duration(片道の時間 s)",
      min: 1.5,
      max: 10,
      step: 0.5,
      default: 4,
      desc: "送る距離が枠の高さの2倍前後なら3〜5sが読める速さ。出典(joelkahn.dev)は小さなタイルで片道6.5s。2sを切ると「読ませる」より「流れた」に見える。",
    },
    {
      key: "hold",
      label: "hold(上下の端で止まる時間 s)",
      min: 0,
      max: 4,
      step: 0.25,
      default: 1,
      desc: "0.8〜2.5sが目安(出典は2.5s)。0にすると端で折り返すだけの往復運動になり、ページの頭と足が読めない。",
    },
    {
      key: "easing",
      label: "easing(片道の緩急)",
      min: 0,
      max: 2,
      step: 1,
      default: 2,
      options: ["linear", "ease-in-out", "cubic-bezier(0.45, 0, 0.55, 1)"],
      desc: "出典の cubic-bezier(0.45, 0, 0.55, 1) は端でそっと動き出して止まる。linear は端で急発進・急停止してカクッと見える。",
    },
  ],
  promptTemplate: `作品一覧のサムネイルに scrolling screenshot(縦長スクショの自動スクロール)を実装してください。

- きっかけ: 操作不要。ページ読み込み直後から自動で「下へ送る → 下端で止まる → 上へ戻す → 上端で止まる」を無限に繰り返す。ポインタが枠に乗っている間は一時停止し(外れると続きから再開)、タッチ端末では枠のタップで一時停止/再開を切り替える
- 枠は固定の横長(aspect-ratio: 16 / 10 など)にして overflow: hidden。中に縦長のページ(画像なら幅100%・高さauto)を上端揃えで置く
- 送る距離は「ページの高さ − 枠の高さ」(px)を実測して使う。ResizeObserver で枠とページの両方を監視し、大きさが変わったら測り直して再生位置(進み具合の割合)を保ったまま作り直す
- 動かすのはページの transform: translateY(0) ⇔ translateY(-距離px) だけ(top や scrollTop は使わない)。Web Animations API で1周を1本のアニメーションにし、1周の長さは {{duration}}s × 2 + {{hold}}s × 2
- キーフレームは 0: translateY(0) → 下端到着(offset = {{duration}} / 1周) → 下端のまま({{hold}}s) → 上端到着 → 上端のまま({{hold}}s で1周)。片道の2区間にだけ各キーフレームの easing: {{easing}} を書く(animate() の easing オプションは1周全体に掛かってしまうので使わない)
- 右端に細いスクロールバー(つまみ)を置き、同じタイミング・同じキーフレーム構成で「トラックの高さ − つまみの高さ」だけ動かして、今どこを見ているかを示す
- 画像は loading="lazy" のままでよいが、読み込み完了(load)で必ず距離を測り直す(読み込み前は高さ0で距離が負になる)
- prefers-reduced-motion 時は自動スクロールをしない。上端で静止させ、枠に overflow-y: auto を付けて利用者が自分でスクロールして読めるようにする`,
  ngExample: {
    say: "「作品のサムネを、ホームページがスクロールしてるみたいに動かして」",
    why: "送る距離・速さ・端で止まるかが決まらない。background-position を % で動かす実装(画像の高さが変わると速さが変わる)や、端で止まらず上下に折り返し続けてページの頭も足も読めない往復、ループ終端で上へ瞬間に戻る「ジャンプ」付きの実装が返ってきやすい。",
  },
  okExample: {
    say: "「scrolling screenshot を実装。16:10・overflow hidden の枠の中で縦長スクショを translateY(0 → −(ページ高−枠高)px)。片道4s cubic-bezier(0.45, 0, 0.55, 1)、上下の端で1sずつ止める往復を WAAPI で無限ループ。ホバーで一時停止、reduced-motion では静止して手でスクロール可」",
    why: "距離の出し方(実測px)・片道の時間・端の溜め・緩急・ループの形・止める操作・代替表示まで揃っている。「端で止める」を数字で言うことで、読めない往復運動を防げる。",
  },
  vocab: [
    {
      term: "scrolling screenshot",
      desc: "縦長のページ全体のスクショを小さな枠の中で上下に送り、長いページであることを見せる見せ方。テンプレートのマーケットやポートフォリオの作品タイルで使われる。",
    },
    {
      term: "hold(溜め)",
      desc: "端に着いてから動き出すまでの静止時間。ページの頭(ヒーロー)と足(フッター)を読ませるための間で、0だとただの往復運動になる。",
    },
    {
      term: "キーフレームごとの easing",
      desc: "Web Animations API では各キーフレームに easing を書くと、その区間だけに緩急が掛かる。animate() のオプションに書くと1周全体に1本の緩急が掛かり、溜めの区間まで歪む。",
    },
    {
      term: "object-position",
      desc: "object-fit: cover した画像の、どこを枠に見せるかの位置。出典は 0 0 → 0 100% を keyframes で動かしている。手軽だが合成(compositor)で動かない場合があり、大きな画像では transform のほうが滑らか。",
    },
  ],
  titleAct: { act: "ken-burns", map: { duration: "duration", zoom: 1.02, pan: 2 } },
  aliases: ["するする", "スーッと", "スクショが動く", "サムネがスクロール", "長いページ"],
  related: ["ken-burns", "scroll-cue", "hover-preview"],
};
