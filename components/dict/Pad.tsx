"use client";
// 手ぶり検索：点をつかんで「あの動き」をやってみせると、言葉に訳して、近い動きを一覧に出す。
// 触っていない間は点が自分でお手本を見せる（読みも同じ readGesture を通す＝嘘の表示をしない）。
// 大きな擬音の文字は、点と同じ軌跡を1文字ずつ遅れてなぞる。打点は50msおき＝間隔が広いほど速い。
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { feelOf, readGesture, SAMPLES, type Pt, type Reading } from "@/lib/feel";

const LAG = 46;
const at = (p: Pt[], t: number): { x: number; y: number } => {
  if (t <= 0) return p[0];
  if (t >= p[p.length - 1].t) return p[p.length - 1];
  let i = 1;
  while (p[i].t < t) i++;
  const a = p[i - 1], b = p[i], k = (t - a.t) / Math.max(1, b.t - a.t);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
};
const FIRST = readGesture(SAMPLES[0]);

export default function Pad({ count, onFind }: { count: number; onFind: (r: Reading | null) => void }) {
  const root = useRef<HTMLElement>(null);
  const dot = useRef<HTMLButtonElement>(null);
  const word = useRef<HTMLParagraphElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [read, setRead] = useState<Reading>(FIRST);
  const [mine, setMine] = useState(false); // 利用者の手ぶりを表示しているか
  const [held, setHeld] = useState(false);
  const [copied, setCopied] = useState(false);
  const S = useRef({ path: SAMPLES[0] as Pt[], set: SAMPLES, t0: 0, idx: 0, loops: 0, mode: "idle" as "idle" | "drag" | "mine", rec: [] as Pt[], ox: 0, oy: 0, raf: 0, on: false, calm: false, wait: -1 });

  /** 文字の大きさ：言葉の長さに合わせて、枠いっぱいに */
  const n = Array.from(read.word).length;

  const draw = useCallback((path: Pt[], t: number) => {
    const c = cv.current, r = root.current;
    if (!c || !r) return;
    const w = r.clientWidth, h = r.clientHeight, q = Math.min(2, devicePixelRatio || 1);
    if (c.width !== Math.round(w * q) || c.height !== Math.round(h * q)) { c.width = Math.round(w * q); c.height = Math.round(h * q); }
    const g = c.getContext("2d")!;
    g.setTransform(q, 0, 0, q, 0, 0);
    g.clearRect(0, 0, w, h);
    const d = dot.current!;
    const cx = d.offsetLeft + d.offsetWidth / 2, cy = d.offsetTop + d.offsetHeight / 2;
    if (path.length < 2 || t <= 0) return;
    g.lineWidth = 12; g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#a5e02e";
    g.beginPath(); g.moveTo(cx + path[0].x, cy + path[0].y);
    for (const p of path) { if (p.t > t) break; g.lineTo(cx + p.x, cy + p.y); }
    const e = at(path, t); g.lineTo(cx + e.x, cy + e.y); g.stroke();
    g.fillStyle = "#0a0a0a";
    for (let k = 0; k <= Math.min(t, path[path.length - 1].t); k += 50) { const p = at(path, k); g.beginPath(); g.arc(cx + p.x, cy + p.y, 3, 0, 7); g.fill(); }
  }, []);

  const pose = useCallback((path: Pt[], t: number) => {
    const p = at(path, t);
    if (dot.current) dot.current.style.transform = `translate(${p.x}px,${p.y}px)`;
    const o = path[path.length - 1];
    word.current?.querySelectorAll<HTMLElement>("i").forEach((el, i) => {
      const q = at(path, t - i * LAG), z = S.current.mode === "drag" ? path[0] : o;
      el.style.transform = `translate(${((q.x - z.x) * 0.22).toFixed(1)}px,${(Math.max(-44, Math.min(innerWidth < 900 ? 6 : 18, (q.y - z.y) * 0.32))).toFixed(1)}px)`;
    });
    draw(path, t);
  }, [draw]);

  const next = useRef<(now: number) => void>(() => {});
  const tick = useCallback((now: number) => {
    const s = S.current;
    s.raf = 0;
    if (!s.on) return;
    if (s.mode === "drag") pose(s.rec, now - s.t0);
    else if (s.wait >= 0) { pose(s.path, s.wait); s.t0 = now - s.wait; }
    else {
      const len = s.path[s.path.length - 1].t, t = now - s.t0;
      pose(s.path, t);
      if (t > len + (s.mode === "idle" ? 1500 : 1300)) {
        if (s.mode === "idle") { s.idx = (s.idx + 1) % s.set.length; s.path = s.set[s.idx]; setRead(readGesture(s.path)); }
        s.t0 = now + 60;
      }
    }
    s.raf = requestAnimationFrame((t) => next.current(t));
  }, [pose]);
  useEffect(() => { next.current = tick; }, [tick]);
  const run = useCallback(() => { const s = S.current; if (!s.raf && s.on) s.raf = requestAnimationFrame(tick); }, [tick]);

  useEffect(() => {
    const s = S.current;
    s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    s.t0 = performance.now() + 500;
    // 画面が狭いときは、お手本も小さく動かす（数値の読みも、その小さい動きから取り直す）
    if (innerWidth < 900) {
      const k = innerHeight < 760 ? 0.3 : 0.56;
      s.set = SAMPLES.map((p) => p.map((q) => ({ t: q.t, x: q.x * k, y: q.y * k })));
      s.path = s.set[0];
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRead(readGesture(s.path));
    }
    if (s.calm) { pose(s.path, 1e6); return; }
    const io = new IntersectionObserver(([e]) => { s.on = e.isIntersecting; run(); }, { threshold: 0.15 });
    io.observe(root.current!);
    return () => { io.disconnect(); s.on = false; cancelAnimationFrame(s.raf); s.raf = 0; };
  }, [pose, run]);

  // 言葉が替わったら、1文字ずつ下から出す
  useLayoutEffect(() => {
    if (S.current.calm) return;
    word.current?.querySelectorAll<HTMLElement>("b").forEach((el, i) =>
      el.animate([{ transform: "translateY(105%)" }, { transform: "none" }], { duration: 460, delay: i * 36, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" }));
  }, [read.word]);

  // 近づいたら止まって待つ（動いている点は、つかもうとすると逃げる）
  const near = (e: PointerEvent<HTMLElement>) => {
    const s = S.current;
    if (s.mode === "drag" || e.pointerType === "touch") return;
    const r = dot.current!.getBoundingClientRect();
    const d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
    if (s.wait < 0 && d < 190) s.wait = Math.max(0, performance.now() - s.t0);
    else if (s.wait >= 0 && d > 230) s.wait = -1;
  };
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    const s = S.current;
    e.currentTarget.setPointerCapture(e.pointerId);
    const now = at(s.path, s.wait >= 0 ? s.wait : performance.now() - s.t0);
    s.wait = -1;
    s.ox = e.clientX - now.x; s.oy = e.clientY - now.y;
    s.mode = "drag"; s.t0 = performance.now(); s.rec = [{ t: 0, x: now.x, y: now.y }];
    s.on = true; setHeld(true); run();
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const s = S.current;
    if (s.mode !== "drag") return;
    const list = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const p of list.length ? list : [e.nativeEvent]) {
      const t = Math.max(s.rec[s.rec.length - 1].t + 1, p.timeStamp - s.t0);
      s.rec.push({ t, x: p.clientX - s.ox, y: p.clientY - s.oy });
    }
    if (s.calm) pose(s.rec, 1e6);
  };
  const up = () => {
    const s = S.current;
    if (s.mode !== "drag") return;
    setHeld(false);
    s.rec.push({ ...s.rec[s.rec.length - 1], t: Math.max(performance.now() - s.t0, s.rec[s.rec.length - 1].t + 1) });
    const r = readGesture(s.rec);
    // 置いた場所ではなく元の場所へもどるよう、軌跡の真ん中を点の定位置に合わせ直す
    const xs = s.rec.map((p) => p.x), ys = s.rec.map((p) => p.y);
    const mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2;
    // くり返して見せるときは、左右の文章に重ならない大きさに収める（数値の読みは元の大きさのまま）
    const room = innerWidth < 900 ? innerWidth / 2 - 62 : Math.min(230, innerWidth * 0.16);
    const k = Math.min(1, room / Math.max(1, (Math.max(...xs) - Math.min(...xs)) / 2), 78 / Math.max(1, (Math.max(...ys) - Math.min(...ys)) / 2));
    s.path = s.rec.map((p) => ({ t: p.t, x: (p.x - mx) * k, y: (p.y - my) * k }));
    s.mode = "mine"; s.t0 = performance.now() + 250;
    if (s.calm) pose(s.path, 1e6);
    setRead(r); setMine(true); setCopied(false); onFind(r);
  };
  const key = (e: KeyboardEvent) => {
    // キーボードでは、お手本を順に選んで探せる
    const s = S.current;
    if (e.key !== "Enter" && e.key !== " " && e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    if (e.key.startsWith("Arrow")) { s.idx = (s.idx + (e.key === "ArrowRight" ? 1 : s.set.length - 1)) % s.set.length; s.path = s.set[s.idx]; s.mode = "mine"; s.t0 = performance.now(); setRead(readGesture(s.path)); setMine(true); }
    else { const r = readGesture(s.path); setMine(true); s.mode = "mine"; onFind(r); }
  };
  const clear = () => { const s = S.current; s.mode = "idle"; s.t0 = performance.now(); setMine(false); onFind(null); };
  const copy = async () => {
    try { await navigator.clipboard.writeText(`要素を「${read.word}」と動かしてください。${read.text}。`); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch {}
  };

  return (
    <section ref={root} className="pad" style={{ "--n": Math.max(3, n) } as React.CSSProperties} data-held={held || undefined} data-mine={mine || undefined} onPointerMove={near} onPointerLeave={() => { S.current.wait = -1; }}>
      <canvas ref={cv} aria-hidden="true" />
      <div className="pad-h">
        <h1>動きの伝え方辞典</h1>
        <p className="pad-lead">言葉にできない動きは、<br />手でやってみせてください。</p>
        <p className="pad-sub">点をつかんで動かすと、言葉と数値に訳して、<br className="pc" />{count}の動きから近いものを探します。</p>
      </div>
      <p ref={word} className="pad-w" aria-hidden="true">
        {Array.from(read.word).map((c, i) => <i key={i}><span><b key={read.word + i}>{c}</b></span></i>)}
      </p>
      <div className="pad-r" aria-live={mine ? "polite" : "off"}>
        <p className="pad-k">{mine ? "いまの動きを、言葉にすると" : "この動きを、言葉にすると"}</p>
        <p className="pad-t"><span className="vh">{read.word}。</span>{read.text}。</p>
        <div className="pad-b">
          <button type="button" className="btn" onClick={copy}>{copied ? "コピーしました" : "この言葉をコピー"}</button>
          {mine ? <button type="button" className="lnk" onClick={clear}>やり直す</button> : <button type="button" className="lnk" onClick={() => { const s = S.current; s.mode = "mine"; setMine(true); onFind(readGesture(s.path)); }}>「{feelOf(read.feel).ja}」を見る</button>}
        </div>
      </div>
      <button ref={dot} type="button" className="pad-d" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
        aria-label="点をつかんで動きをやってみせる。左右キーでお手本を選び、エンターで探す">
        <span>つかむ</span>
      </button>
    </section>
  );
}
