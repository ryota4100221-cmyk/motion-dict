import type { MotionEntry } from "@/lib/types";

export const peekABoo: MotionEntry = {
  slug: "peek-a-boo",
  category: "ui",
  nameJa: "ひょっこり顔出し（穴から覗いて、また引っ込む）",
  nameEn: "peek-a-boo / peeking mascot / pop up and duck",
  lede: "ページの端に開いた穴や物陰から、キャラクターが下からひょっこり顔を出し、しばらくすると引っ込んでまた覗く。フッターや空の状態に「見つけてくれた」という小さなご褒美を置く定番で、肝は縁で切り抜いて下から出すことと、出るときの行き過ぎ・引っ込む前の伸び上がりという逆向きの溜めの2つ。",
  params: [
    {
      key: "pop",
      label: "pop(出る時間 s)",
      min: 0.3,
      max: 1.6,
      step: 0.05,
      default: 0.9,
      desc: "穴の下から出て、行き過ぎの揺れが収まるまで。観察元は0.9s(0.15s 遅らせて開始)。0.5s を切ると飛び出して見え、1.2s を超えると揺れが間延びして「覗く」より「せり上がる」になる。",
    },
    {
      key: "overshoot",
      label: "overshoot(行き過ぎ %)",
      min: 0,
      max: 20,
      step: 1,
      default: 9,
      desc: "出たときに定位置より上へ行き過ぎる量(顔の高さに対する%)。観察元は9%。引っ込む前の伸び上がり(この1.22倍)もこの値に連動する。0だと機械的なせり上がり、15%を超えると跳び上がって驚いた顔に見える。",
    },
    {
      key: "stay",
      label: "stay(顔を出している時間 s)",
      min: 1.5,
      max: 10,
      step: 0.1,
      default: 4.2,
      desc: "出始めてから引っ込み始めるまで。観察元は4.2s。3s を切ると落ち着きなく出入りして気が散り、8s を超えると引っ込むことに気付かれず置物になる。",
    },
    {
      key: "hide",
      label: "hide(隠れている時間 s)",
      min: 0.4,
      max: 5,
      step: 0.1,
      default: 1.4,
      desc: "引っ込み始めてから、また出始めるまで(引っ込む0.8sを含む)。観察元は1.4s。短いほど「いないいないばあ」の間になり、3s を超えると隠れたまま帰ってこないように見える。",
    },
  ],
  promptTemplate: `ページ末尾のフッターに peek-a-boo(穴から顔を出して、また引っ込むキャラクター)を実装してください。

- きっかけ: 穴の要素を IntersectionObserver(threshold: 1)で見張り、穴が画面に完全に入ったら顔を出す(.is-up を付ける)。出始めて {{stay}}s たったら引っ込め(.is-ducked を付ける)、さらに {{hide}}s たったら .is-ducked を外してまた出す。これを穴が見えている間ずっと setTimeout の連鎖で繰り返す。穴が画面から出たら .is-up を外してタイマーを止め、次に入ったときに頭から出す。クリックやホバーは要らない(タッチ端末でも同じ)
- 構成: 地面の線の上に横長の楕円の穴(幅200px・高さ18px・border-radius: 50%・ほぼ黒)。顔は「下端が穴の中心線に揃った箱」の中に入れ、その箱を overflow: hidden で切り抜く。隠れている顔は transform: translateY(100%)(自分の高さぶん下)＝箱の外にあって見えない
- 出る: 顔に {{pop}}s・delay 0.15s・fill: both の @keyframes を掛ける。0% translateY(100%) → 45% translateY(-{{overshoot}}%) → 63% +{{overshoot}}×0.278% → 78% -{{overshoot}}×0.278% → 90% +{{overshoot}}×0.067% → 100% none
- 各区間の animation-timing-function: 0→45% cubic-bezier(0.2,0.6,0.4,1) / 45→63% cubic-bezier(0.5,0,0.7,0.4) / 63→78% cubic-bezier(0.3,0.6,0.5,1) / 78→90% cubic-bezier(0.5,0,0.7,0.4) / 90→100% ease-out(キーフレームごとに書く。animation 全体に1つだけ掛けない)
- 引っ込む: 0.75s・delay 0.05s・fill: both。0% none → 12% +{{overshoot}}×0.167%(少し沈む) → 42% -{{overshoot}}×1.222%(伸び上がる) → 100% translateY(100%)。区間のイージングは cubic-bezier(0.3,0.6,0.5,1) / cubic-bezier(0.2,0.7,0.4,1) / cubic-bezier(0.55,0,0.9,0.35)(最後は加速して落ちる)
- .is-ducked を外して出し直すときは animation-name が変わるので頭から再生される。同じ状態のまま出し直すなら要素を作り直す
- 手: 切り抜きの外(手前)に2つの手を穴の縁に重ねて置く。隠れている間は opacity 0・translateY(16%)。出たら 0.55s 遅れて transform 0.35s cubic-bezier(0.34,1.4,0.64,1)・opacity 0.2s で縁をつかむ。引っ込むときは translateY(-6%) へ 0.2s ease-out・opacity 0 へ 0.15s(delay 0.05s)で先に離す
- 動かすのは transform と opacity だけ(top や height は触らない)。キャラクターと穴は装飾なので aria-hidden にする
- prefers-reduced-motion 時はタイマーを回さず、出る・引っ込むのアニメーションを止めて、顔と手を出した状態で静止表示する`,
  ngExample: {
    say: "「フッターにキャラがひょこっと顔を出すアニメを入れて」",
    why: "「ひょこっと」が数値にならず、キャラ全体を opacity と translateY で下からフェードインさせるだけになりがち。穴の縁で切り抜かれていないので「どこから出てきたか」が無く、行き過ぎも引っ込む前の溜めも無いので、出てきた後はずっと置物のまま繰り返しもしない。",
  },
  okExample: {
    say: "「穴の中心線を下端にした箱を overflow: hidden で切り、顔を translateY(100%) から出す。IntersectionObserver(threshold 1)で穴が見えたら 0.9s で -9% まで行き過ぎて減衰、4.2s で 1.5% 沈んで -11% 伸び上がってから落ち、1.4s でまた出る。手は 0.55s 遅れて back カーブで縁に掛ける。reduced-motion は出したまま静止」",
    why: "切り抜きの位置・出る/引っ込むの行き過ぎと溜め・周期・手の遅れまで数値で決めたので、穴の縁から生き物がこちらを覗いては引っ込む「いないいないばあ」のリズムがそのまま再現される。",
  },
  vocab: [
    {
      term: "clipping container(切り抜きの箱)",
      desc: "overflow: hidden の箱の下端を穴や物陰の縁に揃え、中身を translateY(100%) から出すと、縁から生えてくるように見える。マスクを使わず transform だけで済む。",
    },
    {
      term: "overshoot(行き過ぎ)",
      desc: "定位置より先へ一度行ってから戻る動き。キーフレームで行き過ぎ量を減らしながら符号を交互に置くと、バネのように揺れて止まる。",
    },
    {
      term: "anticipation(予備動作)",
      desc: "本来の動きと逆向きに小さく動いてから本動作に入る、アニメーションの基本原則。引っ込む前に一度伸び上がると「よいしょ」と潜る意思が見える。",
    },
    {
      term: "IntersectionObserver threshold",
      desc: "要素が画面に入った割合でコールバックを呼ぶしきい値。1にすると要素が完全に見えたときだけ発火し、半分見えた状態で出て見逃される、を防げる。",
    },
  ],
  titleAct: { act: "split-text-reveal", map: { duration: "pop", stagger: 30, yOffset: 30 } },
  aliases: ["ひょっこり", "ひょこっと", "いないいないばあ", "顔出し", "モグラたたき"],
  related: ["bounce-in", "eyes-follow-cursor", "sleeping-zzz", "eye-blink"],
};
