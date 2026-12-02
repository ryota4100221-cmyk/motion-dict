import type { MotionEntry } from "@/lib/types";

export const channelSwitch: MotionEntry = {
  slug: "channel-switch",
  category: "transition",
  nameJa: "チャンネル切り替え（砂嵐を挟んで映り変わる）",
  nameEn: "channel switch transition / TV static transition / channel surf effect",
  lede: "テレビのチャンネルを替えたときのように、今の画面が横縞に裂けて数コマで消え、砂嵐と一瞬の青い画面を挟んでから、次の画面が揺れながら映り込む画面遷移。どのコマも滑らかに補間せず step で刻むので、フェードやワイプと違って「受信が切り替わった」という機械の手触りが出る。",
  params: [
    {
      key: "duration",
      label: "duration(切り替え全体 s)",
      min: 0.4,
      max: 2,
      step: 0.05,
      default: 0.9,
      desc: "旧画面が裂けて消える(0〜22%)→砂嵐(〜30%)→青(〜44%)→砂嵐→新画面が映り込み揺れが収まる(52〜93%)までの全体(観察元0.9s)。0.6〜1.0sがページ遷移の待ちとして許せる長さ。1.5sを超えると演出を見せられている感じになる。",
    },
    {
      key: "jitter",
      label: "jitter(揺れの最大量 %)",
      min: 0,
      max: 10,
      step: 0.5,
      default: 5,
      desc: "裂けるコマ・映り込むコマで画面を横へ飛ばす最大量(画面幅の%・観察元5%)。傾き(skewX)はこの1.2倍の deg、映り込みの拡大はこの0.02倍を足す。3〜5%で受信の乱れに見え、8%を超えると画面が別物に跳ぶ。0で揺らさず縞と砂嵐だけにする。",
    },
    {
      key: "snowFps",
      label: "snowFps(砂嵐のコマ数 /s)",
      min: 12,
      max: 60,
      step: 1,
      default: 40,
      desc: "砂嵐のノイズ画像の位置を1秒に何回飛ばすか(観察元は 0.15s で6位置＝40コマ/s)。24以下だとノイズの粒が止まって見え、模様の付いた壁紙になる。",
    },
    {
      key: "flash",
      label: "flash(間に挟む無信号の画面)",
      min: 0,
      max: 1,
      step: 1,
      default: 0,
      options: ["blue", "none"],
      desc: "blue は全体の29.6〜44.4%に青一色の無信号画面を挟む(観察元 #2229a6)。ビデオ入力の切り替えらしさが強く、区切りがはっきりする。none は砂嵐だけで、より短い切り替えに見える。",
    },
  ],
  promptTemplate: `ページ(画面)の切り替えに channel switch transition(テレビのチャンネルを替えたように、砂嵐を挟んで映り変わる遷移)を実装してください。

- きっかけ: 「Change channel」ボタンの click(タッチはタップ)で次の画面へ切り替える。デモでは操作が無くても1.8sごとに自動で切り替え、2枚の画面を交互に映す。切り替え中の click は無視する
- 実ページで使うなら document.startViewTransition() で包み、::view-transition-old(root) / ::view-transition-new(root) に下のキーフレームを当て、::view-transition 自体の背景に砂嵐を敷く
- 全体の長さは {{duration}}s。どの区間も補間せず、各キーフレームに easing: steps(1, end) を書いてコマで刻む(WAAPI の easing オプションは反復全体に掛かるので使わない)
- 揺れの量 J = {{jitter}}%。傾きは J×1.2 deg まで
- 旧画面: 0 / 3.7 / 7.4 / 11.1 / 14.8 / 18.5% の6コマで translateX(±J の範囲) と skewX を毎コマ反転させ、filter は contrast(1.4〜2.2)・brightness(1.35〜1.5) で白く飛ばす。3.7% と 11.1% のコマだけ mask-image に横縞(repeating-linear-gradient の黒と透明の帯)を掛ける。14.8% で clip-path: inset(0 0 40% 0)、18.5% で inset(0 0 74% 0) と下から欠けさせ、22.2% で opacity 0
- 砂嵐: feTurbulence(baseFrequency 0.9)の SVG を data URI の背景にして画面の下に敷き、background-position を6か所へ 1/{{snowFps}}s ごとに飛ばす
- 無信号の画面は {{flash}}: blue なら 29.6〜44.4% の間だけ青一色(#2229a6)を砂嵐の上に出す。none なら出さない
- 新画面: 51.8% まで opacity 0。51.8% で映り、translate(−J, 1.6J%) scale(1 + 0.02J) skewX(−J deg) から、55.5 / 59.2 / 63 / 66.6 / 70.3 / 77.7 / 85.1% と揺れ幅を J → 0.1J まで減らしながら左右に振り、88.8% で transform: none、92.5% で filter: none に収める。51.8 / 59.2 / 85.1% のコマだけ横縞の mask を掛ける
- 写真に色相の変化(hue-rotate・sepia)は足さず、contrast と brightness だけで受信の乱れを出す
- 動かすのは transform・opacity・filter・mask-image・clip-path・background-position だけにし、レイアウトを変えない
- prefers-reduced-motion 時は自動の切り替えをやめ、click でアニメーションなしに次の画面へ即座に差し替える(砂嵐・点滅・揺れは出さない)`,
  ngExample: {
    say: "「テレビっぽいノイズで画面が切り替わる感じにして」",
    why: "ページ全体にグリッチの色ずれを0.3s掛けてクロスフェードするだけの実装や、静止したノイズ画像を opacity で重ねるだけの実装が返ってくる。どこで旧画面が消え、何コマ砂嵐を見せ、どう映り込むかが決まらないので、滑らかに溶けて「受信が切り替わった」区切りが出ない。",
  },
  okExample: {
    say: "「channel switch を View Transitions で。0.9s、各キーフレーム steps(1,end)。旧画面は6コマ横に揺れて横縞の mask、下から clip して22%で消える。背景は feTurbulence の砂嵐を40コマ/sで飛ばし、29.6〜44.4%だけ青一色。新画面は51.8%で映り、揺れを5%から減らして92.5%で静止」",
    why: "消える・砂嵐・無信号・映り込むの4区間の割合と、コマで刻む指定、揺れ幅と砂嵐の速さが数値で揃っている。どの区間も step で刻むと書いたことで、フェードに溶けない。",
  },
  vocab: [
    {
      term: "TV static / snow(砂嵐)",
      desc: "受信の無いアナログテレビに映る白黒の粒。SVG の feTurbulence で1枚作り、背景の位置をコマごとに飛ばすと動いて見える。canvas で毎フレーム描き直す必要は無い。",
    },
    {
      term: "steps(1, end)",
      desc: "区間の始めの値をそのまま保ち、次のキーフレームで瞬間に切り替えるイージング。補間を消してコマ送りにするので、映像機器の切り替わりらしくなる。",
    },
    {
      term: "blue screen / no signal(無信号の青)",
      desc: "ビデオ入力に信号が無いとき機器が出す青一色の画面。一瞬挟むと「入力が切り替わった」という区切りになる。",
    },
    {
      term: "View Transitions API",
      desc: "document.startViewTransition() で旧画面と新画面のスナップショットを ::view-transition-old / -new の擬似要素に取り、CSS アニメーションで繋ぐ仕組み。切り替え中の背景は ::view-transition に敷ける。",
    },
    {
      term: "horizontal bands(横縞の mask)",
      desc: "黒と透明の帯を繰り返す repeating-linear-gradient を mask-image に入れて、画面を横に裂いたように見せる。帯の幅を不揃いにすると走査線より受信の乱れに見える。",
    },
  ],
  titleAct: { act: "glitch-hover", map: { strength: "jitter", period: "duration" } },
  aliases: ["砂嵐", "ザザッ", "ブツッ", "テレビのチャンネル", "ノイズで切り替え"],
  related: ["crt-power-off", "glitch-hover", "scanlines", "theme-toggle-transition"],
};
