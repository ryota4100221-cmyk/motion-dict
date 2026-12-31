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
          aria-label="手を振ってもらう"
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") wave();
          }}
          onClick={wave}
        >
          <svg viewBox="0 0 240 230" aria-hidden>
            {/* 耳と体(peek-a-boo と同じ、白い丸い体＋細い黒線) */}
            <circle className={styles.skin} cx="76" cy="74" r="15" />
            <circle className={styles.skin} cx="148" cy="74" r="15" />
            <path className={styles.skin} d="M42 208 C42 120 62 58 112 58 C162 58 182 120 182 208 Z" />
            <circle className={styles.eye} cx="92" cy="104" r="6" />
            <circle className={styles.eye} cx="132" cy="104" r="6" />
            <path className={styles.mouth} d={waving ? "M100 119 Q112 133 124 119" : "M103 122 Q112 129 121 122"} />
            {/* 下ろしたままの左手 */}
            <ellipse className={styles.skin} cx="44" cy="176" rx="12" ry="17" transform="rotate(18 44 176)" />
            {/* 振る右腕: 原点＝肩。回転の中心は transform-origin 0 0 */}
            <g transform="translate(164 136)">
              <g ref={armRef} className={styles.arm}>
                <g transform="rotate(-20)">
                  <path className={styles.sleeveLine} d="M0 0 V46" />
                  <path className={styles.sleeve} d="M0 -3 V46" />
                  <circle className={styles.hand} cx="0" cy="54" r="19" />
                  <path className={styles.finger} d="M-7 60 V67 M0 61 V69 M7 60 V67" />
                </g>
              </g>
            </g>
          </svg>
        </button>

        <div className={styles.ground} aria-hidden />

        <p className={styles.status} aria-live="polite">
          {waving ? "こんにちは！" : "さわると、手を振ります"}
        </p>
      </div>
    </DemoStage>
  );
}
