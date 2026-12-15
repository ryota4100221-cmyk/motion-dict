"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./PatrolWalk.module.css";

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

// キャラクターの幅(px)。歩く距離 = 帯の内幅 - これ
const WALKER = 72;

export default function PatrolWalk({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const bandRef = useRef<HTMLDivElement>(null);
  const walkerRef = useRef<HTMLDivElement>(null);
  const [travel, setTravel] = useState(0);

  // 帯の幅が変わったら歩く距離を測り直す(観察元は calc(100vw - 9rem))
  useEffect(() => {
    const band = bandRef.current;
    if (!band) return;
    const measure = () => setTravel(Math.max(0, band.clientWidth - WALKER));
    // observe した直後にも1回呼ばれるので、初回の測定もここで済む
    const ro = new ResizeObserver(measure);
    ro.observe(band);
    return () => ro.disconnect();
  }, []);

  // 歩く箱: 等速で右端へ → その場で scaleX 1→-1 → 等速で左端へ → -1→1。
  // 片道と振り向きの長さが値で変わるので、offset を計算して WAAPI で掛ける(各区間 linear)
  useEffect(() => {
    const el = walkerRef.current;
    if (!el || reduce || travel <= 0) return;
    const walk = travel / params.speed;
    const turn = params.turn;
    const total = 2 * (walk + turn);
    const a = walk / total;
    const anim = el.animate(
      [
        { offset: 0, transform: "translateX(0px) scaleX(1)" },
        { offset: a, transform: `translateX(${travel}px) scaleX(1)` },
        { offset: 0.5, transform: `translateX(${travel}px) scaleX(-1)` },
        { offset: 0.5 + a, transform: "translateX(0px) scaleX(-1)" },
        { offset: 1, transform: "translateX(0px) scaleX(1)" },
      ],
      { duration: total * 1000, iterations: Infinity, easing: "linear" }
    );
    return () => anim.cancel();
  }, [travel, params.speed, params.turn, reduce]);

  const vars = {
    "--pw-step": `${params.step}s`,
    "--pw-lift": `${params.lift}px`,
    "--pw-walker": `${WALKER}px`,
  } as CSSProperties;

  return (
    <DemoStage
      hint={`PC/スマホ: 操作は要らない。帯の下を${params.speed}px/sで端まで歩き、${params.turn}秒かけて振り向いて戻る`}
    >
      <div className={`${styles.field} ${reduce ? styles.still : ""}`} style={vars}>
        <div className={styles.running} aria-hidden>
          <span>Index</span>
          <span className={styles.dot} />
          <span>Glossary</span>
          <span className={styles.dot} />
          <span>Folio 12</span>
          <span className={styles.dot} />
          <span>Colophon</span>
        </div>

        <div ref={bandRef} className={styles.band}>
          <span className={`${styles.turnMark} ${styles.turnStart}`} aria-hidden />
          <span className={`${styles.turnMark} ${styles.turnEnd}`} aria-hidden />

          <div ref={walkerRef} className={styles.walker} aria-hidden>
            <svg className={styles.body} viewBox="0 0 96 96">
              <path className={styles.tail} d="M26 62 C12 60 7 46 13 32" />
              <line className={styles.leg} x1="32" y1="70" x2="31" y2="93" />
              <line className={styles.leg} x1="40" y1="72" x2="41" y2="93" />
              <line className={styles.leg} x1="54" y1="72" x2="53" y2="93" />
              <line className={styles.leg} x1="62" y1="70" x2="63" y2="93" />
              <ellipse className={styles.ink} cx="46" cy="64" rx="24" ry="13" />
              <path className={styles.ink} d="M61 38 L63 23 L71 33 Z" />
              <path className={styles.ink} d="M73 33 L81 23 L83 38 Z" />
              <circle className={styles.ink} cx="72" cy="47" r="14" />
              <circle className={styles.eye} cx="78" cy="45" r="2.4" />
              <path className={styles.whisker} d="M84 51 L93 49 M84 53 L93 55" />
            </svg>
          </div>
        </div>

        <p className={styles.caption}>
          Patrol walk <span className={styles.sub}>— 端まで歩いて、くるりと振り向く</span>
        </p>
      </div>
    </DemoStage>
  );
}
