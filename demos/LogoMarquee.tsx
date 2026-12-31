"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import DemoStage from "@/components/motion/DemoStage";
import { addTick } from "@/lib/raf";
import type { ParamValues } from "@/lib/types";
import styles from "./LogoMarquee.module.css";

// content/logo-marquee.ts の hoverPause options と同順: 0=off, 1=pause

// お店のロゴの見立て(インラインSVG)。実案件では filter: grayscale(1) で無彩色化するが、
// ここでは最初から単色で描き、「見た目の面積」が揃うよう各ロゴの寸法を個別に調整している
const LOGOS: { name: string; node: ReactNode }[] = [
  {
    name: "まちの書店",
    node: (
      <svg width="138" height="28" viewBox="0 0 138 28" aria-hidden>
        <path d="M14 7C10 4 6 4 2 5v17c4-1 8-1 12 2 4-3 8-3 12-2V5c-4-1-8-1-12 2z" fill="currentColor" />
        <text x="36" y="21" fill="currentColor" fontSize="20" fontWeight="600" fontFamily="var(--font-sans), sans-serif">
          まちの書店
        </text>
      </svg>
    ),
  },
  {
    name: "花屋",
    node: (
      <svg width="76" height="28" viewBox="0 0 76 28" aria-hidden>
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cx="14" cy="7" r="5.4" fill="currentColor" transform={`rotate(${a} 14 14)`} />
        ))}
        <text x="34" y="21" fill="currentColor" fontSize="20" fontWeight="600" fontFamily="var(--font-sans), sans-serif">
          花屋
        </text>
      </svg>
    ),
  },
  {
    name: "朝のパン",
    node: (
      <svg width="114" height="28" viewBox="0 0 114 28" aria-hidden>
        <path d="M3 13a7 7 0 0 1 7-8h8a7 7 0 0 1 7 8v10H3z" fill="currentColor" />
        <text x="33" y="21" fill="currentColor" fontSize="20" fontWeight="600" fontFamily="var(--font-sans), sans-serif">
          朝のパン
        </text>
      </svg>
    ),
  },
  {
    name: "山の宿",
    node: (
      <svg width="94" height="28" viewBox="0 0 94 28" aria-hidden>
        <polygon points="2 24 12 5 18 16 21 11 28 24" fill="currentColor" />
        <text x="34" y="21" fill="currentColor" fontSize="20" fontWeight="600" fontFamily="var(--font-sans), sans-serif">
          山の宿
        </text>
      </svg>
    ),
  },
  {
    name: "めがね店",
    node: (
      <svg width="122" height="28" viewBox="0 0 122 28" aria-hidden>
        <circle cx="9" cy="14" r="7" fill="none" stroke="currentColor" strokeWidth="3" />
        <circle cx="26" cy="14" r="7" fill="none" stroke="currentColor" strokeWidth="3" />
        <text x="42" y="21" fill="currentColor" fontSize="20" fontWeight="600" fontFamily="var(--font-sans), sans-serif">
          めがね店
        </text>
      </svg>
    ),
  },
];

// ステージ幅+1セット分を必ず覆えるだけ複製しておく
const COPIES = 3;

export default function LogoMarquee({ params }: { params: ParamValues }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const setRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const paramsRef = useRef(params);

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const track = trackRef.current;
    const set = setRef.current;
    if (!track || !set) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // reduced-motion時は動かさず静的なロゴ一覧のまま
    if (reduce) return;

    let pos = 0;
    let lastTime = -1;

    const removeTick = addTick((time) => {
      const p = paramsRef.current;
      if (lastTime < 0) lastTime = time;
      const dt = (time - lastTime) / 1000;
      lastTime = time;

      // hoverPause=pause(1) のときだけホバー/タッチで停止する
      if (pausedRef.current && Math.round(p.hoverPause) === 1) return;

      // 1セット = ロゴ列の幅 + gap。この幅で剰余を取れば継ぎ目なくループする
      const unit = set.offsetWidth + p.gap;
      if (unit <= 0) return;

      pos += p.speed * dt;
      const wrapped = ((pos % unit) + unit) % unit;
      track.style.transform = `translateX(${-wrapped}px)`;
    });

    return removeTick;
  }, []);

  // 両端 fade(px) を mask-image で透明に溶かし、ロゴの見切れを隠す
  const fade = Math.round(params.fade);
  const mask =
    fade > 0
      ? `linear-gradient(to right, transparent 0, #000 ${fade}px, #000 calc(100% - ${fade}px), transparent 100%)`
      : undefined;
  const viewportStyle: CSSProperties = { maskImage: mask, WebkitMaskImage: mask };

  return (
    <DemoStage hint="PC: ホバーで一時停止 / スマホ: タップで停止・再開">
      <div
        className={styles.viewport}
        style={viewportStyle}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={() => setPaused((v) => !v)}
      >
        <div className={styles.track} ref={trackRef} style={{ columnGap: params.gap }}>
          {Array.from({ length: COPIES }, (_, i) => (
            <div
              className={styles.set}
              ref={i === 0 ? setRef : undefined}
              style={{ columnGap: params.gap }}
              aria-hidden={i > 0}
              key={i}
            >
              {LOGOS.map((logo) => (
                <span className={styles.logo} key={logo.name}>
                  {logo.node}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </DemoStage>
  );
}
