"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { AnimationEvent, CSSProperties, MouseEvent } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./BirdFlock.module.css";

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
// 放っておかれたとき、最後に群れを放ってから次を自分で放つまで
const IDLE_MS = 3200;
// 同時に空にいる群れの上限(古いものから消す)
const MAX_FLOCKS = 6;
// 放っておかれたときに群れを放つ位置(空の幅・高さに対する比)。順に回す
const AUTO_SPOTS: [number, number][] = [
  [0.78, 0.4],
  [0.9, 0.58],
  [0.66, 0.28],
];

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

type Bird = { x: number; y: number; scale: number; delay: number };
type Flock = { id: number; x: number; y: number; flight: number; flap: number; birds: Bird[] };

// 群れごとに決まる擬似乱数(mulberry32)。描画のたびに変わらないよう id から作る
function seeded(seed: number) {
  let a = seed * 2654435761;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 観察元(siman.li の空のクリック)の並べ方をそのまま一般化する。
// a 番目(0始まり)は 列 l = ceil(a/2)・左右 h = 奇数なら上(-1)/偶数なら下(+1)。
// 先頭が (0,0)、後ろの鳥ほど右(＝進行方向の後ろ)へ l×spacing、上下へ l×spacing×0.56 開いて V 字になる
function makeFlock(id: number, count: number, spacing: number): Bird[] {
  const r = seeded(id);
  const jitter = spacing * 0.18;
  return Array.from({ length: count }, (_, a) => {
    const l = Math.ceil(a / 2);
    const h = a % 2 ? -1 : 1;
    return {
      x: l * spacing + (r() - 0.5) * 2 * jitter,
      y: h * l * spacing * 0.56 + (r() - 0.5) * 2 * jitter,
      scale: 0.8 + r() * 0.5,
      // 羽ばたきの位相を 0〜0.4s ずらす(揃うと編隊飛行の機械に見える)
      delay: -r() * 0.4,
    };
  });
}

export default function BirdFlock({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const [flocks, setFlocks] = useState<Flock[]>([]);

  const skyRef = useRef<HTMLButtonElement>(null);
  const idRef = useRef(0);
  const spotRef = useRef(0);
  const idleRef = useRef<number | undefined>(undefined);
  const paramsRef = useRef(params);
  const reduceRef = useRef(reduce);

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    reduceRef.current = reduce;
  }, [reduce]);

  // 空の中の (x, y) から群れを1つ放つ。値は放った瞬間のものを群れに焼き込む
  const releaseAt = (x: number, y: number) => {
    const { count, spacing, flight, flap } = paramsRef.current;
    const id = ++idRef.current;
    const birds = makeFlock(id, Math.round(count), spacing);
    setFlocks((fs) => [...fs.slice(-(MAX_FLOCKS - 1)), { id, x, y, flight, flap, birds }]);

    // 放っておかれたら、少し待って自分でまた放つ(reduced-motion では自動で放たない)
    window.clearTimeout(idleRef.current);
    if (!reduceRef.current) idleRef.current = window.setTimeout(releaseAuto, IDLE_MS);
  };

  const releaseAuto = () => {
    const sky = skyRef.current;
    if (!sky) return;
    const [fx, fy] = AUTO_SPOTS[spotRef.current++ % AUTO_SPOTS.length];
    releaseAt(sky.clientWidth * fx, sky.clientHeight * fy);
  };

  // 読み込み直後に1群れ放ち、以降は放っておかれるたびに3.2sおきに自分から放つ
  useEffect(() => {
    const first = window.setTimeout(() => {
      if (!reduceRef.current) releaseAuto();
    }, 300);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(idleRef.current);
    };
    // releaseAuto は ref だけを読むので張り直さない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    // キーボード(Enter / Space)は座標が無いので、空の右寄りの真ん中から放つ
    if (e.detail === 0) {
      releaseAt(rect.width * 0.75, rect.height * 0.45);
      return;
    }
    releaseAt(e.clientX - rect.left, e.clientY - rect.top);
  };

  // 飛び去り終えた群れを DOM から外す(羽ばたきは infinite なので終わりは飛行の1本だけ)
  const onFlockEnd = (id: number) => (e: AnimationEvent<HTMLSpanElement>) => {
    if (e.target !== e.currentTarget) return;
    setFlocks((fs) => fs.filter((f) => f.id !== id));
  };

  const last = flocks[flocks.length - 1];

  return (
    <DemoStage hint="PC: 空をクリックすると、その地点から鳥の群れが羽ばたいて左上へ飛び去る／スマホ: 空をタップ。放っておくと3秒ほどおきに自分から群れが飛ぶ">
      <div className={`${styles.field} ${reduce ? styles.reduce : ""}`}>
        <button
          ref={skyRef}
          type="button"
          className={styles.sky}
          aria-label="Release a flock of birds"
          onClick={onClick}
        >
          {flocks.map((f) => (
            <span
              key={`flock-${f.id}`}
              className={styles.flock}
              style={
                {
                  left: f.x,
                  top: f.y,
                  "--bird-flock-flight": `${f.flight}s`,
                  "--bird-flock-flap": `${f.flap}s`,
                } as CSSProperties
              }
              onAnimationEnd={onFlockEnd(f.id)}
            >
              {f.birds.map((b, i) => (
                <svg
                  key={`bird-${f.id}-${i}`}
                  className={styles.bird}
                  viewBox="-7.5 -3 15 6"
                  style={{ left: b.x, top: b.y, transform: `translate(-50%, -50%) scale(${b.scale})` }}
                  aria-hidden
                >
                  <path
                    className={styles.wing}
                    d="M-7,0 q3.5,-4.2 7,0 q3.5,-4.2 7,0"
                    style={{ animationDelay: `${b.delay.toFixed(2)}s` }}
                  />
                </svg>
              ))}
            </span>
          ))}
        </button>

        <div className={styles.horizon}>
          <span className={styles.label}>Plate 12</span>
          <span className={styles.label}>Entry — bird flock</span>
        </div>

        <p className={styles.status} aria-live="polite">
          <span className={`${styles.mark} ${flocks.length ? styles.markOn : ""}`} aria-hidden />
          {last ? `${last.birds.length} birds in the sky` : "Tap the sky to release a flock"}
        </p>
      </div>
    </DemoStage>
  );
}
