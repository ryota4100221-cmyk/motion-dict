"use client";

import { useEffect, useRef } from "react";
import DemoStage from "@/components/motion/DemoStage";
import { addTick } from "@/lib/raf";
import type { ParamValues } from "@/lib/types";
import styles from "./Parallax.module.css";

// 前景のカード。背景は山並みの写真1枚（舞台より縦に大きく敷く）
const FG_CARDS = [
  { title: "山へ、行こう。", note: "" },
  { title: "3月の山歩き", note: "14日（土）朝7時 駅前に集合" },
  { title: "持ちもの", note: "水筒・雨具・おやつ" },
];

export default function Parallax({ params }: { params: ParamValues }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const paramsRef = useRef(params);

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const bg = bgRef.current;
    if (!scroller || !bg) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let current = 0;

    const removeTick = addTick(() => {
      const p = paramsRef.current;
      // 背景を前景(scrollTop)のstrength倍だけ逆方向へ = 遅く動く奥のレイヤー
      const target = -scroller.scrollTop * p.strength;
      current += (target - current) * p.lerp;
      // reduced-motion時は視差を無効化してレイヤーを固定
      if (reduce) current = 0;
      bg.style.transform = `translate3d(0, ${current}px, 0)`;
    });

    return () => removeTick();
  }, []);

  return (
    <DemoStage hint="ステージ内をスクロール" className={styles.scrollStage}>
      <div className={styles.bg} ref={bgRef} aria-hidden />
      <div className={styles.scroller} ref={scrollerRef}>
        <div className={styles.content}>
          {FG_CARDS.map((c, i) => (
            <div className={i === 0 ? styles.hero : styles.card} key={c.title}>
              <span className={styles.title}>{c.title}</span>
              {c.note && <span className={styles.note}>{c.note}</span>}
            </div>
          ))}
        </div>
      </div>
    </DemoStage>
  );
}
