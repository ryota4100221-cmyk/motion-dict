"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./ScrollingScreenshot.module.css";

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(REDUCE_QUERY);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(REDUCE_QUERY).matches,
    () => false
  );
}

// content/scrolling-screenshot.ts の easing の options と同じ並び
const EASINGS = ["linear", "ease-in-out", "cubic-bezier(0.45, 0, 0.55, 1)"];

// 枠の中を送られる「縦に長いページ」の中身。写真は紙と活字のモノクロ(photo-xx)。
// 同じ章の直前(ken-burns)が photo-05 なので、それ以外を使う
const INDEX_ROWS = [
  ["041", "Ken Burns"],
  ["042", "Parallax"],
  ["043", "Rack focus"],
  ["044", "Lightbox"],
  ["045", "Cover flow"],
] as const;

// 1周 = 下へ送る → 下端で溜め → 上へ戻す → 上端で溜め。
// 片道の2区間にだけ easing を書く(animate() の easing オプションは1周全体に掛かるので使わない)
function cycle(dist: number, d: number, h: number, ease: string): Keyframe[] {
  const t = 2 * d + 2 * h;
  return [
    { offset: 0, transform: "translateY(0px)", easing: ease },
    { offset: d / t, transform: `translateY(${dist}px)`, easing: "linear" },
    { offset: (d + h) / t, transform: `translateY(${dist}px)`, easing: ease },
    { offset: (2 * d + h) / t, transform: "translateY(0px)", easing: "linear" },
    { offset: 1, transform: "translateY(0px)" },
  ];
}

export default function ScrollingScreenshot({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const animsRef = useRef<Animation[]>([]);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);

  const duration = params.duration;
  const hold = params.hold;
  const ease = EASINGS[Math.round(params.easing)] ?? EASINGS[2];

  useEffect(() => {
    const vp = viewportRef.current;
    const page = pageRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!vp || !page || !track || !thumb) return;

    const build = () => {
      // 作り直しても進み具合(1周の中の割合)は保つ
      const old = animsRef.current[0];
      const oldT = old ? Number(old.effect?.getTiming().duration) || 0 : 0;
      const frac = old && oldT > 0 ? ((Number(old.currentTime) || 0) % oldT) / oldT : 0;
      animsRef.current.forEach((a) => a.cancel());
      animsRef.current = [];

      // 送る距離 = ページの高さ − 枠の高さ(実測px)
      const pageH = page.offsetHeight;
      const vpH = vp.clientHeight;
      const dist = Math.max(0, pageH - vpH);
      // スクロールバーのつまみ: 見えている割合の長さ。トラックの残りを同じタイミングで動かす
      const trackH = track.clientHeight;
      const thumbH = pageH > 0 ? Math.max(14, (trackH * vpH) / pageH) : trackH;
      thumb.style.height = `${thumbH}px`;
      if (reduce || dist <= 0) return;

      const d = duration * 1000;
      const h = hold * 1000;
      const total = 2 * d + 2 * h;
      const opts: KeyframeAnimationOptions = { duration: total, iterations: Infinity };
      const a1 = page.animate(cycle(-dist, d, h, ease), opts);
      const a2 = thumb.animate(cycle(trackH - thumbH, d, h, ease), opts);
      animsRef.current = [a1, a2];
      for (const a of animsRef.current) {
        a.currentTime = frac * total;
        if (pausedRef.current) a.pause();
      }
    };

    build();
    // 枠・ページの大きさが変わったら(写真の読み込み完了・画面幅の変化)測り直す
    const ro = new ResizeObserver(() => build());
    ro.observe(vp);
    ro.observe(page);
    return () => {
      ro.disconnect();
      animsRef.current.forEach((a) => a.cancel());
      animsRef.current = [];
    };
  }, [duration, hold, ease, reduce]);

  const setPause = (next: boolean) => {
    pausedRef.current = next;
    setPaused(next);
    for (const a of animsRef.current) {
      if (next) a.pause();
      else a.play();
    }
  };

  return (
    <DemoStage hint="自動で往復 / PC: ホバー・スマホ: タップで一時停止">
      <div className={styles.room}>
        <figure className={styles.tile}>
          <figcaption className={styles.caption}>
            <span>Entry 214 — Folio preview</span>
            <span className={styles.state} data-on={paused ? "true" : "false"}>
              {paused ? "Paused" : reduce ? "Scroll to read" : "Auto"}
            </span>
          </figcaption>
          <div className={styles.window}>
            <div className={styles.chrome} aria-hidden="true">
              <i />
              <i />
              <i />
              <span>folio / index</span>
            </div>
            <div
              ref={viewportRef}
              className={styles.viewport}
              data-reduce={reduce ? "true" : "false"}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") setPause(true);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") setPause(false);
              }}
              onPointerUp={(e) => {
                if (e.pointerType !== "mouse" && !reduce) setPause(!pausedRef.current);
              }}
              onScroll={(e) => {
                // reduced-motion 時だけ枠を手でスクロールできる。つまみを位置に合わせる
                const vp = e.currentTarget;
                const track = trackRef.current;
                const thumb = thumbRef.current;
                if (!track || !thumb) return;
                const max = vp.scrollHeight - vp.clientHeight;
                const room = track.clientHeight - thumb.offsetHeight;
                thumb.style.transform = `translateY(${max > 0 ? (vp.scrollTop / max) * room : 0}px)`;
              }}
            >
              <div ref={pageRef} className={styles.page}>
                <header className={styles.nav}>
                  <b>Glossary</b>
                  <span>Index · Plates · Colophon</span>
                </header>
                <section className={styles.hero}>
                  <img src="/motion-dict/demo/photo-09.jpg" alt="" draggable={false} />
                  <div className={styles.heroText}>
                    <small>Folio 07</small>
                    <strong>Scrolling screenshot</strong>
                  </div>
                </section>
                <section className={styles.text}>
                  <h3>A whole page, one small frame</h3>
                  <p />
                  <p />
                  <p className={styles.short} />
                </section>
                <section className={styles.plates}>
                  <figure>
                    <img src="/motion-dict/demo/photo-02.jpg" alt="" draggable={false} />
                    <figcaption>Plate 12</figcaption>
                  </figure>
                  <figure>
                    <img src="/motion-dict/demo/photo-13.jpg" alt="" draggable={false} />
                    <figcaption>Plate 13</figcaption>
                  </figure>
                </section>
                <section className={styles.index}>
                  <h3>Index</h3>
                  <ol>
                    {INDEX_ROWS.map(([n, name]) => (
                      <li key={n}>
                        <span>{n}</span>
                        <span>{name}</span>
                        <i />
                      </li>
                    ))}
                  </ol>
                </section>
                <section className={styles.strip}>
                  <img src="/motion-dict/demo/photo-17.jpg" alt="" draggable={false} />
                </section>
                <footer className={styles.colophon}>
                  <i className={styles.mark} />
                  <span>Colophon — end of folio</span>
                </footer>
              </div>
            </div>
            <div ref={trackRef} className={styles.track} aria-hidden="true">
              <div ref={thumbRef} className={styles.thumb} />
            </div>
          </div>
        </figure>
      </div>
    </DemoStage>
  );
}
