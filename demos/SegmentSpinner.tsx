"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./SegmentSpinner.module.css";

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

const R = 62; // 輪の中心から札の中心まで(viewBox 単位)
const CARD_W = 30; // 札の長辺(半径方向)
const HOLD_UNTIL = 0.94; // 輪がそろったまま保つ位置(周期に対する比。観察元と同じ)
const TRAIL_FLOOR = 0.15; // trail のとき消えきらずに残す濃さ

export default function SegmentSpinner({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const ringRef = useRef<SVGGElement>(null);
  const [run, setRun] = useState(0);

  const n = Math.round(params.segments);
  const stepMs = params.step * 1000;
  const trail = Math.round(params.mode) === 1;
  // 札の短辺は、隣の札と重ならないよう円周の割り当ての 0.8 倍まで
  const cardH = Math.min(22, ((2 * Math.PI * R) / n) * 0.8);

  // 札ごとに WAAPI で opacity を流す。周期とキーフレームの位置が札の数で変わるので CSS の @keyframes では書けない
  useEffect(() => {
    const ring = ringRef.current;
    if (!ring || reduce) return;
    // 再生のたびにノードを引き直す(key が変わると札は作り直される)
    const cards = Array.from(ring.querySelectorAll<SVGGElement>("[data-ss-card]"));
    const anims = cards.map((card, k) => {
      if (trail) {
        // trail：周期 n×step。札 k は k×step の時刻にいちばん濃く、次の周まで linear で薄れる
        const cycle = n * stepMs;
        return card.animate([{ opacity: 1 }, { opacity: TRAIL_FLOOR }], {
          duration: cycle,
          iterations: Infinity,
          delay: (k - n) * stepMs,
          easing: "linear",
        });
      }
      // build：起点の札(k=0)は灯ったまま。ほかは周期 (n+2)×step の中で k×step から1コマで灯り、そろったら全員で消える
      if (k === 0) return null;
      const cycle = (n + 2) * stepMs;
      const on = k / (n + 2);
      const full = (k + 1) / (n + 2);
      return card.animate(
        [
          { offset: 0, opacity: 0 },
          { offset: on, opacity: 0, easing: "ease-out" },
          { offset: full, opacity: 1, easing: "ease-out" },
          { offset: HOLD_UNTIL, opacity: 1, easing: "ease-out" },
          { offset: 1, opacity: 0 },
        ],
        { duration: cycle, iterations: Infinity }
      );
    });
    return () => anims.forEach((a) => a?.cancel());
  }, [run, n, stepMs, trail, reduce]);

  const vars = {
    "--ss-spin": params.spin > 0 ? `${params.spin}s` : "0s",
  } as CSSProperties;

  const cards = Array.from({ length: n }, (_, k) => 180 + (k * 360) / n);

  return (
    <DemoStage hint="PC/スマホ: 表示で札が1枚ずつ灯る／ボタンで最初から">
      <div className={styles.desk} style={vars} data-reduce={reduce ? "" : undefined}>
        <svg className={styles.svg} viewBox="-100 -100 200 200" role="img" aria-label="loading">
          <g
            ref={ringRef}
            className={styles.ring}
            data-spin={params.spin > 0 && !reduce ? "" : undefined}
          >
            {cards.map((deg, k) => (
              <g
                // 接頭辞付きの key で、やり直すたびに札を作り直して1枚目から流す
                key={`ss-${run}-${n}-${k}`}
                data-ss-card=""
                className={styles.card}
                style={{ opacity: reduce || k === 0 || trail ? 1 : 0 }}
                transform={`rotate(${deg}) translate(${R} 0)`}
              >
                <rect
                  x={-CARD_W / 2}
                  y={-cardH / 2}
                  width={CARD_W}
                  height={cardH}
                  rx={3.5}
                  className={styles.paper}
                />
                {/* 札の上の刷り(2行の罫)。起点の札だけライムの印 */}
                <line x1={-8} x2={8} y1={-cardH * 0.16} y2={-cardH * 0.16} className={styles.rule} />
                <line x1={-8} x2={3} y1={cardH * 0.16} y2={cardH * 0.16} className={styles.rule} />
                {k === 0 && !trail && <circle cx={10} cy={0} r={2.6} className={styles.mark} />}
              </g>
            ))}
          </g>
        </svg>

        <p className={styles.caption}>
          Loading the index
          <span className={styles.dots} aria-hidden>
            <span>.</span>
            <span className={styles.dot2}>.</span>
            <span className={styles.dot3}>.</span>
          </span>
        </p>

        <button type="button" className={styles.again} onClick={() => setRun((r) => r + 1)}>
          Load again
        </button>
      </div>
    </DemoStage>
  );
}
