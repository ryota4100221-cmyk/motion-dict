"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import DemoStage from "@/components/motion/DemoStage";
import { addTick } from "@/lib/raf";
import type { ParamValues } from "@/lib/types";
import styles from "./SleepingZzz.module.css";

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

const BASE_SIZE = 21; // 1つ目のZの字の大きさ(px)。i 番目は BASE_SIZE × (1 + i/6)
const NAP_GRACE = 600; // 「Nod off now」を押した直後の手ぶれでは起こさない(ms)・デモ用

export default function SleepingZzz({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const count = Math.round(params.count);

  const [asleep, setAsleep] = useState(false);
  const [nap, setNap] = useState(0); // 眠るたびに増やし、key で Z を作り直して1つ目から頭出しする

  // 経過は rAF の time だけで測る。イベント側は印を立てるだけ(performance.now は lint で落ちる)
  const idleRef = useRef(params.idle);
  const activeRef = useRef(false);
  const napNowRef = useRef(false);
  const lastRef = useRef<number | null>(null); // 最後の操作の時刻(rAF の time)。負の値もありうるので null で未開始を表す
  const graceRef = useRef(-1);
  const asleepRef = useRef(false);

  useEffect(() => {
    idleRef.current = params.idle;
  }, [params.idle]);

  useEffect(() => {
    const poke = () => {
      activeRef.current = true;
    };
    const opts = { passive: true } as const;
    window.addEventListener("pointermove", poke, opts);
    window.addEventListener("pointerdown", poke, opts);
    window.addEventListener("keydown", poke);
    window.addEventListener("wheel", poke, opts);

    const stop = addTick((time) => {
      if (lastRef.current === null) lastRef.current = time;

      if (activeRef.current) {
        activeRef.current = false;
        if (time >= graceRef.current) lastRef.current = time;
      }
      if (napNowRef.current) {
        napNowRef.current = false;
        lastRef.current = time - idleRef.current * 1000;
        graceRef.current = time + NAP_GRACE;
      }

      const next = time - (lastRef.current ?? time) >= idleRef.current * 1000;
      if (next !== asleepRef.current) {
        asleepRef.current = next;
        setAsleep(next);
        if (next) setNap((n) => n + 1);
      }
    });

    return () => {
      stop();
      window.removeEventListener("pointermove", poke);
      window.removeEventListener("pointerdown", poke);
      window.removeEventListener("keydown", poke);
      window.removeEventListener("wheel", poke);
    };
  }, []);

  // デモ用: 待たずにその場で眠らせる(以降の操作で起きる)
  const onNodOff = () => {
    napNowRef.current = true;
  };

  const vars = {
    "--zz-cycle": `${params.cycle}s`,
    "--zz-dx": `${(params.rise * 0.6).toFixed(1)}px`,
    "--zz-dy": `${-params.rise}px`,
  } as CSSProperties;

  return (
    <DemoStage hint={`PC: マウスを止めて ${params.idle}秒待つと眠り、Zが浮かぶ → 動かすと起きる / スマホ: 触らずに待つ → タップで起きる。「Nod off now」ですぐ眠る`}>
      <div className={`${styles.field} ${reduce ? styles.still : ""}`} style={vars}>
        <div className={`${styles.avatar} ${asleep ? styles.asleep : ""}`}>
          <svg className={styles.face} viewBox="0 0 120 120" fill="none" aria-hidden>
            <circle cx="60" cy="60" r="52" />
            {asleep ? (
              <path className={styles.eyes} d="M36 58 Q43 65 50 58 M70 58 Q77 65 84 58" />
            ) : (
              <g className={styles.open}>
                <circle cx="43" cy="56" r="4.5" />
                <circle cx="77" cy="56" r="4.5" />
              </g>
            )}
            <path className={styles.mouth} d={asleep ? "M56 80 Q60 83 64 80" : "M53 79 Q60 85 67 79"} />
          </svg>
          <span className={`${styles.dot} ${asleep ? "" : styles.dotOn}`} aria-hidden />

          {asleep && (
            <span key={`zz-nap-${nap}-${count}`} className={styles.zzz} aria-hidden>
              {Array.from({ length: count }, (_, i) => {
                const style = {
                  fontSize: `${(BASE_SIZE * (1 + i / 6)).toFixed(1)}px`,
                  animationDelay: `${((i * params.cycle) / count).toFixed(3)}s`,
                  "--zz-at": count > 1 ? `${i / (count - 1)}` : "1",
                } as CSSProperties;
                return (
                  <i key={`zz-${i}`} className={styles.z} style={style}>
                    z
                  </i>
                );
              })}
            </span>
          )}
        </div>

        <p className={styles.status} aria-live="polite">
          <span className={styles.name}>Glossary desk</span>
          {asleep ? "Dozing — move or tap to wake" : `Awake · nods off after ${params.idle}s still`}
        </p>

        <button type="button" className={styles.nod} onClick={onNodOff}>
          Nod off now
        </button>
      </div>
    </DemoStage>
  );
}
