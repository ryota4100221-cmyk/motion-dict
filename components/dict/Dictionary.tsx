"use client";
import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { FEELS, feelOf, type Reading } from "@/lib/feel";
import { BASE, cardSet, entryHref, entryTitle, PLACES, posterOf, videoOf } from "@/lib/site";
import { buildIndex, fold, search } from "@/lib/search";
import type { Full, Row } from "@/lib/siteData";
import Entry from "./Entry";
import Hero, { type Sample } from "./Hero";
import { wake } from "./wake";

const slugIn = (path: string) => path.match(/\/entries\/([a-z0-9-]+)/)?.[1] ?? "";

const vars = (r: { dim: number; zoom: number }) => ({ ...(r.dim ? { "--lift": r.dim } : {}), ...(r.zoom > 1 ? { "--z": r.zoom } : {}) }) as React.CSSProperties;
const short = (s: string) => s.replace(/[（(].*$/, "");
const CARD = "(max-width:899px) 46vw, 352px";
const SHOW = 6; // 仲間ごとに最初に見せる数。残りはその場で開く

function Tile({ r, first }: { r: Row; first?: boolean }) {
  return (
    <a className="t" href={entryHref(r.slug)} data-s={r.slug} data-v={videoOf(r.slug)} data-at={r.at} style={vars(r)}>
      <span className="t-v">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={posterOf(r.slug)} srcSet={r.big ? undefined : cardSet(r.slug)} sizes={CARD} alt="" width={1440} height={810} loading={first ? "eager" : "lazy"} decoding={first ? "sync" : "async"} />
      </span>
      <span className="t-n">{short(r.ja)}</span>
      <span className="t-f">{r.word}</span>
    </a>
  );
}

export default function Dictionary({ rows, samples }: { rows: Row[]; samples: Sample[] }) {
  const [q, setQ] = useState("");
  const [feel, setFeel] = useState("");
  const [place, setPlace] = useState("");
  const [hand, setHand] = useState<Reading | null>(null);
  const [byHand, setByHand] = useState(false); // トップの面が「手でさがす」になっているか
  const [more, setMore] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<Full | null>(null);
  const dq = useDeferredValue(q);
  const wall = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const from = useRef<DOMRect | null>(null);
  const cache = useRef(new Map<string, Promise<Full>>());

  const index = useMemo(() => buildIndex(rows), [rows]);
  const list = useMemo(() => {
    let l = dq.trim() ? search(index, dq) : rows;
    if (place) l = l.filter((r) => r.cat === place);
    if (feel) l = l.filter((r) => r.feel.includes(feel));
    if (!dq.trim() && feel) {
      // 手ぶりで出た言葉（例：ガタガタ）にぴったりのもの → その仲間が主のもの → ほか
      const w = hand ? fold(hand.word).slice(0, 3) : "";
      const rank = (r: Row) => (r.feel[0] === feel ? 0 : 2) + (w && r.alias.some((a) => fold(a).startsWith(w)) ? 0 : 1);
      l = [...l].sort((a, b) => rank(a) - rank(b));
    }
    return l;
  }, [rows, index, dq, feel, place, hand]);
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of rows) if (!place || r.cat === place) c[r.feel[0]] = (c[r.feel[0]] ?? 0) + 1;
    return c;
  }, [rows, place]);
  const filtered = !!(dq || feel);
  const main = feel && !dq ? list.filter((r) => r.feel[0] === feel) : list, side = feel && !dq ? list.filter((r) => r.feel[0] !== feel) : [];
  const groups = useMemo(() => (filtered ? [] : FEELS.map((f) => {
    const l = list.filter((r) => r.feel[0] === f.id).sort((a, b) => Math.min(1, a.alias.indexOf(a.word)) - Math.min(1, b.alias.indexOf(b.word)));
    // 先頭＝その擬音らしいものの中で、いちばん絵が強いもの
    const face = l.slice(0, 12).sort((a, b) => b.ink * b.zoom ** 2 - a.ink * a.zoom ** 2)[0];
    const all = face ? [face, ...l.filter((r) => r !== face)] : [];
    return { f, all, show: all.slice(0, SHOW), rest: all.slice(SHOW) };
  }).filter((g) => g.all.length)), [filtered, list]);
  // 見開きの前後は、いま見えている並びの順
  const order = useMemo(() => (filtered ? list : groups.flatMap((g) => g.all)).map((r) => r.slug), [filtered, list, groups]);

  useEffect(() => wake(wall.current!), []);
  // いま見ている章に、帯で印をつける
  const [here, setHere] = useState("");
  useEffect(() => {
    if (filtered) return;
    const heads = [...wall.current!.querySelectorAll<HTMLElement>("section > .gh")];
    let raf = 0;
    const see = () => { raf = 0; let id = ""; for (const h of heads) if (h.getBoundingClientRect().top < innerHeight * 0.45) id = h.dataset.feel!; if (scrollY < 200) id = ""; setHere(id); };
    const on = () => { if (!raf) raf = requestAnimationFrame(see); };
    addEventListener("scroll", on, { passive: true });
    on();
    return () => { removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, [filtered, groups]);
  useEffect(() => {
    const b = bar.current?.querySelector<HTMLElement>("[data-here]"), f = b?.parentElement;
    if (b && f && f.scrollWidth > f.clientWidth) f.scrollTo({ left: b.offsetLeft - f.offsetLeft - 40, behavior: "smooth" });
  }, [here]);

  /* ── 並び替え：残るものは今の場所から滑って動く ── */
  const before = useRef<Map<string, DOMRect> | null>(null);
  const snap = useCallback(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const m = new Map<string, DOMRect>();
    wall.current?.querySelectorAll<HTMLElement>(".t").forEach((el) => { const r = el.getBoundingClientRect(); if (r.bottom > -200 && r.top < innerHeight + 200) m.set(el.dataset.s!, r); });
    before.current = m;
  }, []);
  useLayoutEffect(() => {
    const m = before.current;
    before.current = null;
    if (!m) return;
    let i = 0;
    wall.current?.querySelectorAll<HTMLElement>(".t").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top > innerHeight || r.bottom < 0) return;
      const o = m.get(el.dataset.s!);
      const opt = { duration: 520, delay: Math.min(i++, 14) * 16, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" as const };
      if (o) el.animate([{ transformOrigin: "0 0", transform: `translate(${o.left - r.left}px,${o.top - r.top}px) scale(${o.width / r.width})` }, { transformOrigin: "0 0", transform: "none" }], opt);
      else el.animate([{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }], opt);
    });
  }, [list, filtered, more]);

  /** 絞り込んだら、一覧の頭が帯のすぐ下に来るように */
  const toTop = useCallback((force = false) => {
    requestAnimationFrame(() => {
      const b = bar.current!, y = b.parentElement!.getBoundingClientRect().top + scrollY - (innerWidth < 900 ? 64 : 88);
      if (force || scrollY > y) scrollTo({ top: y, behavior: force && scrollY < y && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
    });
  }, []);
  const url = useCallback((n: { q?: string; feel?: string; place?: string }) => {
    const u = new URLSearchParams();
    if (n.q) u.set("q", n.q);
    if (n.feel) u.set("feel", n.feel);
    if (n.place) u.set("cat", n.place);
    const s = u.toString();
    history.replaceState(history.state, "", `${BASE}/${s ? `?${s}` : ""}`);
  }, []);
  const pickFeel = (id: string) => { snap(); const v = feel === id ? "" : id; setFeel(v); setHand(null); url({ q, feel: v, place }); toTop(true); };
  const pickPlace = (v: string) => { snap(); setPlace(v); url({ q, feel, place: v }); toTop(true); };
  const type = (v: string) => { snap(); setQ(v); if (v) { setFeel(""); setHand(null); } url({ q: v, feel: v ? "" : feel, place }); toTop(!!v); };
  const firstTile = () => { const a = wall.current?.querySelector<HTMLElement>("a.t"); a?.focus({ preventScroll: true }); };
  const submit = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || (e.key !== "Enter" && e.key !== "ArrowDown")) return;
    e.preventDefault(); toTop(true);
    if (matchMedia("(pointer: coarse)").matches) e.currentTarget.blur(); else firstTile();
  };
  const clear = () => { snap(); setQ(""); setFeel(""); setPlace(""); setHand(null); url({}); toTop(); };
  const found = useCallback((r: Reading | null) => { snap(); setQ(""); setPlace(""); setHand(r); setFeel(r?.feel ?? ""); url({ feel: r?.feel }); }, [snap, url]);

  // 共有されたURL（?q= / ?feel= / ?cat=）から始める
  useEffect(() => {
    const u = new URLSearchParams(location.search), f = u.get("feel") ?? "", c = u.get("cat") ?? "";
    /* eslint-disable react-hooks/set-state-in-effect */
    if (u.get("q")) setQ(u.get("q")!);
    if (FEELS.some((x) => x.id === f)) setFeel(f);
    if (PLACES[c]) setPlace(c);
    /* eslint-enable react-hooks/set-state-in-effect */
    if (u.get("q") || f || PLACES[c]) toTop(true);
  }, [toTop]);

  /* ── 見開き ── */
  const load = useCallback((s: string) => {
    let p = cache.current.get(s);
    if (!p) { p = fetch(`${BASE}/data/${s}.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Full>; }); p.catch(() => cache.current.delete(s)); cache.current.set(s, p); }
    return p;
  }, []);
  const go = useCallback((s: string, how: "push" | "none" = "push") => {
    load(s).then((d) => {
      if (how !== "none") history.pushState({ ...history.state, md: (history.state?.md ?? 0) + 1 }, "", entryHref(s)); // md＝一覧から何項目ぶん進んだか
      setOpen(d);
      document.title = entryTitle(d.ja, d.en);
    }).catch(() => { location.href = entryHref(s); });
  }, [load]);
  const opener = useRef<HTMLElement | null>(null);
  const title = useRef("");
  useEffect(() => {
    title.current = document.title;
    const pop = () => { const s = slugIn(location.pathname); if (s) go(s, "none"); else { setOpen(null); document.title = title.current; requestAnimationFrame(() => opener.current?.focus({ preventScroll: true })); } };
    addEventListener("popstate", pop);
    return () => removeEventListener("popstate", pop);
  }, [go]);
  const click = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-s]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    from.current = a.querySelector(".t-v")?.getBoundingClientRect() ?? null;
    opener.current = a;
    go(a.dataset.s!);
  };
  const takeFrom = useCallback(() => { const r = from.current; from.current = null; return r; }, []);
  const warm = (e: { target: EventTarget }) => { const a = (e.target as HTMLElement).closest?.<HTMLAnchorElement>("a[data-s]"); if (a) load(a.dataset.s!).catch(() => {}); };

  // 「/」で検索へ
  useEffect(() => {
    const k = (e: globalThis.KeyboardEvent) => {
      if (open || e.metaKey || e.ctrlKey || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return;
      if (e.key === "/") { e.preventDefault(); input.current?.focus(); }
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [open]);
  const near = open ? (() => { const i = order.indexOf(open.slug); return i < 0 ? null : { prev: order[(i - 1 + order.length) % order.length], next: order[(i + 1) % order.length] }; })() : null;

  const head = dq ? <><b>{dq}</b><em>の動き</em></> : hand ? <><b>{hand.word}</b><em>に近い動き</em></> : feel ? feelOf(feel).ja : null;
  return (
    <>
      <div inert={!!open} onClick={click} onPointerOver={warm} onFocus={warm}>
        <Hero hand={byHand} setHand={setByHand} count={rows.length} samples={samples} hits={main.length} onSearch={(v) => { type(v); toTop(true); }} onFind={found} onList={() => toTop(true)} />
        <div className="body" id="list">
          <div className="bar" ref={bar} role="search">
            <label className="bar-q">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="7.5" cy="7.5" r="5.5" /><path d="m12 12 4 4" /></svg>
              <input ref={input} type="search" value={q} onChange={(e) => type(e.target.value)} onKeyDown={submit} placeholder="言葉でさがす" aria-label="動きを言葉で探す" enterKeyHint="search" autoComplete="off" />
            </label>
            <label className="bar-p" data-on={place ? "" : undefined}>
              <span>{place ? PLACES[place] : "使う場所"}</span>
              <select value={place} onChange={(e) => pickPlace(e.target.value)} aria-label="使う場所で絞り込む">
                <option value="">すべての場所</option>
                {Object.entries(PLACES).filter(([k]) => rows.some((r) => r.cat === k)).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <div className="bar-f" role="group" aria-label="感じで絞り込む">
              <button type="button" className="bar-a" aria-pressed={!filtered && !place} onClick={() => { clear(); toTop(true); }}>すべて<span>{rows.length}</span></button>
              {FEELS.map((f) => (
                <button key={f.id} type="button" data-feel={f.id} aria-pressed={feel === f.id} data-here={(!filtered && here === f.id) || undefined} disabled={!counts[f.id]} onClick={() => pickFeel(f.id)}>{f.ja}<span>{counts[f.id] ?? 0}</span></button>
              ))}
            </div>
          </div>
          <div className="wall" ref={wall}>
            {filtered || place ? (
              <div className="wall-h">
                <p aria-live="polite"><strong>{head || PLACES[place]}</strong><span>{feel && !dq ? list.filter((r) => r.feel[0] === feel).length : list.length}</span>{head && place ? <em>{PLACES[place]}</em> : null}</p>
                {hand ? <p className="wall-s">{hand.text}。</p> : feel && !dq ? <p className="wall-s">{feelOf(feel).line}</p> : null}
                <button type="button" className="lnk" onClick={clear}>すべての動きにもどす</button>
              </div>
            ) : null}
            {filtered ? (
              list.length ? (
                <>
                  <div className="grid">{main.map((r, i) => <Tile key={r.slug} r={r} first={i < 6} />)}</div>
                  {side.length ? <><h2 className="near">近い動き<span>{side.length}</span></h2><div className="grid">{side.map((r) => <Tile key={r.slug} r={r} />)}</div></> : null}
                </>
              ) : (
                <div className="none">
                  <p>その言葉の動きは、まだありません。</p>
                  <button type="button" className="btn" onClick={() => { clear(); setByHand(true); requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector(".demo")?.scrollIntoView({ block: "start", behavior: "instant" }))); }}>手で動かしてさがす</button>
                </div>
              )
            ) : groups.map(({ f, all, show, rest }, gi) => (
              <section key={f.id} aria-labelledby={`f-${f.id}`}>
                <div className="gh" data-feel={f.id}>
                  <h2 id={`f-${f.id}`}>{Array.from(f.ja).map((c, i) => <i key={i} style={{ "--i": i } as React.CSSProperties}>{c}</i>)}</h2>
                  <span>{all.length}</span>
                  <p>{f.line}</p>
                </div>
                <div className="grid">
                  {show.map((r, i) => <Tile key={r.slug} r={r} first={!gi && i < 3} />)}
                  {rest.map((r) => <span key={r.slug} className="t-w" hidden={!more[f.id]}><Tile r={r} /></span>)}
                </div>
                {rest.length ? <button type="button" className="btn btn-w" aria-expanded={!!more[f.id]} onClick={() => setMore((m) => ({ ...m, [f.id]: !m[f.id] }))}>{more[f.id] ? "たたむ" : `「${f.ja}」の残り${rest.length}件を見る`}</button> : null}
              </section>
            ))}
          </div>
        </div>
      </div>
      {open ? <Entry d={open} over from={takeFrom} near={near} onGo={(s) => go(s)} onClose={() => history.go(-(history.state?.md || 1))} /> : null}
    </>
  );
}
