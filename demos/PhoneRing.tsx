"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import DemoStage from "@/components/motion/DemoStage";
import { addTick } from "@/lib/raf";
import type { ParamValues } from "@/lib/types";
import styles from "./PhoneRing.module.css";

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

const FIRST_RING = 600; // 画面に出てから1回目までの待ち(ms)
const HIDDEN_GAP = 1000; // rAF がこれ以上止まっていたら裏タブから戻ったとみなす(ms)

export default function PhoneRing({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const bursts = Math.round(params.bursts);

  const [seq, setSeq] = useState(0); // 鳴るたびに増やし、key で作り直して頭から再生させる
  const [ringing, setRinging] = useState(false);
  const [answered, setAnswered] = useState(false);

  // タイマーは rAF の time だけで進める(performance.now は lint で落ちる)
  const paramsRef = useRef({ period: params.period, bursts, interval: params.interval });
  const answeredRef = useRef(false);
  const ringNowRef = useRef(false);
  const nextRingRef = useRef(-1);
  const ringEndRef = useRef(-1);
  const prevTimeRef = useRef(-1);

  useEffect(() => {
    paramsRef.current = { period: params.period, bursts, interval: params.interval };
  }, [params.period, bursts, params.interval]);

  useEffect(() => {
    return addTick((time) => {
      const p = paramsRef.current;
      const prev = prevTimeRef.current;
      prevTimeRef.current = time;

      if (prev < 0) {
        nextRingRef.current = time + FIRST_RING;
        return;
      }
      // 裏タブのあいだ rAF は止まる。戻ってきたら interval だけ待ってから再開する
      if (time - prev > HIDDEN_GAP) {
        nextRingRef.current = time + p.interval * 1000;
        ringEndRef.current = -1;
        setRinging(false);
        return;
      }

      if (ringNowRef.current) {
        ringNowRef.current = false;
        nextRingRef.current = time;
      }

      if (ringEndRef.current >= 0 && time >= ringEndRef.current) {
        ringEndRef.current = -1;
        setRinging(false);
      }

      if (answeredRef.current) return;
      if (time < nextRingRef.current) return;

      setSeq((n) => n + 1);
      setRinging(true);
      ringEndRef.current = time + p.period * p.bursts * 1000;
      nextRingRef.current = time + p.interval * 1000;
    });
  }, []);

  // 出た: その場で止め、以降は鳴らさない
  const onAnswer = () => {
    answeredRef.current = true;
    ringEndRef.current = -1;
    setAnswered(true);
    setRinging(false);
  };

  // デモ用: 止めた後でもすぐにもう一度鳴らし、以降の間隔もそこから数え直す
  const onRingAgain = () => {
    answeredRef.current = false;
    ringNowRef.current = true;
    setAnswered(false);
  };

  const vars = {
    "--rg-period": `${params.period}s`,
    "--rg-bursts": `${bursts}`,
    "--rg-angle": `${params.angle}deg`,
    "--rg-shift": `${params.angle / 4}px`,
    "--rg-wave-dur": `${params.period * 2}s`,
    "--rg-wave-iter": `${bursts / 2}`,
    "--rg-wave-delay": `${params.period / 2}s`,
  } as CSSProperties;

  const status = answered ? "Answered — the line is open" : ringing ? "Incoming · Glossary desk" : "Waiting for the next ring";

  return (
    <DemoStage hint={`PC / スマホ: 何もしなくても ${params.interval}秒ごとに鳴る → 電話を押す(タップ)と出て止まる。「Ring again」でもう一度鳴らす`}>
      <div className={styles.field} style={vars}>
        <button
          type="button"
          className={`${styles.phone} ${ringing ? styles.ringing : ""} ${reduce ? styles.still : ""}`}
          aria-label="Answer the Glossary desk"
          onClick={onAnswer}
        >
          <svg key={`rg-waves-${seq}`} className={styles.waves} viewBox="0 0 64 40" fill="none" aria-hidden>
            <path className={styles.wave} d="M17 13 Q14 20 17 27 M47 13 Q50 20 47 27" />
            <path className={`${styles.wave} ${styles.outer}`} d="M11 8 Q5 20 11 32 M53 8 Q59 20 53 32" />
          </svg>
          <svg key={`rg-icon-${seq}`} className={styles.icon} viewBox="0 0 64 40" fill="none" aria-hidden>
            <rect x="24" y="3" width="16" height="34" rx="3" />
            <path d="M24 9 H40 M24 30 H40" />
            <path className={styles.key} d="M30.5 33.5 H33.5" />
          </svg>
        </button>
        <p className={styles.status} aria-live="polite">
          <span className={`${styles.mark} ${ringing && !answered ? styles.markOn : ""}`} aria-hidden />
          {status}
        </p>
        <button type="button" className={styles.again} onClick={onRingAgain}>
          Ring again
        </button>
      </div>
    </DemoStage>
  );
}
