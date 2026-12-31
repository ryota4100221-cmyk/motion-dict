"use client";

import { useEffect, useRef } from "react";
import DemoStage from "@/components/motion/DemoStage";
import { addTick } from "@/lib/raf";
import type { ParamValues } from "@/lib/types";
import styles from "./ScrollProgress.module.css";

// 読み物らしい長さの記事(末尾まで読むとバーが満ちる)
const PARAGRAPHS = [
  "おいしく淹れるこつは、急がないこと。お湯は沸かしたてより少し冷まして、90度くらいがちょうどいい。",
  "粉にお湯をそっと落として、30秒待つ。ふっくらふくらんだら、香りが立ってきた合図です。",
  "あとは細く、円をかくように。2分半ほどで、いつもの一杯が少しだけ特別になります。",
];

export default function ScrollProgress({ params }: { params: ParamValues }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const paramsRef = useRef(params);

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const bar = barRef.current;
    const pct = pctRef.current;
    if (!scroller || !bar || !pct) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let current = 0;

    const removeTick = addTick(() => {
      const p = paramsRef.current;
      const max = scroller.scrollHeight - scroller.clientHeight;
      const target = max > 0 ? scroller.scrollTop / max : 0;
      // reduced-motion時とsmoothing=1はlerpなしで即時反映
      const k = reduce || p.smoothing >= 1 ? 1 : p.smoothing;
      current += (target - current) * k;
      bar.style.transform = `scaleX(${current})`;
      pct.textContent = `${Math.round(current * 100)}%`;
    });

    return () => removeTick();
  }, []);

  return (
    <DemoStage hint="ステージ内をスクロール" className={styles.scrollStage}>
      <div
        className={styles.bar}
        ref={barRef}
        style={{ height: `${params.height}px` }}
        aria-hidden
      />
      <span className={styles.pct} ref={pctRef} aria-hidden>
        0%
      </span>
      <div className={styles.scroller} ref={scrollerRef}>
        <div className={styles.content}>
          <h3 className={styles.heading}>朝のコーヒーの淹れ方</h3>
          <img className={styles.photo} src="/motion-dict/demo/photo-07.jpg" alt="" draggable={false} />
          {PARAGRAPHS.map((p) => (
            <p className={styles.para} key={p}>
              {p}
            </p>
          ))}
        </div>
      </div>
    </DemoStage>
  );
}
