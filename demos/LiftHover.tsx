"use client";

import { useState, useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./LiftHover.module.css";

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

// 花屋の棚。3枚並べておくと、浮いた1枚の高さの差と影が隣との比較で読める
const CARDS = [
  { photo: "17", name: "むらさきの花", price: "680円" },
  { photo: "16", name: "チューリップ", price: "480円" },
  { photo: "04", name: "白いデイジー", price: "520円" },
];

export default function LiftHover({ params }: { params: ParamValues }) {
  const [hovered, setHovered] = useState(-1);
  const reduce = useReducedMotion();

  // reduced-motion時は浮き上がりを無効化し、状態変化は即時切り替え
  const lift = reduce ? 0 : params.lift;
  const duration = reduce ? 0 : params.duration;

  const cardStyle = (on: boolean): CSSProperties => ({
    transform: on ? `translateY(${-lift}px)` : "translateY(0)",
    transitionDuration: `${duration}s`,
  });
  // 影は事前描画したレイヤーのopacityだけを動かす(box-shadow自体のtransitionは重い)
  const shadowStyle = (on: boolean): CSSProperties => ({
    opacity: on ? 1 : 0,
    transitionDuration: `${duration}s`,
  });

  return (
    <DemoStage hint="PC: カードにホバー / スマホ: タップ" className={styles.stage}>
      {/* 明るい売り場の面。黒い舞台のままだと影が見えない */}
      <div className={styles.floor} data-md-bleed="" aria-hidden />
      <div className={styles.row}>
        {CARDS.map((c, i) => (
          <div
            key={c.photo}
            className={styles.card}
            style={cardStyle(hovered === i)}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(-1)}
            onTouchStart={() => setHovered((h) => (h === i ? -1 : i))}
          >
            <span className={styles.shadow} style={shadowStyle(hovered === i)} aria-hidden />
            <span
              className={styles.photo}
              style={{ backgroundImage: `url("/motion-dict/demo/photo-${c.photo}.jpg")` }}
              aria-hidden
            />
            <span className={styles.title}>{c.name}</span>
            <span className={styles.meta}>{c.price}</span>
          </div>
        ))}
      </div>
    </DemoStage>
  );
}
