"use client";

import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./ScrollSnap.module.css";

// content/scroll-snap.ts の options と同順
const STRICTNESS = ["mandatory", "proximity"] as const;
const ALIGN = ["start", "center"] as const;

const SECTIONS = [
  { label: "観覧車に乗る", photo: "photo-03" },
  { label: "くらげを見る", photo: "photo-08" },
  { label: "みかんを摘む", photo: "photo-12" },
  { label: "島へわたる", photo: "photo-18" },
];

export default function ScrollSnap({ params }: { params: ParamValues }) {
  const strictness = STRICTNESS[Math.round(params.strictness)] ?? "mandatory";
  const align = ALIGN[Math.round(params.align)] ?? "start";

  // scroll-snapはユーザー操作主導の「止まる位置の指定」であり、
  // 自動再生のアニメーションを持たないため prefers-reduced-motion での停止処理は不要
  // (scroll-behavior: smooth は使っていない)
  return (
    <DemoStage
      hint="ステージ内をスクロール(指を離すと吸着)"
      className={styles.scrollStage}
    >
      <div
        className={styles.scroller}
        style={{ scrollSnapType: `y ${strictness}` }}
      >
        {SECTIONS.map((s) => (
          <div
            className={styles.section}
            style={{
              scrollSnapAlign: align,
              backgroundImage: `linear-gradient(0deg, rgba(10, 10, 10, 0.72), rgba(10, 10, 10, 0) 55%), url("/motion-dict/demo/${s.photo}.jpg")`,
            }}
            key={s.label}
          >
            <span className={styles.sectionLabel}>{s.label}</span>
          </div>
        ))}
      </div>
    </DemoStage>
  );
}
