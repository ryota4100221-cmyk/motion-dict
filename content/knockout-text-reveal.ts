import type { MotionEntry } from "@/lib/types";

export const knockoutTextReveal: MotionEntry = {
  slug: "knockout-text-reveal",
  category: "text",
  nameJa: "文字の窓（くり抜いた文字から写真が覗き、全面に開く）",
  nameEn: "knockout text reveal / image mask text / see-through text intro",
  lede: "無地の幕の上に文字の輪郭が細い線で描かれ、その形に幕がくり抜かれて奥の写真が覗き、最後に幕ごと消えて全面の写真になる登場演出。文字を「塗る」のではなく「穴を開ける」のが要で、幕が消えても写真の位置がずれないから、窓の中と外がひと続きに感じられる。",
  params: [
    {
      key: "draw",
      label: "draw(輪郭を描く時間 s)",
      min: 0.8,
      max: 5,
      step: 0.1,
      default: 2.7,
      desc: "3文字ぶんの合計。2〜3sなら筆致が追える。1sを切ると、線よりも「出た」印象が勝つ。",
    },
    {
      key: "clear",
      label: "clear(くり抜く時間 s)",
      min: 0.2,
      max: 3,
      step: 0.05,
      default: 1.25,
      desc: "文字の中の幕が抜けて写真が見えてくるまで。1〜1.5sでじわっと覗く。0.3s以下はスイッチのように切り替わる。",
    },
    {
      key: "hold",
      label: "hold(窓のまま止める時間 s)",
      min: 0,
      max: 3,
      step: 0.05,
      default: 0.65,
      desc: "写真が文字の中だけに見えている間。0.5〜1sが目安。0だと窓だと気付く前に開いてしまう。",
    },
    {
      key: "open",
      label: "open(幕が消える時間 s)",
      min: 0.15,
      max: 2.5,
      step: 0.05,
      default: 0.35,
      desc: "ゆっくり溜めたあとに0.3〜0.4sで一気に開くと、ぱっと明るくなる。1sを超えるとただのフェードに近づく。",
    },
  ],
  promptTemplate: `ヒーローの登場に knockout text reveal(文字の形にくり抜いた幕から写真が覗き、全面に開く演出)を実装してください。

- きっかけ: 操作不要。ヒーローを表示した瞬間に1回だけ自動で再生し、写真が全面に開いた状態で止まる。「もう一度見る」ボタンのクリック/タップで最初からやり直す
- 重ね順は、下が全面の写真(object-fit: cover)、上が同じ大きさの<canvas>。canvas に幕 → くり抜き → 白い文字 → 輪郭線 の順で毎フレーム描く
- 幕: #efefef で全面を塗り、最初の0.6sで透明から不透明にする。幕の上に、斜め(-59度)に流れる太さ1pxのごく薄い灰色の線の束(1組14本)を4組ゆっくり漂わせる
- 文字は3文字の太めのゴシック体(600)。全体の幅を画面の約8割にして、中心を上から57%に置く
- 輪郭: 開始0.4s後から strokeText で描き、文字の内側にかかる線は消して外側の約2.5pxだけ残す。setLineDash の1本目を0から輪郭の長さまで伸ばし、全体で {{draw}}s。1文字ごとに全体の16%ずつ遅らせる
- くり抜き: 輪郭が描き終わる0.95s前から、globalCompositeOperation = "destination-out" の fillText で幕と線を文字の形に消す。不透明度0→0.98を {{clear}}s で進める。写真を文字の中に描き直さない(開いたときに位置がずれる)
- くり抜き終わったら {{hold}}s 止め、幕の不透明度を {{open}}s で0にして写真を全面に見せる。同時に、同じ位置の文字を0.5sで白(不透明度0.88)に満たし、足元に薄い影を敷く
- 緩急はすべて smoothstep(p × p × (3 − 2p))
- 写真は止めず、scale(1.08) のまま横に±3%、18s周期の sin で動かし続ける。窓の中が動いているので「奥に景色がある」と伝わる
- 写真の読み込みが終わる前にくり抜きを始めない(穴の下が空になる。待つのは最長3s)
- canvas には同じ文字の aria-label を付ける。描画は requestAnimationFrame 1本、解像度は devicePixelRatio を2で頭打ちにする
- prefers-reduced-motion 時はすべて止め、開ききった写真と白い文字の1枚だけを表示する`,
  ngExample: {
    say: "「文字の中に写真が見えて、ふわっと広がるオープニングにして」",
    why: "文字に background-clip: text で写真を貼り、別の全面写真へクロスフェードする実装が返ってきやすい。窓の中と全面とで写真の位置も大きさも違うので、広がるのではなく差し替わったように見える。",
  },
  okExample: {
    say: "「knockout text revealを実装。全面の写真に#efefefの幕を重ね、輪郭線を2.7sで描き、destination-outで文字の形に1.25sかけてくり抜く。0.65s止めてから幕を0.35sで消し、文字は白で満たす」",
    why: "「幕をくり抜く」と決めたので、写真は最初から最後まで同じ1枚で動かない。描く・抜く・溜める・開くの4つの時間が別々に決まり、溜めてから一気に開く緩急まで伝わる。",
  },
  vocab: [
    {
      term: "ノックアウト(knockout)",
      desc: "塗られた面を文字や図形の形に抜いて、下のものを見せること。印刷の「抜き合わせ」と同じ言葉。",
    },
    {
      term: "destination-out",
      desc: "canvasの合成方法の1つ。新しく描いた形のぶんだけ、すでにある絵を消す。消しゴムを文字の形にする指定。",
    },
    {
      term: "background-clip: text",
      desc: "CSSで背景画像を文字の中だけに出す指定。静止した画像入り文字なら手軽だが、全面へ開く演出には幕をくり抜く方が向く。",
    },
    {
      term: "ストロークの描画(line dash)",
      desc: "破線の1本目の長さを0から伸ばして、線が自分で描かれていくように見せる手法。",
    },
    {
      term: "溜め(hold)",
      desc: "次の大きな変化の前に、わざと止める時間。窓だと気付かせてから開くために置く。",
    },
  ],
  titleAct: { act: "outline-fill", map: { duration: "clear", direction: 1 } },
  aliases: ["じわっ", "ぱっと開く", "文字の中に写真", "くり抜き文字", "抜き文字のオープニング"],
  related: ["outline-fill", "clip-reveal", "line-draw", "xray-lens"],
};
