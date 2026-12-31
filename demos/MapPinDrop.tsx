"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./MapPinDrop.module.css";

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

// 先端(しずく形の下端)が刺さる座標。地図の上に散らした4か所
const PINS = [
  { x: 19, y: 70, name: "公園" },
  { x: 40, y: 48, name: "駅前" },
  { x: 66, y: 74, name: "図書館" },
  { x: 81, y: 52, name: "港" },
];

const STAGGER_MS = 90; // 隣のピンとの落ち始めのずれ
const AUTO_MS = 2400; // 無操作のとき選択を次へ送る間隔

export default function MapPinDrop({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const [run, setRun] = useState(0);
  const [active, setActive] = useState(-1);
  // 一度でも触ったら自動送りを止める(ボタンで落ち直すと再開)
  const [touched, setTouched] = useState(false);

  // 無操作の間は、全部が落ち終わってから選択を左から順に回す(録画で静止画にしないため)
  useEffect(() => {
    if (touched) return;
    const landed = params.duration * 1000 + STAGGER_MS * (PINS.length - 1) + 350;
    let iv: ReturnType<typeof setInterval> | undefined;
    const t = setTimeout(() => {
      setActive(0);
      iv = setInterval(() => setActive((a) => (a + 1) % PINS.length), AUTO_MS);
    }, reduce ? 600 : landed);
    return () => {
      clearTimeout(t);
      if (iv) clearInterval(iv);
    };
  }, [run, touched, params.duration, reduce]);

  const select = (i: number) => {
    setTouched(true);
    setActive(i);
  };

  const replay = () => {
    setRun((r) => r + 1);
    setActive(-1);
    setTouched(false);
  };

  const vars = {
    "--mpd-height": `${params.height}px`,
    "--mpd-duration": `${params.duration}s`,
    "--mpd-ease": `cubic-bezier(0.33, 0.85, 0.4, ${params.overshoot})`,
    "--mpd-float": `${params.float}px`,
  } as CSSProperties;

  return (
    <DemoStage hint="PC: ピンにポインタを乗せて選ぶ／スマホ: タップで選ぶ／ボタンで落とし直す">
      <div className={styles.plate} style={vars} data-reduce={reduce ? "" : undefined}>
        {/* まちの地図(ピンの落ちる面)。道・川・公園だけの簡単な絵 */}
        <svg className={styles.map} viewBox="0 0 720 405" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <path className={styles.park} d="M40 222 H238 V352 H40 Z M452 26 H560 V128 H452 Z" />
          <path className={styles.water} d="M720 118 C640 150 626 214 650 268 C668 312 640 360 600 405 H720 Z" />
          <path className={styles.minor} d="M0 96 H720 M0 372 H610 M110 0 V405 M362 0 V405 M584 0 V146 M238 200 V405 M452 0 V405 M0 206 L300 180" />
          <path className={styles.road} d="M-10 160 C150 176 220 190 330 194 S560 170 730 60 M282 -10 C286 120 300 260 344 415 M330 194 C420 250 500 290 610 300" />
          <path className={styles.rail} d="M-10 40 C180 60 300 130 420 150 S640 250 730 390" />
        </svg>

        {PINS.map((p, i) => (
          <button
            // 接頭辞付きの key で、落とし直すたびにノードごと作り直してアニメーションを頭から流す
            key={`pin-${run}-${i}`}
            type="button"
            className={styles.pin}
            data-pin=""
            data-active={active === i ? "true" : undefined}
            aria-label={p.name}
            aria-pressed={active === i}
            style={{ left: `${p.x}%`, top: `${p.y}%`, "--mpd-delay": `${i * STAGGER_MS}ms` } as CSSProperties}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") select(i);
            }}
            onClick={() => select(i)}
          >
            <span className={styles.shadow} aria-hidden>
              <span className={styles.shadowFloat} />
            </span>
            <span className={styles.drop} aria-hidden>
              <span className={styles.float}>
                <span className={styles.label}>{p.name}</span>
                <svg className={styles.icon} viewBox="0 0 32 44" width="44" height="60">
                  <path
                    d="M16 1.5C8 1.5 1.5 7.8 1.5 15.7 1.5 26.6 16 42.5 16 42.5S30.5 26.6 30.5 15.7C30.5 7.8 24 1.5 16 1.5Z"
                    className={styles.body}
                  />
                  <circle cx="16" cy="15.5" r="5.2" className={styles.hole} />
                </svg>
              </span>
            </span>
          </button>
        ))}

        <button type="button" className={styles.again} onClick={replay}>
          もう一度落とす
        </button>
      </div>
    </DemoStage>
  );
}
