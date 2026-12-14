"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./PeekABoo.module.css";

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

// off = 穴の下に隠れている(画面外) / up = 顔を出している / ducked = 引っ込んでいる
type Phase = "off" | "up" | "ducked";

export default function PeekABoo({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("off");
  const [take, setTake] = useState(0); // 出し直すたびに増やし、key で顔を作り直して peek-pop を頭から掛ける

  const pitRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const seenRef = useRef(false);
  const stayRef = useRef(params.stay);
  const hideRef = useRef(params.hide);
  const reduceRef = useRef(reduce);

  useEffect(() => {
    stayRef.current = params.stay;
    hideRef.current = params.hide;
  }, [params.stay, params.hide]);

  useEffect(() => {
    reduceRef.current = reduce;
  }, [reduce]);

  // 観察元と同じ: 出てから stay 秒で引っ込み、hide 秒でまた出る。を見えている間ずっと繰り返す
  const cycle = (duck: boolean) => {
    setPhase(duck ? "ducked" : "up");
    timerRef.current = window.setTimeout(
      () => cycle(!duck),
      (duck ? hideRef.current : stayRef.current) * 1000
    );
  };

  const show = () => {
    window.clearTimeout(timerRef.current);
    setTake((n) => n + 1);
    setPhase("up");
    if (!reduceRef.current) {
      timerRef.current = window.setTimeout(() => cycle(true), stayRef.current * 1000);
    }
  };

  useEffect(() => {
    const pit = pitRef.current;
    if (!pit) return;
    // 穴が完全に画面へ入ったら顔を出す(threshold: 1)。出たら隠してタイマーを止める
    const io = new IntersectionObserver(
      ([entry]) => {
        seenRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          show();
        } else {
          window.clearTimeout(timerRef.current);
          setPhase("off");
        }
      },
      { threshold: 1 }
    );
    io.observe(pit);
    return () => {
      io.disconnect();
      window.clearTimeout(timerRef.current);
    };
    // show / cycle は ref だけを読むので、張り直さない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // デモ用: 画面に入り直したのと同じく、隠れたところから頭出しする
  const onReplay = () => {
    if (seenRef.current) show();
  };

  const vars = {
    "--pk-pop": `${params.pop}s`,
    "--pk-o": `${params.overshoot}`,
  } as CSSProperties;

  const stateClass = phase === "up" ? styles.isUp : phase === "ducked" ? styles.isDucked : "";

  return (
    <DemoStage
      hint={`PC/スマホ: 穴が画面に入りきると顔を出し、${params.stay}秒で引っ込んで ${params.hide}秒後にまた覗く。「Replay peek」で頭から`}
    >
      <div className={`${styles.field} ${reduce ? styles.still : ""}`} style={vars}>
        <div className={styles.ground}>
          <span className={styles.label}>Colophon</span>
          <span className={styles.label}>End of the glossary</span>
        </div>

        <div className={`${styles.hole} ${stateClass}`}>
          <div ref={pitRef} className={styles.pit} />
          <div className={styles.peek}>
            <div className={styles.head}>
              <svg key={`pk-face-${take}`} className={styles.face} viewBox="0 0 220 132" aria-hidden>
                <circle className={styles.ear} cx="66" cy="50" r="17" />
                <circle className={styles.ear} cx="154" cy="50" r="17" />
                <ellipse className={styles.skull} cx="110" cy="134" rx="76" ry="102" />
                <circle className={styles.eye} cx="86" cy="92" r="6.5" />
                <circle className={styles.eye} cx="134" cy="92" r="6.5" />
                <path className={styles.mouth} d="M101 112 Q110 119 119 112" />
              </svg>
            </div>
            <svg className={styles.hands} viewBox="0 0 220 30" aria-hidden>
              <g className={styles.paw}>
                <ellipse cx="56" cy="15" rx="20" ry="11" />
                <path d="M49 8 v7 M56 7 v8 M63 8 v7" />
              </g>
              <g className={styles.paw}>
                <ellipse cx="164" cy="15" rx="20" ry="11" />
                <path d="M157 8 v7 M164 7 v8 M171 8 v7" />
              </g>
            </svg>
          </div>
        </div>

        <p className={styles.status} aria-live="polite">
          <span className={`${styles.mark} ${phase === "up" ? styles.markOn : ""}`} aria-hidden />
          {phase === "up" ? "Peeking" : phase === "ducked" ? "Ducked — back soon" : "Hidden"}
        </p>

        <button type="button" className={styles.replay} onClick={onReplay}>
          Replay peek
        </button>
      </div>
    </DemoStage>
  );
}
