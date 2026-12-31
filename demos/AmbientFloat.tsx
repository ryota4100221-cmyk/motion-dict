"use client";

import { useState, useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./AmbientFloat.module.css";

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

// 配置と個体差。offsetは周期のずらし係数(-1〜1)、phaseは開始位相(0〜1)。
// 乱数ではなく固定値で持つ。毎回同じ絵になったほうが辞典として比較しやすい
// w は舞台の幅に対する%。写真はそのまま切り抜いて使う
const ITEMS = [
  { x: 16, y: 34, w: 21, ratio: 0.85, offset: -0.8, phase: 0.0, photo: "16" },
  { x: 38, y: 71, w: 19, ratio: 1, offset: 0.5, phase: 0.35, photo: "07" },
  { x: 48, y: 25, w: 25, ratio: 1.5, offset: -0.2, phase: 0.7, photo: "18" },
  { x: 65, y: 71, w: 20, ratio: 1, offset: 0.9, phase: 0.15, photo: "03" },
  { x: 87, y: 36, w: 18, ratio: 1, offset: -0.5, phase: 0.55, photo: "12" },
  { x: 14, y: 82, w: 12, ratio: 1, offset: 0.3, phase: 0.85, photo: "10" },
];

export default function AmbientFloat({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(false);

  const active = !reduce && !paused;

  return (
    <DemoStage
      hint="クリック / タップ: 一時停止(周期のズレが見える)"
      className={styles.floatStage}
    >
      <button
        type="button"
        className={styles.field}
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? "浮遊を再開" : "浮遊を一時停止"}
      >
        {ITEMS.map((item, i) => {
          // 周期を要素ごとに ±spread% ずらす。ここが揃うと機械的な同期になる
          const duration = params.duration * (1 + (params.spread / 100) * item.offset);
          const style = {
            left: `${item.x}%`,
            top: `${item.y}%`,
            width: `${item.w}%`,
            aspectRatio: item.ratio,
            backgroundImage: `url("/motion-dict/demo/photo-${item.photo}.jpg")`,
            "--float-distance": `${params.distance}px`,
            "--float-rotate": `${params.rotate * (i % 2 === 0 ? 1 : -1)}deg`,
            animationDuration: `${duration}s`,
            // 負のdelayで再生済みの状態から開始する。初回表示から位相がばらける
            animationDelay: `${-duration * item.phase}s`,
          } as CSSProperties;

          return (
            <span
              key={i}
              className={[
                styles.item,
                active ? styles.itemOn : "",
              ]
                .filter(Boolean)
                .join(" ")}
              style={style}
              aria-hidden
            />
          );
        })}
      </button>
    </DemoStage>
  );
}
