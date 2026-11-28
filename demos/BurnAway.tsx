"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./BurnAway.module.css";

// 焼け際の x は固定(出典 verasfawaz.com の book-burn と同じ並び)。y だけを動かす。
// キーフレームのどこでも「7点＋下の2隅」で点数を揃える。出典は 70%→100% で点数が
// 9→4 に変わるため補間されず、焼け際が途中でガクッと消えていた
const XS = [0, 13, 27, 45, 60, 78, 100];
// 各キーフレームでの焼け際の基準の高さ(%)と、jag に掛ける振れ幅の倍率
const STOPS = [
  { offset: 0, base: 0, amp: 0 },
  { offset: 0.35, base: 7, amp: 0.6 },
  { offset: 0.7, base: 65, amp: 1 },
  { offset: 1, base: 100, amp: 0 },
];
const FILTERS = [
  "sepia(0) brightness(1)",
  "sepia(0.6) brightness(0.85)",
  "sepia(1) brightness(0.4)",
  "sepia(1) brightness(0)",
];
const EMBER = "233, 110, 34";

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

// 焼け際1本ぶんの polygon。y は点ごと・キーフレームごとに別の乱数で揺らす
function edge(base: number, spread: number): string {
  const pts = XS.map((x) => {
    const y = Math.min(100, Math.max(0, base + (Math.random() - 0.5) * spread));
    return `${x}% ${y.toFixed(1)}%`;
  });
  return `polygon(${pts.join(", ")}, 100% 100%, 0% 100%)`;
}

type Phase = "idle" | "burning" | "burnt";

export default function BurnAway({ params }: { params: ParamValues }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const frameRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const frame = frameRef.current;
    const paper = paperRef.current;
    return () => {
      frame?.getAnimations().forEach((a) => a.cancel());
      paper?.getAnimations().forEach((a) => a.cancel());
    };
  }, []);

  const burn = () => {
    const frame = frameRef.current;
    const paper = paperRef.current;
    if (!frame || !paper) return;
    setPhase("burning");

    // reduced-motion: 焦がさず 0.2s のフェードで消すだけ
    if (reduce) {
      const a = frame.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 200,
        easing: "linear",
        fill: "forwards",
      });
      a.finished.then(() => setPhase("burnt")).catch(() => {});
      return;
    }

    const ms = params.duration * 1000;
    const jag = params.jag;
    const g = params.glow;

    // 内側の紙: 焼け際(clip-path)と焦げ(filter)。CSS の @keyframes と同じく区間ごとに ease-in
    paper.animate(
      STOPS.map((s, i) => ({
        offset: s.offset,
        clipPath: edge(s.base, jag * s.amp),
        filter: FILTERS[i],
        easing: "ease-in",
      })),
      { duration: ms, fill: "forwards" }
    );

    // 外枠: 残り火の drop-shadow。clip-path を持つ内側に付けると影ごと切り取られる
    frame.animate(
      [
        { offset: 0, filter: `drop-shadow(0px 0px 0px rgba(${EMBER}, 0))`, easing: "ease-in" },
        {
          offset: 0.35,
          filter: `drop-shadow(0px ${-g * 0.5}px ${g * 0.5}px rgba(${EMBER}, 0.6))`,
          easing: "ease-in",
        },
        { offset: 0.7, filter: `drop-shadow(0px ${-g}px ${g}px rgba(${EMBER}, 1))`, easing: "ease-in" },
        { offset: 1, filter: `drop-shadow(0px ${-g}px ${g}px rgba(${EMBER}, 0))` },
      ],
      { duration: ms, fill: "forwards" }
    );

    // 外枠の不透明度は全体に1本の ease-in
    const fade = frame.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: ms,
      easing: "ease-in",
      fill: "forwards",
    });
    fade.finished.then(() => setPhase("burnt")).catch(() => {});
  };

  // 燃えた紙は戻さない。新しい紙面を 0.3s のフェードで置き直す
  const layFresh = () => {
    const frame = frameRef.current;
    const paper = paperRef.current;
    if (!frame || !paper) return;
    frame.getAnimations().forEach((a) => a.cancel());
    paper.getAnimations().forEach((a) => a.cancel());
    frame.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: reduce ? 0 : 300,
      easing: "ease-out",
    });
    setPhase("idle");
  };

  const press = () => {
    if (phase === "idle") burn();
    else if (phase === "burnt") layFresh();
    // 燃えている間の操作は無視する
  };

  return (
    <DemoStage hint="クリック / タップ: 紙面が上から焦げて燃え尽きる(もう一度で新しい紙面)">
      <div className={styles.desk}>
        <span
          className={phase === "burnt" ? `${styles.after} ${styles.afterOn}` : styles.after}
          aria-hidden={phase !== "burnt"}
        >
          Folio 214 — burned
        </span>

        <div ref={frameRef} className={styles.frame}>
          <div
            ref={paperRef}
            className={styles.paper}
            role="button"
            tabIndex={0}
            aria-label="Burn this page"
            onClick={press}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                press();
              }
            }}
          >
            <span className={styles.folio}>Folio 214 — ジリジリ</span>
            <span className={styles.title}>Burn away</span>
            <span className={styles.body}>
              燃え尽きる：紙の上端から焼け際が降り、焦げて暗く沈み、何も残らずに消える。
            </span>
            <span className={styles.rule} />
            <span className={styles.rule} />
            <span className={`${styles.rule} ${styles.short}`} />
          </div>
        </div>
      </div>

      <button className={styles.btn} onClick={press} disabled={phase === "burning"}>
        {phase === "idle" ? "Burn this page" : phase === "burning" ? "Burning…" : "Lay a fresh page"}
      </button>
    </DemoStage>
  );
}
