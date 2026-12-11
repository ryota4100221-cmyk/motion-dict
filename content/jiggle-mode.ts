import type { MotionEntry } from "@/lib/types";

export const jiggleMode: MotionEntry = {
  slug: "jiggle-mode",
  category: "ui",
  nameJa: "編集モードのぷるぷる（長押しでタイルが震え、並べ替えを待つ）",
  nameEn: "jiggle mode / wiggle mode / edit mode wiggle / long-press to rearrange",
  lede: "タイルを長押しすると、並んだ全部が小さく左右に震え出し、「いまは動かせる」状態に切り替わったことを動きで知らせる。隣どうしを逆向き・少しずつずれた拍で揺らすので、行進ではなく生き物のざわめきに見える。掴んだ1枚だけが揺れを止めて浮き、外を押せば静まって元の画面に戻る。",
  params: [
    {
      key: "angle",
      label: "angle(震える角度 deg)",
      min: 0.5,
      max: 6,
      step: 0.1,
      default: 1.5,
      desc: "中心から左右へ傾く最大角(観察元1.5deg＝振れ幅は合計3deg)。1〜2.5degで「震えている」に収まる。4degを超えるとタイルの角が大きく振れて、地震か故障に見える。",
    },
    {
      key: "swing",
      label: "swing(片道の時間 s)",
      min: 0.12,
      max: 0.8,
      step: 0.01,
      default: 0.28,
      desc: "左端から右端へ傾くまでの時間(観察元0.28s・往復は0.56s)。0.2〜0.35sが細かい震え。0.5sを超えるとゆらゆらした揺れになり、「編集中」の落ち着かなさが消える。",
    },
    {
      key: "phase",
      label: "phase(1枚ごとの拍のずれ s)",
      min: 0,
      max: 0.2,
      step: 0.01,
      default: 0.07,
      desc: "i 枚目の揺れを -(phase × i を swing で割った余り) 秒だけ先に進めておく量(観察元0.07s＝4枚で一巡)。0 にすると隣と逆向きのまま全員が同じ拍で揃い、機械的なメトロノームになる。",
    },
    {
      key: "hold",
      label: "hold(長押しの時間 ms)",
      min: 250,
      max: 1000,
      step: 50,
      default: 500,
      desc: "押したまま待つと編集に入るまでの時間(観察元500ms・その間に8px以上動いたら取り消し)。400〜600msが標準。300ms未満だとタップやスクロールの途中で誤って入る。",
    },
  ],
  promptTemplate: `タイルの並び(ホーム画面のアイコン列)に jiggle mode(長押しで全タイルが小さく震える編集状態に入り、ドラッグで並べ替え、外を押すと静まる)を実装してください。

- きっかけ: タイルへの pointerdown から {{hold}}ms 押し続けると編集モードに入り、そのまま押していたタイルのドラッグを始める(その間にポインタが8px以上動いたら長押しを取り消す)。編集中はタイルを押した瞬間にドラッグが始まり、離すと空いた位置に収まる。タイル以外の場所への pointerdown・Escape キー・「Done」ボタンで編集モードを抜けて揺れを止める。編集中のタップはタイルのリンクを開かない。デモでは2.5秒何も操作しないと、編集に入る→2枚を入れ替える→戻す→抜ける、を自動で繰り返す
- 各タイルは外側(位置とドラッグ)と内側(揺れ)の2重の要素にし、揺れは内側だけに掛ける
- 揺れ: 内側に @keyframes で rotate(-{{angle}}deg × dir) → rotate({{angle}}deg × dir) を、{{swing}}s・ease-in-out・infinite・alternate で掛ける(1往復は {{swing}}s の2倍)。dir は i 番目のタイルが偶数なら 1・奇数なら -1 にして、隣どうしを逆向きに振る
- 位相: i 番目のタイルの animation-delay を -(({{phase}} × i) を {{swing}} で割った余り) 秒にする。負の遅延で途中から始めるので、編集に入った瞬間から全員の拍がずれている
- ドラッグ中の1枚だけ揺れを止め(animation: none)、scale(1.12) に浮かせて最前面に置き、ポインタに追従させる。指の下の位置が変わったら並び順を入れ替え、ほかのタイルは transform で新しい位置へ 0.3s cubic-bezier(0.2, 0.9, 0.3, 1) で滑らせる(観察元は spring: stiffness 400・damping 30)
- 動かすのは transform だけ。top / left や grid の順番を毎フレーム書き換えて揺らさない(リフローさせない)
- 長押し中に長押しメニュー・文字選択・画像のドラッグが出ないよう、contextmenu を止め、user-select: none と -webkit-touch-callout: none を付ける。タイルには touch-action: none を付けてドラッグ中にページがスクロールしないようにする
- 編集中であることは「Done」ボタンと aria-live の文(「Editing — drag to rearrange」)でも伝える。揺れだけに頼らない
- prefers-reduced-motion 時は揺れと並べ替えの滑りを止め、編集中は各タイルに点線の枠を出して示す。並べ替えは位置が即座に入れ替わるだけにする`,
  ngExample: {
    say: "「長押しでiPhoneみたいにアイコンをプルプルさせて、並べ替えられるようにして」",
    why: "全タイルが同じ向き・同じ拍で揺れるメトロノームのような実装が返ってくる。角度も速さも決まらないので、5〜10degで大きく揺れて目が回るか、0.6s以上のゆらゆらになりがち。ドラッグ中のタイルまで揺れ続けて掴んだ感じが出ない・外を押しても編集が終わらない、も定番の抜け。",
  },
  okExample: {
    say: "「jiggle mode を。500ms の長押し(8px動いたら取消)で編集に入り、内側の要素を ±1.5deg・片道0.28s・ease-in-out・alternate で回す。偶数番と奇数番で向きを逆にし、i 番目は -(0.07×i を 0.28 で割った余り)s だけ先に進める。掴んだ1枚は揺れを止めて scale 1.12。外を押すか Escape で抜ける。reduced-motion は点線の枠だけ」",
    why: "入り方(長押しの時間と取消の距離)・揺れの角度と速さ・隣との向きと拍のずらし方・掴んだタイルの扱い・抜け方が数値で揃っている。「全員ずらす」まで書くと、ざわめいて見える本物の震えになる。",
  },
  vocab: [
    {
      term: "jiggle mode / wiggle mode",
      desc: "iOS のホーム画面で、アイコンを長押しすると全部が震え出す編集状態の通称。並べ替え・削除ができる合図として広く真似されている。",
    },
    {
      term: "long press(長押し)",
      desc: "押したまま一定時間待つ操作。タップ・スクロールと区別するため、待ち時間(400〜600ms)と、その間に動いてよい距離(8px前後)を決めて判定する。",
    },
    {
      term: "animation-direction: alternate",
      desc: "1回ごとに再生方向を反転する指定。from→to→from… と往復するので、左右に傾く2コマだけで震えが作れる。",
    },
    {
      term: "負の animation-delay",
      desc: "遅延にマイナスを渡すと、その秒数だけ進んだ途中から再生が始まる。要素ごとに値を変えると、同時に始めても最初から拍がずれる。",
    },
    {
      term: "reorder(並べ替え)",
      desc: "掴んだ要素の位置を指の下の位置と入れ替える操作。ほかの要素は transform で新しい場所へ滑らせ、DOM の並びは離したときに確定させる。",
    },
  ],
  titleAct: { act: "line-boil", map: { fps: 7, amplitude: 1, rotation: "angle*2" } },
  aliases: ["ぷるぷる", "プルプル", "ぶるぶる", "長押しで並べ替え", "アイコンが震える"],
  related: ["rank-climb", "list-add-remove", "drag-scroll", "error-shake", "line-boil"],
};
