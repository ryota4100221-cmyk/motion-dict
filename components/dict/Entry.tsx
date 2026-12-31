"use client";
// 項目＝対訳の見開き。左（黒）が動き、右（白）が言葉。
// 指示文の中の数字は、そのままつまんで左右に動かせる（左の動きと下のつまみに連動する）。
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import EntryTitle from "@/components/site/EntryTitle";
import { feelOf } from "@/lib/feel";
import { BASE, cardSet, entryHref, feelHref, placeHref, PLACES, posterOf, videoOf } from "@/lib/site";
import type { Full, Mini } from "@/lib/siteData";
import type { DemoParam } from "@/lib/types";

const fmt = (p: DemoParam, v: number) => (p.options ? (p.options[Math.round(v)] ?? String(v)) : v.toFixed((String(p.step).split(".")[1] ?? "").length));
const label = (s: string): [string, string] => { const m = s.match(/^([^(（]+)[(（](.*)[)）]\s*$/); return m ? [m[1].trim(), m[2].trim()] : [s, ""]; };
const unitOf = (s: string) => s.match(/(?:^|[\s(（])(px\/s|px|ms|s|%|deg|em|vh|vw|fps)[)）]?$/)?.[1] ?? "";
const clampStep = (p: DemoParam, v: number) => { const n = Math.round((v - p.min) / p.step) * p.step + p.min; return Math.min(p.max, Math.max(p.min, Number(n.toFixed(6)))); };
const plain = (t: string) => t.replace(/\*\*|`/g, ""); // 指示文の Markdown の印は、表示では外す（コピーには残す）
const quote = (t: string) => plain(t).trim().replace(/^[「『]([\s\S]*)[」』]$/, "$1");

// 前後の項目へ行って戻っても、決めた数値を残す（同じページを開いている間）
const kept = new Map<string, Record<string, number>>();

const TARGETS = [
  ["", "指定なし", ""],
  ["css", "CSS + JS", "実装は素のHTML / CSS / JavaScript（ライブラリなし）で書いてください。"],
  ["gsap", "GSAP", "実装は GSAP（必要なら ScrollTrigger）で書いてください。"],
  ["react", "React + Motion", "実装は React + Motion（旧 Framer Motion）のコンポーネントとして書いてください。"],
  ["framer", "Framer", "実装は Framer のコードコンポーネント（addPropertyControls で数値を調整可能に）として書いてください。"],
] as const;

/** 文の中の数字。つまんで左右、または矢印キーで変える */
function Num({ p, v, unit, set }: { p: DemoParam; v: number; unit: string; set: (v: number) => void }) {
  const d = useRef<{ x: number; v: number } | null>(null);
  const span = p.options ? 34 * (p.max - p.min || 1) : 260;
  return (
    <span
      className="num" role="slider" tabIndex={0} aria-label={p.label} aria-valuemin={p.min} aria-valuemax={p.max} aria-valuenow={v} aria-valuetext={fmt(p, v) + unit}
      onPointerDown={(e: PointerEvent<HTMLSpanElement>) => { if (e.pointerType === "touch") return; e.preventDefault(); e.currentTarget.focus(); e.currentTarget.setPointerCapture(e.pointerId); d.current = { x: e.clientX, v }; }}
      onPointerMove={(e: PointerEvent) => { if (d.current) set(clampStep(p, d.current.v + ((e.clientX - d.current.x) / span) * (p.max - p.min))); }}
      onPointerUp={() => { d.current = null; }} onPointerCancel={() => { d.current = null; }}
      onKeyDown={(e: KeyboardEvent) => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); set(clampStep(p, v + k * p.step)); } }}
    >{fmt(p, v)}{unit}</span>
  );
}

type Props = {
  d: Full; over?: boolean; from?: () => DOMRect | null;
  near?: { prev: string; next: string } | null; onGo?: (slug: string) => void; onClose?: () => void;
};
export default function Entry(props: Props) {
  // 項目が替わったら中身は作り直す（値・録画・見出しの演技を持ち越さない）
  return <Sheet key={props.d.slug} {...props} />;
}

function Sheet({ d, over, from, near, onGo, onClose }: Props) {
  const [vals, setVals] = useState<Record<string, number>>(() => kept.get(d.slug) ?? Object.fromEntries(d.params.map((p) => [p.key, p.default])));
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  const [vid, setVid] = useState(false);
  const [boot, setBoot] = useState(false);
  const [full, setFull] = useState(false); // つまみの説明を全文で出すか（既定は1行）
  const [note, setNote] = useState(0); // 説明を出しているつまみ（PC は1つずつ・スマホは全部）
  const [hint, setHint] = useState("");
  const [target, setTarget] = useState("");
  const [copied, setCopied] = useState<"" | "ok" | "ng">("");
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const dirty = d.params.some((p) => vals[p.key] !== p.default);

  /* ── 開く・閉じる ── */
  useLayoutEffect(() => {
    if (!over) return;
    const el = root.current!, r0 = from?.();
    document.documentElement.classList.add("lock");
    el.focus({ preventScroll: true });
    if (r0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const s = stage.current!, r = s.getBoundingClientRect(), ease = "cubic-bezier(.2,.85,.2,1)";
      s.animate([{ transformOrigin: "0 0", transform: `translate(${r0.left - r.left}px,${r0.top - r.top}px) scale(${r0.width / r.width},${r0.height / r.height})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 560, easing: ease });
      el.animate([{ backgroundColor: "rgba(245,245,245,0)" }, { backgroundColor: "rgba(245,245,245,1)" }], { duration: 260, easing: "linear" });
      el.querySelectorAll<HTMLElement>("[data-in]").forEach((x) => x.animate([{ transform: "translateY(24px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 560, delay: 120, easing: ease, fill: "backwards" }));
    }
    return () => document.documentElement.classList.remove("lock");
  }, [over, from]);

  /* ── 左の舞台：まず録画のループ、触ったら本物に切り替える ── */
  useEffect(() => { const t = setTimeout(() => setBoot(true), over ? 650 : 150); return () => clearTimeout(t); }, [over]);
  const now = useRef(vals);
  const send = useCallback((v: Record<string, number>, replay = false) => frame.current?.contentWindow?.postMessage({ type: "md:params", values: v, replay }, "*"), []);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      if (e.data?.type === "md:ready") { setReady(true); send(now.current); }
      if (e.data?.type === "md:interact") setLive(true);
      if (e.data?.type === "md:hint") setHint(String(e.data.text).slice(0, 160));
    };
    addEventListener("message", on);
    return () => removeEventListener("message", on);
  }, [send]);
  const showLive = live && ready;
  useEffect(() => { const v = video.current; if (!v) return; if (showLive) v.pause(); else if (!matchMedia("(prefers-reduced-motion: reduce)").matches) v.play().catch(() => {}); }, [showLive, boot]);

  /* ── 値 ── */
  const tell = useCallback((reason: "sync" | "release", v: Record<string, number>) => {
    const detail = { slug: d.slug, values: v, params: d.params, reason };
    (window as unknown as { __mdLab: unknown }).__mdLab = detail;
    dispatchEvent(new CustomEvent("md:lab", { detail }));
  }, [d]);
  const set = useCallback((k: string, v: number) => {
    const n = { ...now.current, [k]: v };
    if (n[k] === now.current[k]) return;
    now.current = n; kept.set(d.slug, n); setVals(n); setLive(true); send(n, true); tell("sync", n);
  }, [d.slug, send, tell]);
  const reset = () => { kept.delete(d.slug); const n = Object.fromEntries(d.params.map((p) => [p.key, p.default])); now.current = n; setVals(n); send(n, true); tell("release", n); };
  useEffect(() => {
    // 共有されたURLの値（?duration=0.5）から始める
    const u = new URLSearchParams(location.search), n = { ...now.current };
    let hit = false;
    for (const p of d.params) {
      const s = u.get(p.key); if (s == null) continue;
      const v = p.options ? p.options.indexOf(s) : Number(s);
      if (Number.isFinite(v) && v >= p.min && v <= p.max) { n[p.key] = v; hit = true; }
    }
    if (hit) { now.current = n; setVals(n); setLive(true); }
    tell("sync", now.current);
  }, [d, tell]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => {
      const u = new URL(location.href);
      for (const p of d.params) if (vals[p.key] === p.default) u.searchParams.delete(p.key); else u.searchParams.set(p.key, fmt(p, vals[p.key]));
      history.replaceState(history.state, "", u);
    }, 250);
    return () => clearTimeout(t);
  }, [vals, d]);

  /* ── 指示文 ── */
  const by = useMemo(() => Object.fromEntries(d.params.map((p) => [p.key, p])), [d]);
  const lines = useMemo(() => d.prompt.replace(/\n[ \t]+(?![-・\s])/g, "").split("\n").filter((l) => l.trim()).map((l) => ({ li: /^\s*[-・]\s/.test(l), raw: l, parts: l.replace(/^\s*[-・]\s/, "").split(/(\{\{\w+\}\}(?:px|ms|s|%|deg)?)/).filter(Boolean) })), [d]);
  const copy = async () => {
    const body = d.prompt.replace(/\{\{(\w+)\}\}/g, (m, k: string) => (by[k] ? fmt(by[k], vals[k]) : m));
    const add = TARGETS.find((t) => t[0] === target)![2];
    try { await navigator.clipboard.writeText(add ? `${body}\n\n${add}` : body); setCopied("ok"); } catch { setCopied("ng"); }
    setTimeout(() => setCopied(""), 1800);
  };
  const copyText = copied === "ok" ? "コピーしました" : copied === "ng" ? "コピーできませんでした" : "指示文をコピー";

  /* ── 移動 ── */
  const nav = (s: string) => (e: { preventDefault(): void; metaKey?: boolean; ctrlKey?: boolean }) => { if (!onGo || e.metaKey || e.ctrlKey) return; e.preventDefault(); onGo(s); };
  const prev = near?.prev ?? d.prev.slug, next = near?.next ?? d.next.slug;
  useEffect(() => {
    const k = (e: globalThis.KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape" && over) { onClose?.(); return; }
      if (/INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName) || (e.target as HTMLElement).getAttribute?.("role") === "slider") return;
      const s = e.key === "ArrowRight" ? next : e.key === "ArrowLeft" ? prev : "";
      if (!s) return;
      if (onGo) onGo(s); else location.href = entryHref(s);
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [over, onClose, onGo, next, prev]);

  const card = (m: Mini) => (
    <a key={m.slug} className="t" href={entryHref(m.slug)} onClick={nav(m.slug)} style={{ ...(m.dim ? { "--lift": m.dim } : {}), ...(m.zoom > 1 ? { "--z": m.zoom } : {}) } as React.CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <span className="t-v"><img src={posterOf(m.slug)} srcSet={m.big ? undefined : cardSet(m.slug)} sizes="(max-width:899px) 44vw, 240px" alt="" width={1440} height={810} loading="lazy" decoding="async" /></span>
      <span className="t-n">{m.ja.replace(/[（(].*$/, "")}</span>
      <span className="t-f">{m.word}</span>
    </a>
  );

  return (
    <div ref={root} className={over ? "en en-over" : "en"} {...(over ? { role: "dialog", "aria-modal": true, "aria-label": d.ja, tabIndex: -1 } : {})}>
        <div className="en-bar">
          <a href={`${BASE}/`} onClick={(e) => { if (over && !e.metaKey && !e.ctrlKey) { e.preventDefault(); onClose?.(); } }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 8H2M7 3 2 8l5 5" /></svg>
            一覧へ
          </a>
          <b className="pc">動きの伝え方辞典</b>
          <span>
            <a href={entryHref(prev)} onClick={nav(prev)} aria-label="前へ（前の動き）">前へ</a>
            <a href={entryHref(next)} onClick={nav(next)} aria-label="次へ（次の動き）">次へ</a>
          </span>
        </div>
      <div className="en-l">
        <div className="en-s" ref={stage} style={d.dim ? ({ "--lift": d.dim } as React.CSSProperties) : undefined} onPointerEnter={(e) => { if (e.pointerType !== "touch") setLive(true); }}>
          {boot ? <iframe ref={frame} src={`${BASE}/stage/${d.slug}/`} title={`${d.ja}のデモ（触れます）`} /> : null}
          <div className="en-rec" data-off={showLive || undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={posterOf(d.slug)} srcSet={d.big ? undefined : cardSet(d.slug)} sizes="(max-width:899px) 100vw, 780px" fetchPriority="high" alt={`${d.ja}の見本`} width={1440} height={810} />
            <video ref={video} src={videoOf(d.slug)} muted loop playsInline preload="auto" aria-hidden="true" data-on={vid || undefined}
              onLoadedMetadata={(e) => { if (d.at) e.currentTarget.currentTime = d.at; }} onPlaying={() => requestAnimationFrame(() => setVid(true))} />
          </div>
        </div>
        <p className="en-tip"><b>{/^操作不要|^自動/.test(hint) ? "自動で動きます" : "触れます"}</b>{plain(hint).replace(/^操作不要[(（]?(.*?)[)）]?$/, "$1").replace(/^(PC|操作)\s*[:：]\s*/, "")}</p>
        <div className="en-p" data-in="" data-full={full || undefined}>
          {d.params.map((p, pi) => {
            const [k, j] = label(p.label), u = p.options ? "" : unitOf(j || p.label), v = vals[p.key];
            return (
              <div key={p.key} className="pr" data-on={pi === note || undefined} onPointerEnter={() => setNote(pi)} onFocus={() => setNote(pi)}>
                <div className="pr-h"><span>{(u ? j.replace(new RegExp(`\\s*${u}$`), "") : j) || k}</span><code>{k}</code>{p.options ? null : <output>{fmt(p, v)}<small>{u}</small></output>}</div>
                {p.options ? (
                  <div className="pr-o" role="group" aria-label={p.label}>{p.options.map((o, i) => <button key={o} type="button" aria-pressed={Math.round(v) === i} onClick={() => { set(p.key, i); tell("release", now.current); }}>{o}</button>)}</div>
                ) : (
                  <input type="range" min={p.min} max={p.max} step={p.step} value={v} aria-label={p.label} style={{ "--r": (v - p.min) / (p.max - p.min || 1) } as React.CSSProperties}
                    onChange={(e) => set(p.key, Number(e.target.value))} onPointerUp={() => tell("release", now.current)} onKeyDown={(e) => e.stopPropagation()} />
                )}
                <p>{plain(p.desc)}</p>
              </div>
            );
          })}
          <button type="button" className="lnk pr-f" aria-expanded={full} onClick={() => setFull(!full)}>{full ? "説明をたたむ" : "つまみの説明をすべて見る"}</button>
          <button type="button" className="lnk pr-r" onClick={reset} disabled={!dirty}>数値をもとにもどす</button>
        </div>
      </div>

      <div className="en-r" data-in="side">
        <header className="en-h">
          <p className="en-k"><a href={feelHref(d.feel[0])}>{feelOf(d.feel[0]).ja}</a><a href={placeHref(d.cat)}>{PLACES[d.cat] ?? d.cat}</a></p>
          <EntryTitle slug={d.slug} nameJa={d.ja} nameEn={d.en.split(" / ")[0]} category={d.cat} paramsJson={JSON.stringify(d.params)} titleAct={d.titleAct} />
          <p className="en-a">{[...d.en.split(" / ").slice(1), ...d.alias].map((a) => <span key={a}>{a}</span>)}</p>
          <p className="en-lede">{plain(d.lede)}</p>
        </header>
        <section className="en-m">
          <div className="en-mh">
            <h2>AIへの指示文</h2>
            <p><span className="pc">色のついた数字は、つまんで左右に動かせます。</span><span className="sp">色のついた数字は、下のつまみと連動します。</span></p>
          </div>
          <div className="en-mt" ref={text}>
            {lines.map((l, i) => (
              <p key={i} data-li={l.li || undefined}>
                {l.parts.map((x, j) => { const m = x.match(/^\{\{(\w+)\}\}(.*)$/); const p = m && by[m[1]]; return p ? <Num key={j} p={p} v={vals[p.key]} unit={m[2]} set={(v) => set(p.key, v)} /> : <span key={j}>{plain(x)}</span>; })}
              </p>
            ))}
            {target ? <p className="en-add">{TARGETS.find((t) => t[0] === target)![2]}</p> : null}
          </div>
          <div className="en-mf">
            <label className="sel"><span>書き方：{TARGETS.find((t) => t[0] === target)![1]}</span>
              <select value={target} onChange={(e) => setTarget(e.target.value)} aria-label="何で書いてもらうか">{TARGETS.map((t) => <option key={t[0]} value={t[0]}>{t[1]}</option>)}</select>
            </label>
            <button type="button" className="btn btn-l" data-ok={copied === "ok" || undefined} onClick={copy}><span aria-live="polite">{copyText}</span></button>
          </div>
        </section>
        <section className="en-c">
          <h2>言い方のちがい</h2>
          <div className="say ng"><h3>こう言うと、ずれる</h3><blockquote>{quote(d.ng.say)}</blockquote><p>{plain(d.ng.why)}</p></div>
          <div className="say ok"><h3>こう言えば、伝わる</h3><blockquote>{quote(d.ok.say)}</blockquote><p>{plain(d.ok.why)}</p></div>
        </section>
        <section className="en-v">
          <h2>一緒に覚える言葉</h2>
          <dl>{d.vocab.map((v) => <div key={v.term}><dt>{plain(v.term)}</dt><dd>{plain(v.desc)}</dd></div>)}</dl>
        </section>
        <section className="en-n">
          <h2>近い動き</h2>
          <div className="grid">{d.related.map(card)}</div>
        </section>
      </div>
    </div>
  );
}
