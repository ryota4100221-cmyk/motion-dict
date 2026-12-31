"use client";
// トップの最初の画面：何ができるサイトかを1行で言い、言葉か手で探しはじめられる。下の面に「言い方が変わると、こう変わる」の例を1つ見せる。
import { useEffect, useRef, useState } from "react";
import type { Reading } from "@/lib/feel";
import { cardSet, entryHref, posterOf, videoOf } from "@/lib/site";
import Pad from "./Pad";

export type Sample = { slug: string; ja: string; word: string; ng: string; ok: string; at: number };
const WORDS = ["ふわっと", "ぬるっと", "シュッと", "ゆらゆら", "カチッと"];
const bare = (s: string) => s.trim().replace(/^[「『]([\s\S]*)[」』]$/, "$1");

export default function Hero({ hand, setHand, count, samples, hits, onSearch, onFind, onList }: {
  hand: boolean; setHand: (v: boolean) => void; count: number; samples: Sample[]; hits: number; onSearch: (q: string) => void; onFind: (r: Reading | null) => void; onList: () => void;
}) {
  const [i, setI] = useState(0);
  const [q, setQ] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const s = samples[i];
  useEffect(() => {
    const v = video.current;
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); });
    io.observe(v);
    return () => io.disconnect();
  }, [i, hand]);

  return (
    <section className="hero">
      <h1 className="hero-t"><span className="vh">動きの伝え方辞典 — </span>あの動きを、<br className="sp" />AIに伝わる言葉に。</h1>
      <p className="hero-s">{count}の動きを見て、さわって、<br className="sp" />そのまま使える指示文をコピーできます。</p>
      <form className="hero-q" role="search" onSubmit={(e) => { e.preventDefault(); onSearch(q.trim()); }}>
        <svg width="20" height="20" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="7.5" cy="7.5" r="5.5" /><path d="m12 12 4 4" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ふわっと出る、hover など" aria-label="動きを言葉で探す（トップ）" enterKeyHint="search" autoComplete="off" />
        <button type="submit" className="btn">さがす</button>
      </form>
      <p className="hero-w">{WORDS.map((w) => <button key={w} type="button" onClick={() => { setQ(w); onSearch(w); }}>{w}</button>)}</p>

      <div className="demo">
        <div className="demo-h">
          <div className="seg" role="group" aria-label="例と、手でさがすの切り替え">
            <button type="button" aria-pressed={!hand} onClick={() => setHand(false)}>伝え方の例</button>
            <button type="button" aria-pressed={hand} onClick={() => setHand(true)}>手でさがす</button>
          </div>
          {hand ? <p>言葉が出てこないときは、点をつかんで動かしてください。</p> : (
            <div className="demo-n" role="group" aria-label="例を選ぶ">{samples.map((x, k) => <button key={x.slug} type="button" aria-pressed={k === i} onClick={() => setI(k)}>{x.word}</button>)}</div>
          )}
        </div>
        {hand ? <Pad hits={hits} onFind={onFind} onList={onList} /> : (
          <div className="demo-b">
            <a className="demo-v" href={entryHref(s.slug)} data-s={s.slug} aria-label={`${s.ja}を見る`}>
              <span className="t-v">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={posterOf(s.slug)} srcSet={cardSet(s.slug)} sizes="(max-width:899px) 94vw, 576px" alt={`${s.ja}の見本`} width={1440} height={810} />
                <video key={s.slug} ref={video} src={videoOf(s.slug)} muted loop playsInline preload="metadata" aria-hidden="true" onLoadedMetadata={(e) => { if (s.at) e.currentTarget.currentTime = s.at; }} onPlaying={(e) => e.currentTarget.classList.add("on")} />
              </span>
            </a>
            <div className="demo-w">
              <div><h2>いつもの言い方</h2><p>{bare(s.ng)}</p></div>
              <div data-ok=""><h2>AIに伝わる言い方</h2><p>{bare(s.ok)}</p></div>
              <a className="more" href={entryHref(s.slug)} data-s={s.slug}>{s.ja}を見る</a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
