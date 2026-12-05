import type { MotionEntry } from "@/lib/types";

export const otpInput: MotionEntry = {
  slug: "otp-input",
  category: "ui",
  nameJa: "ワンタイムコード入力（一桁ずつ弾み、合えば束ねて閉じる）",
  nameEn: "OTP input / verification code input / one-time code field / PIN input animation",
  lede: "認証コードの6つの枠に、数字が1桁ずつ下からぷっと弾んで入り、6桁そろった瞬間に答えを動きで返す入力欄。合っていれば枠がアクセント色に灯ってから1枚に束ねられて消え、違えば列ごと首を振って数字がぐらつき、空に戻る。待たずに結果が分かるので、ログインの最後の一手が気持ちよく閉じる。",
  params: [
    {
      key: "enterDuration",
      label: "enterDuration(1桁が入る時間 s)",
      min: 0.1,
      max: 0.6,
      step: 0.05,
      default: 0.25,
      desc: "数字が 4px 下・95% から少し行き過ぎて収まるまでの時間(観察元0.25s)。0.2〜0.3sなら速打ちでも遅れない。0.4sを超えると打鍵に表示が追いつかず、入力がもたついて見える。",
    },
    {
      key: "jumble",
      label: "jumble(違ったときのぐらつき deg)",
      min: 0,
      max: 12,
      step: 1,
      default: 4,
      desc: "コードが違ったとき、各数字が左右に傾く最初の角度(観察元4deg。以後 3→2→2→1 と減る)。3〜6degで「崩れた」感じが出る。0 にすると列の首振りだけになり、10deg を超えると数字が読めなくなる。",
    },
    {
      key: "shake",
      label: "shake(違ったときの首振り px)",
      min: 0,
      max: 16,
      step: 1,
      default: 8,
      desc: "6つの枠の列を左右に振る最初の幅(観察元8px。8→6→4→2→1 と減衰)。6〜10pxで「違う」と伝わる。14px を超えると怒られている感じになる。",
    },
    {
      key: "mergeDuration",
      label: "mergeDuration(合ったときに束ねる時間 s)",
      min: 0.3,
      max: 1.2,
      step: 0.02,
      default: 0.56,
      desc: "枠が灯る→そのまま待つ→中央へ寄って1枚に重なる→消える、の全体(観察元0.56s)。0.5〜0.7sが「通った」の手応え。1s を超えると次の画面へ進むのを待たされる。",
    },
  ],
  promptTemplate: `ログイン画面に OTP input(6桁の認証コード入力。1桁ずつ弾んで入り、6桁で照合して、合えば枠を束ねて閉じ、違えば首を振って空に戻す)を実装してください。

- きっかけ: 6つの枠の上に重ねた1本の input(inputmode="numeric"・autocomplete="one-time-code"・maxlength 6)へのキー入力と貼り付けで、1桁増えるたびにその桁の登場を再生する。Backspace で最後の桁の退場を再生してから消す。6桁そろった 150ms 後に照合し、合否の動きを1回だけ再生する。デモでは「Fill the right code」「Try a wrong code」ボタンの click(タッチはタップ)で1桁ずつ 140ms 間隔で自動入力し、2.5秒何も入力されなければ同じ自動入力が違うコード→正しいコードの順に交互に走る
- 枠は6つ並べ、数字は枠の中の span に入れる。input は透明にして枠全体に重ね、次に入る枠だけ縁を明るくしてキャレットを点滅させる
- 1桁の登場: transform を translateY(4px) scale(0.95)・opacity 0 → 70% で translateY(-1px) scale(1.02)・opacity 1 → translateY(0) scale(1)。{{enterDuration}}s、cubic-bezier(0.34, 1.56, 0.64, 1)
- 1桁の退場(Backspace): 登場の逆で、30% で translateY(-1px) scale(1.02) に一度膨らんでから translateY(4px) scale(0.95)・opacity 0。0.1s、cubic-bezier(0.36, 0, 0.66, -0.56)
- 違ったとき: 枠の列全体の translateX を 0 → -{{shake}} → +{{shake}} → -{{shake}}×0.75 → +{{shake}}×0.75 → -{{shake}}×0.5 → +{{shake}}×0.5 → -{{shake}}×0.25 → +{{shake}}×0.25 → -{{shake}}×0.125 → 0(px)と10%刻みで減衰させる(0.8s、各区間 cubic-bezier(0.25, 0.46, 0.45, 0.94))。同時に各数字を translateY と rotate で 15%刻みにぐらつかせる: (-3px, -{{jumble}}deg) → (2px, {{jumble}}×0.75deg) → (-2px, -{{jumble}}×0.5deg) → (1px, {{jumble}}×0.5deg) → (-1px, -{{jumble}}×0.25deg) → 0(0.6s、同じイージング)。枠の縁はエラー色にし、首振りが終わったら全桁に退場を再生して空に戻す
- 合ったとき: 全体 {{mergeDuration}}s を4区間に分け、各区間 ease でつなぐ。0〜18% で枠の縁をアクセント色に変え box-shadow 0 0 0 4px(アクセント色の淡い版)の輪を灯す → 53% まで灯ったまま待つ → 82% までに各枠を translateX で列の中央へ寄せ、i 番目の枠は中央から (2.5 − i) × 2.4px だけずらして紙の束のように重ねる → 100% で opacity 0。数字は同時に scale 1 → 1.25 → 1.15 と弾ませる(0.45s、cubic-bezier(0.34, 1.56, 0.64, 1))。束が消えたらチェックと「Verified」を出す
- WAAPI(element.animate)で書く場合、easing オプションは反復全体に掛かるので、CSS の @keyframes と同じ区間ごとの緩急にするには各キーフレームに easing を書く
- 動かすのは transform と opacity と縁の色・box-shadow だけ。枠の left や gap を動かしてレイアウトを揺らさない
- 結果は aria-live="polite" の文で「Code accepted」「That code didn't match」と読み上げる。色と動きだけで合否を伝えない
- prefers-reduced-motion 時は登場・退場・首振り・ぐらつき・束ねをすべて止め、数字は即座に出し入れし、合否は縁の色と文だけで伝える`,
  ngExample: {
    say: "「認証コードの入力欄を、6個の箱でいい感じにアニメーションさせて」",
    why: "数字がフェードインするだけの6個の input が返ってくる。Backspace で前の箱に戻れない・貼り付けで1桁目にしか入らないといった入力の壊れ方に加え、6桁そろっても何も起きないので、合ったのか違ったのかは次の画面に変わるまで分からない。",
  },
  okExample: {
    say: "「OTP input を。1本の input を6枠に重ね、1桁ごとに translateY 4px・scale .95 から 0.25s の弾むイージングで入れる。6桁で照合し、違えば列を 8px から減衰で首振り＋数字を 4deg からぐらつかせて空に戻す。合えば縁を灯して 0.56s で中央へ束ねて消し、Verified を出す。reduced-motion は色と文だけ」",
    why: "入力の器(1本の input)・1桁の入り方・照合のタイミング・合否それぞれの動きと数値が揃っている。合否を動きで返すことと、動きを止めても色と文で伝わることまで指定できている。",
  },
  vocab: [
    {
      term: "OTP(One-Time Password)",
      desc: "メールや SMS で届く使い捨ての確認コード。4〜8桁の数字が多い。入力欄は桁数ぶんの枠を見せ、中身は1本の input で受けるのが定石。",
    },
    {
      term: "autocomplete=\"one-time-code\"",
      desc: "届いたコードをキーボードの候補に出すためのヒント。iOS / Android で SMS のコードをワンタップで入れられ、6桁が一度に入る。",
    },
    {
      term: "overshoot(行き過ぎ)",
      desc: "目標の値を少し越えてから戻る緩急。cubic-bezier の第2・第4値が 1 を超える(1.56)と生まれ、数字がぷっと弾んで入る手触りになる。",
    },
    {
      term: "decaying shake(減衰する首振り)",
      desc: "振れ幅を回ごとに小さくして止める揺れ。8→6→4→2→1 と減らすと、拒否が一度で伝わり、しつこく見えない。",
    },
    {
      term: "collapse / stack(束ねる)",
      desc: "並んだ複数の要素を1点へ寄せて重ねること。完了の合図として「バラバラだったものが1つにまとまる」を見せる。",
    },
  ],
  titleAct: { act: "split-text-reveal", map: { duration: "enterDuration", stagger: 90, yOffset: 10 } },
  aliases: ["ぷっ", "ポンポン", "ブルブル", "認証コード", "6桁の数字"],
  related: ["error-shake", "floating-label", "password-strength", "stateful-button", "checkbox-check"],
};
