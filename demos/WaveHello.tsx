"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./WaveHello.module.css";

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
// 放っておかれたとき、最後の挨拶が終わってから自分で挨拶するまで(観察元の about の小さな人物は 5s 周期で手を振り続ける)
const IDLE_MS = 4000;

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

// 観察元(siman.li の渡し守 .arm.hello)の @keyframes wave-hand を一般化する。
// 0 → lift−0.65amp → lift+amp → lift−amp → … (外側へ waves 回) → lift−0.65amp → 0
// 区間の比は 上げ9 : 振り各7 : 下ろし13。waves=2, lift=129, amp=17 で 0/118/146/112/146/118/0 at 0/18/32/46/60/74/100%
function waveFrames(lift: number, amp: number, waves: number): Keyframe[] {
  const angles = [0, lift - amp * 0.65];
  const units = [0, 9];
  for (let k = 0; k < waves * 2 - 1; k++) {
    angles.push(k % 2 === 0 ? lift + amp : lift - amp);
    units.push(7);
  }
  angles.push(lift - amp * 0.65, 0);
  units.push(7, 13);
  const total = units.reduce((a, b) => a + b, 0);
  let at = 0;
  return angles.map((a, i) => {
    at += units[i];
    // 右腕なので反時計回り(負の角度)で振り上げる。easing は各区間に掛ける
    return { offset: at / total, transform: `rotate(${-a}deg)`, easing: "ease-in-out" };
  });
}

export default function WaveHello({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const [waving, setWaving] = useState(false);

  const armRef = useRef<SVGGElement>(null);
  const animRef = useRef<Animation | null>(null);
  const idleRef = useRef<number | undefined>(undefined);
  const paramsRef = useRef(params);
  const reduceRef = useRef(reduce);

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    reduceRef.current = reduce;
  }, [reduce]);

  const wave = () => {
    const arm = armRef.current;
    if (!arm) return;
    const { lift, amp, waves, duration } = paramsRef.current;
    window.clearTimeout(idleRef.current);
    animRef.current?.cancel();

    // reduced-motion: 振らずに lift の位置へ切り替えて保ち、戻すだけ
    const frames = reduceRef.current
      ? [
          { offset: 0, transform: `rotate(${-lift}deg)` },
          { offset: 1, transform: `rotate(${-lift}deg)` },
        ]
      : waveFrames(lift, amp, Math.round(waves));
    const anim = arm.animate(frames, { duration: duration * 1000 });
    animRef.current = anim;
    setWaving(true);

    anim.onfinish = () => {
      if (animRef.current !== anim) return;
      setWaving(false);
      if (!reduceRef.current) idleRef.current = window.setTimeout(wave, IDLE_MS);
    };
  };

  // 読み込み直後に1回挨拶し、以降は放っておかれるたびに4sおきに自分から振る
  useEffect(() => {
    const first = window.setTimeout(wave, 300);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(idleRef.current);
      animRef.current?.cancel();
    };
    // wave は ref だけを読むので張り直さない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <DemoStage hint="PC: 人物にカーソルを乗せる・クリックで手を振る／スマホ: タップで手を振る。放っておくと4秒おきに自分から挨拶する">
      <div className={styles.field}>
        <button
          type="button"
          className={styles.figure}
          aria-label="Say hello to the figure"
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") wave();
          }}
          onClick={wave}
        >
          <svg viewBox="0 0 240 230" aria-hidden>
            {/* 足と胴 */}
            <path className={styles.limb} d="M120 150 L102 206 M120 150 L138 206" />
            <path className={styles.body} d="M120 96 C104 96 98 112 98 128 L98 154 L142 154 L142 128 C142 112 136 96 120 96 Z" />
            {/* 下ろしたままの左腕 */}
            <path className={styles.limb} d="M98 112 L82 156" />
            <circle className={styles.hand} cx="80.5" cy="160" r="6" />
            {/* 振る右腕: 原点＝肩。回転の中心は transform-origin 0 0 */}
            <g transform="translate(142 112)">
              <g ref={armRef} className={styles.arm}>
                <path className={styles.limb} d="M0 0 L16 44" />
                <circle className={styles.hand} cx="17.5" cy="48" r="6" />
              </g>
            </g>
            {/* 頭 */}
            <circle className={styles.head} cx="120" cy="68" r="25" />
            <circle className={styles.eye} cx="111" cy="66" r="3" />
            <circle className={styles.eye} cx="129" cy="66" r="3" />
            <path className={styles.mouth} d={waving ? "M112 76 Q120 84 128 76" : "M113 77 Q120 80 127 77"} />
          </svg>
        </button>

        <div className={styles.ground}>
          <span className={styles.label}>Index</span>
          <span className={styles.label}>Entry — wave hello</span>
        </div>

        <p className={styles.status} aria-live="polite">
          <span className={`${styles.mark} ${waving ? styles.markOn : ""}`} aria-hidden />
          {waving ? "Waving hello" : "Touch the figure to say hello"}
        </p>
      </div>
    </DemoStage>
  );
}
