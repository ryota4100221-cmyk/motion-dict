import type { MotionEntry } from "@/lib/types";

export const phoneRing: MotionEntry = {
  slug: "phone-ring",
  category: "ui",
  nameJa: "着信（電話がブルッと震えて音の弧が灯る）",
  nameEn: "ringing phone / incoming call animation / phone buzz / ring shake",
  lede: "電話のアイコンが一定の間隔で小刻みに震え、左右に「音」の弧が内側から外へ順に灯る、着信の合図。肝は震えを滑らかに補間せず段(step-end)で切り替えることと、鳴る→黙るの間を長く取ることで、ずっと震えていると誰も出なくなる。",
  params: [
    {
      key: "angle",
      label: "angle(震えの角度 deg)",
      min: 2,
      max: 20,
      step: 1,
      default: 8,
      desc: "1回の震えで左右に傾く最大角。観察元は8°(後半は6°に落とす)。横ずれは角度の1/4px(8°で2px)。4°未満だと震えに気付かれず、15°を超えるとアイコンが暴れて見える。",
    },
    {
      key: "period",
      label: "period(1往復の時間 s)",
      min: 0.12,
      max: 0.6,
      step: 0.02,
      default: 0.3,
      desc: "右→左→右→左→元の位置、の1往復にかける時間。観察元は0.3s(1コマ75ms)。0.2s未満はブーンと唸るバイブ、0.45sを超えるとゆっくり首を振っているように見えて「鳴っている」感じが消える。",
    },
    {
      key: "bursts",
      label: "bursts(1回に鳴る往復数)",
      min: 1,
      max: 8,
      step: 1,
      default: 4,
      desc: "1回の着信で震える往復の数。鳴っている時間＝period×bursts(観察元は0.3s×4＝1.2s)。音の弧はその半分の回数だけ灯る。6回を超えると1回が長すぎて、黙る間との区切りがぼやける。",
    },
    {
      key: "interval",
      label: "interval(鳴る間隔 s)",
      min: 2,
      max: 15,
      step: 0.5,
      default: 7,
      desc: "鳴り始めから次の鳴り始めまで。観察元は7s。4s未満は常に騒がしく、画面の他の部分を読む邪魔になる。10sを超えると、気付いた人が「もう鳴らないのか」と見失う。",
    },
  ],
  promptTemplate: `連絡先ボタンの電話アイコンに ringing phone(着信の震え)を実装してください。

- きっかけ: 操作は要らない。アイコンが画面に出てから0.6s後に1回目を鳴らし、以降は鳴り始めから {{interval}}s ごとに鳴らす(タイマーで繰り返す)。アイコンをクリック(タッチはタップ)したらその場で震えと弧を止め、以降は鳴らさない(出た扱い)
- 1回鳴らすたびに、ボタンから ringing クラスを外し、1回リフロー(offsetWidth を読む)させてから付け直して、アニメーションを頭から再生する。鳴っている時間({{period}}s × {{bursts}})が過ぎたらクラスを外す
- 震え: アイコン本体の transform(rotate と translateX)だけを動かす。@keyframes は 0% 右へ {{angle}}°・右へ角度の1/4px / 25% 左へ {{angle}}°・左へ同じpx / 50% 右へ {{angle}}°の0.75倍 / 75% 左へ0.75倍 / 100% 0° 0px。回転の中心はアイコンの中心
- 震えの animation は {{period}}s・timing-function は step-end・繰り返し {{bursts}} 回。滑らかに補間させず、4つの姿勢をパッパッと切り替える(ease で補間すると「揺れ」になり「震え」に見えない)
- 音の弧: アイコンの左右に、内側の短い弧と外側の長い弧を1組ずつ置き、普段は opacity 0。鳴っているあいだだけ opacity を 0%→0、15%→1、60%→1、100%→0 の @keyframes で灯す。長さは {{period}}s の2倍、timing-function は steps(3)、繰り返し {{bursts}} の半分の回数(端数可)。外側の弧は {{period}}s の半分だけ遅らせて始め、音が内から外へ広がって見えるようにする
- タブが裏に回っているあいだ(document.hidden)はタイマーを止め、戻ってから {{interval}}s 後に再開する(裏で鳴らし続けない)
- ボタンには「電話する」など行き先の分かる aria-label を付け、アイコンと弧は aria-hidden にする
- prefers-reduced-motion 時は震えを止め、弧を灯すだけにする(鳴っているあいだ opacity 1 のまま静止)`,
  ngExample: {
    say: "「電話のアイコンをブルブル震わせて、着信っぽくして」",
    why: "rotate を ease-in-out で補間した animation が infinite で返ってきやすい。滑らかな揺れは「振り子」か「首振り」に見えて着信の切迫感が出ず、しかも止まらずに震え続けるので数秒で背景の雑音になり、誰も押さなくなる。音の弧は指定しないと付かず、付いても全部同時にフェードして「広がる」向きが出ない。",
  },
  okExample: {
    say: "「ringing phoneを。7sごとに0.3s×4回だけ震わせる。rotate ±8°→±6°・translateX ±2px の4コマを step-end で切り替え(補間しない)。左右の音の弧は 0.6s steps(3) で灯して消し、外側は0.15s遅らせる。押したら止めて以降鳴らさない、裏タブでは止める、reduced-motionでは弧だけ」",
    why: "震えを「4コマの段切り替え」と決めたことで、補間の揺れではなく機械の震えになる。鳴る1.2sと黙る5.8sの比を数値で渡しているので、注意を引きつつ居座らない。弧の遅れの向き(内→外)と、止める条件(押した・裏タブ・reduced-motion)まで書いているので、鳴りっぱなしの実装が返ってこない。",
  },
  vocab: [
    {
      term: "step-end",
      desc: "キーフレームの間を補間せず、各区間の始めの値を区間の終わりまで保ってから次へ飛ぶ timing-function。4つの姿勢をパッパッと切り替える「震え」はこれで作る。ease で補間すると同じ角度でも「揺れ」になる。",
    },
    {
      term: "steps(n)",
      desc: "区間を n 段の階段に分けて進める timing-function。opacity に掛けると、なめらかなフェードではなく3段でカチカチと灯る。ドット絵や計器の点灯に合う。",
    },
    {
      term: "バースト(burst)と休止",
      desc: "短い動きを数回まとめて鳴らし(バースト)、長く黙る(休止)リズム。電話の「プルルル…(間)…プルルル」と同じで、休止があるから次の鳴りに気付く。",
    },
    {
      term: "アニメーションの再始動(restart)",
      desc: "同じクラスの animation をもう一度頭から流すこと。クラスを外す→ offsetWidth を読んでリフローさせる→付け直す、の順にしないと、ブラウザが「変化なし」とみなして2回目以降が再生されない。",
    },
    {
      term: "注意の予算(attention budget)",
      desc: "画面の中で動いて目を引いてよい量。常に動く要素は数秒で無視されるようになるので、鳴る時間を短く・間隔を長く取って、1回ごとの「鳴った」を新しく保つ。",
    },
  ],
  titleAct: { act: "error-shake", map: { amplitude: "angle*0.5", duration: "period*4", shakes: "bursts" } },
  aliases: ["プルルル", "ブルブル", "ブルッ", "着信中", "バイブ"],
  related: ["error-shake", "notification-badge", "pulse-ring", "hint-nudge"],
};
