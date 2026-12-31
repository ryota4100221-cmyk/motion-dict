// 「感じ」＝擬音から決まる12の仲間。一覧の並び・絞り込みと、手ぶり検索の行き先に使う。
// 項目の aliases（擬音・俗な言い方。新項目は必須）だけから決める＝毎朝の追加で手を入れるものは無い。
export type Feel = { id: string; ja: string; line: string; re: RegExp };

export const FEELS: Feel[] = [
  { id: "bounce", ja: "はねる", line: "落ちて、もどる。着地に重さが出る。", re: /ポン|ぽん|ぽよ|ポコ|バウンド|はね|跳ね|弾|ピョ|ぴょ|ひょこ|ひょっこ|ドン|コツン|ぷにっ|チャリン|ジャラ/ },
  { id: "sway", ja: "ゆれる", line: "行きすぎて、もどって、落ちつく。", re: /ゆら|ゆれ|揺|ぷるん|ぷる|ぶるん|ぶらぶら|びよん|ウェーブ|うね|波|ふるふる|ふりふり|モアレ|針/ },
  { id: "shake", ja: "ふるえる", line: "小刻みに。注意をひく、こわれる。", re: /ぶるぶる|ガタ|ブル|ビリ(?!ッ)|ザザ|ジジ|チカ|カクカク|グリッチ|ガクガク|びくっ|ぴくっ|振動|ノイズ|ビビ|ズンズン|ブツッ|ちょい/ },
  { id: "spin", ja: "まわる", line: "軸をもって、向きを変える。", re: /(?<![てで])くる|クル|ぐる|グル|回|サイコロ|スピン|ころ/ },
  { id: "slide", ja: "すべる", line: "ひと息で、よこへ、うえへ。", re: /シュ|スーッ|スッ|スル|スライド|流れ|すべ|サッ|ビュン|ピュー|ひゅ|シャッ|走|スライス|横/ },
  { id: "follow", ja: "ついてくる", line: "少し遅れて、手を追いかける。", re: /ぬる|ついてくる|追|吸|磁石|視差|奥行|慣性|傾|カーソル|なぞ|残像|ぐりぐり|ぐいっ|グイッ|引っ|レンズ|ずらす|ドラッグ|目盛/ },
  { id: "float", ja: "うかぶ", line: "重さをなくして、ただよう。", re: /ふわ|フワ|浮|もや|漂|ぷか|舞|パラパラ|ひら(?!く)|しんしん|すや|ばさ|影/ },
  { id: "fade", ja: "にじむ", line: "いつのまにか、そこにいる。", re: /じわ|ジワ|ぼか|ぼわ|フェード|溶|ピント|にじ|満ち|ゆっくり|じんわり|グラデ|だんだん|透け/ },
  { id: "open", ja: "ひらく", line: "かくれていたものが、出てくる。", re: /パカ|ぱか|パタ|ぱた|めく|ひらく|開|ビリッ|もぎ|にゅ|にょ|ガバ|ペラ|ペロ|ぺり|折|カーテン|ワイプ|幕|めり|伸び|閉|出て|削|こす/ },
  { id: "glow", ja: "ひかる", line: "明るさだけで、目をあつめる。", re: /光|ピカ|キラ|点滅|点灯|メラ|ネオン|きら|輝|ぴか/ },
  { id: "press", ja: "おす", line: "押した手ごたえを、返す。", re: /カチ|ぷく|押|ぷに|キュッ|ぎゅ|ピタ|ペタ|タップ|ポチ|止ま|(?<!ル)トン|ぺこ|へこ|くっつ|パチ/ },
  { id: "change", ja: "かわる", line: "数や形が、べつのものになる。", re: /カタ|パッ|切り替|入れ替|変|バラ|数字|カウント|シャッフル|打|文字|ドット|モザイク|コマ|進|ズーム|拡大|大きく|寄る|描|太|積|重な/ },
];
const byId = Object.fromEntries(FEELS.map((f) => [f.id, f]));
export const feelOf = (id: string): Feel => byId[id] ?? byId.change;

/** 当てはまる仲間（先頭＝主）。別名は「いちばんそれらしい擬音」から書く決まりなので、前の別名で当たったものを主にする */
export function feels(aliases: string[] = []): string[] {
  const out: string[] = [];
  for (const a of aliases) for (const f of FEELS) if (f.re.test(a) && !out.includes(f.id)) out.push(f.id);
  return out.length ? out : ["change"];
}

/** 一覧に添える擬音＝主の仲間に当たった別名（無ければ先頭） */
export const wordOf = (aliases: string[] = []) => aliases.find((a) => feelOf(feels(aliases)[0]).re.test(a)) ?? aliases[0] ?? "";

/* ── 手の動きを言葉に訳す ── */
export type Pt = { t: number; x: number; y: number };
export type Reading = { feel: string; word: string; text: string; ms: number };

const sec = (ms: number) => `${Math.max(0.05, ms / 1000).toFixed(ms < 1000 ? 2 : 1)}秒`;
const px = (n: number) => `${Math.max(1, Math.round(n / 5) * 5)}px`;

export function readGesture(raw: Pt[]): Reading {
  const hold = raw.length ? raw[raw.length - 1].t - raw[0].t : 0;
  // 60分の1秒ごとに並べ直し、前後と平均してふるえを取る
  const a: Pt[] = [];
  if (raw.length > 1) {
    const t0 = raw[0].t;
    for (let t = 0, i = 0; t <= hold; t += 16) {
      while (i < raw.length - 2 && raw[i + 1].t - t0 < t) i++;
      const p = raw[i], q = raw[i + 1];
      const k = Math.min(1, Math.max(0, (t + t0 - p.t) / Math.max(1, q.t - p.t)));
      a.push({ t, x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k });
    }
  }
  const step = (i: number) => Math.hypot(a[i].x - a[i - 1].x, a[i].y - a[i - 1].y);
  let len = 0, peak = 0;
  for (let i = 1; i < a.length; i++) { const d = step(i); len += d; peak = Math.max(peak, d); }
  if (len < 14) {
    return hold < 260
      ? { feel: "press", word: "カチッ", ms: hold, text: "その場で押す。0.95倍に縮めて、0.12秒でもどす" }
      : { feel: "fade", word: "じわっ", ms: hold, text: `動かさずに、${sec(hold)}かけて透明から不透明にする` };
  }
  // 動き出す前と、止まった後を切り落とす
  let s = 1, e = a.length - 1;
  while (s < e && step(s) < peak * 0.05) s++;
  while (e > s && step(e) < peak * 0.05) e--;
  const b = a.slice(s - 1, e + 1);
  const ms = Math.max(16, b[b.length - 1].t - b[0].t);

  const xs = b.map((p) => p.x), ys = b.map((p) => p.y);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  // 向きの変わり方を足す＝何周まわったか（4px 進むごとに測る）
  let turn = 0, ang: number | null = null, last = b[0];
  for (const p of b) {
    const dx = p.x - last.x, dy = p.y - last.y;
    if (Math.hypot(dx, dy) < Math.max(4, (w + h) * 0.03)) continue;
    const g = Math.atan2(dy, dx);
    if (ang !== null) { let d = g - ang; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; turn += Math.abs(d) > 2.6 ? 0 : d; }
    ang = g; last = p;
  }
  // 点がまばらでも数えられるよう、真ん中から見た角度でも測り、大きい方を採る
  const mx = (Math.max(...xs) + Math.min(...xs)) / 2, my = (Math.max(...ys) + Math.min(...ys)) / 2;
  let wind = 0;
  for (let i = 1; i < b.length; i++) {
    const p = b[i - 1], q = b[i];
    if (Math.min(Math.hypot(p.x - mx, p.y - my), Math.hypot(q.x - mx, q.y - my)) < Math.min(w, h) * 0.2) continue;
    let d = Math.atan2(q.y - my, q.x - mx) - Math.atan2(p.y - my, p.x - mx);
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    wind += d;
  }
  if (Math.abs(wind) > Math.abs(turn)) turn = wind;
  const loops = Math.abs(turn) / (2 * Math.PI);
  if (loops > 0.8 && Math.min(w, h) / Math.max(w, h) > 0.3) {
    return { feel: "spin", word: loops > 1.6 ? "ぐるぐる" : "くるっ", ms, text: `${turn > 0 ? "右" : "左"}回りに${loops < 1.3 ? "1周" : `${loops.toFixed(1)}周`}、${sec(ms)}で回す` };
  }
  // 1周に少し足りない輪も、始めた所の近くへ戻っていれば「くるっ」
  const gap = Math.hypot(b[b.length - 1].x - b[0].x, b[b.length - 1].y - b[0].y);
  if (loops > 0.55 && gap < Math.max(w, h) * 0.6 && Math.min(w, h) / Math.max(w, h) > 0.4)
    return { feel: "spin", word: "くるっ", ms, text: `${turn > 0 ? "右" : "左"}回りに1周、${sec(ms)}で回す` };
  // 大きく動いた向きの軸で、折り返しを数える
  const vert = h > w;
  const v = vert ? ys : xs;
  const range = Math.max(w, h);
  const gate = Math.max(6, range * 0.08);
  const ext: { v: number; i: number }[] = [{ v: v[0], i: 0 }];
  let dir = 0, best = v[0], bi = 0;
  for (let i = 1; i < v.length; i++) {
    if (!dir) { if (Math.abs(v[i] - v[0]) > gate) { dir = Math.sign(v[i] - v[0]); best = v[i]; bi = i; } continue; }
    if ((v[i] - best) * dir > 0) { best = v[i]; bi = i; }
    else if ((best - v[i]) * dir > gate) { ext.push({ v: best, i: bi }); dir = -dir; best = v[i]; bi = i; }
  }
  ext.push({ v: v[v.length - 1], i: v.length - 1 });
  const n = ext.length - 2;
  const amp = ext.slice(1).map((x, i) => Math.abs(x.v - ext[i].v));
  const mean = amp.reduce((p, c) => p + c, 0) / amp.length;
  // 端から端までの振れ幅だけで比べる（最初と最後は途中から・途中までなので、半分の幅に見える）
  const inner = amp.slice(1, -1);
  const calm = inner.length > 1 && inner[inner.length - 1] < inner[0] * 0.75;
  // 文にする振れ幅：止まっていくなら最初の大きさ、同じ大きさなら真ん中の平均
  const swing = (calm ? Math.max(...amp) : inner.length ? inner.reduce((p, c) => p + c, 0) / inner.length : mean) / 2;
  const axis = vert ? "たて" : "よこ";

  if (n >= 3) {
    const half = ms / (n + 1);
    if (half < 160) return { feel: "shake", word: range > 70 ? "ガタガタ" : "ぶるぶる", ms, text: `${axis}に±${px(swing)}、1回${sec(half)}の速さで${n + 1}回ふるわせる。合計${sec(ms)}` };
    const low = ext.slice(1).filter((x, i) => x.v > ext[i].v).map((x) => x.v);
    if (vert && low.length > 1 && Math.max(...low) - Math.min(...low) < range * 0.25 && calm)
      return { feel: "bounce", word: "ポンポン", ms, text: `${px(range)}の高さから落として、${low.length - 1}回はねて止める。はねるたびに低くして、合計${sec(ms)}` };
    return { feel: "sway", word: calm ? "ぷるん" : "ゆらゆら", ms, text: `${axis}に±${px(swing)}、1往復${sec(half * 2)}でゆらす。${calm ? "だんだん小さくして止める" : "同じ大きさでくり返す"}` };
  }
  if (n >= 1) {
    const back = amp[amp.length - 1] / Math.max(...amp);
    if (vert && ext[1].v > ext[0].v) return { feel: "bounce", word: "ポンッ", ms, text: `${px(range)}落として、${n < 2 ? "1回だけ" : `${n}回`}はね返す。合計${sec(ms)}` };
    if (back < 0.5) return { feel: "sway", word: "ぷるん", ms, text: `${px(range)}動かし、行きすぎてから${px(amp[amp.length - 1])}もどして止める。合計${sec(ms)}` };
    if (vert) return { feel: "bounce", word: "ぴょんっ", ms, text: `上へ${px(range)}とび上がって、もとの高さに着地する。合計${sec(ms)}` };
    return { feel: "sway", word: "ゆらっ", ms, text: `${axis}に${px(range)}、行ってもどる。合計${sec(ms)}` };
  }
  const end = b[b.length - 1], net = Math.hypot(end.x - b[0].x, end.y - b[0].y);
  const deg = (Math.atan2(end.y - b[0].y, end.x - b[0].x) * 180) / Math.PI;
  const to = ["右", "右下", "下", "左下", "左", "左上", "上", "右上"][((Math.round(deg / 45) % 8) + 8) % 8];
  let run = 0, half = b.length - 1;
  const total = b.reduce((p, _, i) => (i ? p + Math.hypot(b[i].x - b[i - 1].x, b[i].y - b[i - 1].y) : 0), 0);
  for (let i = 1; i < b.length; i++) { run += Math.hypot(b[i].x - b[i - 1].x, b[i].y - b[i - 1].y); if (run >= total / 2) { half = i; break; } }
  const f = half / (b.length - 1);
  // 等速＝どこを切っても、進んだ割合と時間の割合がほぼ同じ
  let far = 0;
  run = 0;
  for (let i = 1; i < b.length; i++) { run += Math.hypot(b[i].x - b[i - 1].x, b[i].y - b[i - 1].y); far = Math.max(far, Math.abs(run / total - i / (b.length - 1))); }
  const ease = far < 0.055 && ms > 250 ? "ずっと同じ速さ（linear）" : f < 0.42 ? "はじめは速く、終わりはゆっくり（ease-out）" : f > 0.58 ? "はじめはゆっくり、終わりは速く（ease-in）" : "ゆっくり出て、ゆっくり止まる（ease-in-out）";
  const text = `${to}へ${px(net)}、${sec(ms)}で動かす。${ease}`;
  // 進みながら、横に波打つ
  const side = vert ? xs : ys, sr = Math.min(w, h);
  if (sr > 24) {
    let turns = 0, d = 0, top = side[0];
    for (const y of side) {
      if (!d) { if (Math.abs(y - side[0]) > sr * 0.2) { d = Math.sign(y - side[0]); top = y; } continue; }
      if ((y - top) * d > 0) top = y;
      else if ((top - y) * d > sr * 0.3) { turns++; d = -d; top = y; }
    }
    if (turns > 1) return { feel: "sway", word: "うねうね", ms, text: `${to}へ${px(net)}進みながら、${vert ? "よこ" : "たて"}に±${px(sr / 2)}、${Math.round(turns / 2)}回波打たせる。合計${sec(ms)}` };
  }
  if (total / Math.max(1, net) > 1.18) return { feel: "follow", word: "ぬるっと", ms, text: `曲がりながら${to}へ${px(net)}、${sec(ms)}で動かす。${ease}` };
  if (vert && end.y > b[0].y && ms < 700 && f > 0.42) return { feel: "bounce", word: "ストン", ms, text };
  if (ms < 380) return { feel: "slide", word: "シュッ", ms, text };
  if (vert) return { feel: "float", word: "ふわっと", ms, text };
  return ms > 1300 ? { feel: "follow", word: "ぬるっと", ms, text } : { feel: "slide", word: "スーッ", ms, text };
}

/* ── お手本（誰も触っていない間、点が見せる動き）。読みも同じ readGesture を通す ── */
const make = (ms: number, f: (k: number) => [number, number]): Pt[] =>
  Array.from({ length: Math.round(ms / 16) + 1 }, (_, i) => { const k = Math.min(1, (i * 16) / ms); const [x, y] = f(k); return { t: i * 16, x, y }; });
const out3 = (k: number) => 1 - (1 - k) ** 3;
const bounceOut = (k: number) => {
  const n = 7.5625, d = 2.75;
  if (k < 1 / d) return n * k * k;
  if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
  if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
  return n * (k -= 2.625 / d) * k + 0.984375;
};
export const SAMPLES: Pt[][] = [
  make(1150, (k) => [0, bounceOut(k) * 230 - 120]),
  make(620, (k) => [Math.sin(k * Math.PI * 14) * 46, 0]),
  make(1000, (k) => [70 - out3(k) * 60, 110 - out3(k) * 210]),
  make(1300, (k) => [Math.sin(k * Math.PI * 4) * 110, -Math.cos(k * Math.PI * 4) * 110]),
  make(300, (k) => [out3(k) * 420 - 210, 0]),
  make(1500, (k) => [Math.sin(k * Math.PI * 6) * 150 * (1 - k) ** 1.4, 0]),
];
