"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./ChannelSwitch.module.css";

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

// 2枚の画面を交互に映す(始まりと終わりが同じ状態になる)
const CHANNELS = [
  { ch: "CH 03", src: "/motion-dict/demo/photo-03.jpg", title: "Plate 03 — Typewriter" },
  { ch: "CH 14", src: "/motion-dict/demo/photo-14.jpg", title: "Plate 14 — Reading room" },
];
const HOLD = 1800; // 次の自動切り替えまでの静止(ms)
const STEP = "steps(1, end)"; // どの区間も補間せずコマで刻む
// 出典(arcmarumo.com の --channel-bands)と同じ、不揃いな黒と透明の帯
const BANDS =
  "repeating-linear-gradient(to bottom, #000 0 14px, transparent 14px 19px, #000 19px 47px, transparent 47px 49px, #000 49px 83px, transparent 83px 90px)";
const SNOW_POS = ["0px 0px", "-61px 43px", "37px -89px", "-113px -17px", "71px 101px", "-29px 59px"];
const BLUE_ON = 0.296;
const BLUE_OFF = 0.444;
const NEW_IN = 0.518;

type Frame = {
  offset: number;
  x?: number; // %
  y?: number; // %
  skew?: number; // deg
  scale?: number;
  filter?: string;
  bands?: boolean;
  clip?: number; // 下から欠ける量 %
  opacity?: number;
};

function toKeyframe(f: Frame): Keyframe {
  return {
    offset: f.offset,
    transform: `translate(${(f.x ?? 0).toFixed(2)}%, ${(f.y ?? 0).toFixed(2)}%) scale(${(f.scale ?? 1).toFixed(3)}) skewX(${(f.skew ?? 0).toFixed(2)}deg)`,
    filter: f.filter ?? "none",
    maskImage: f.bands ? BANDS : "none",
    clipPath: `inset(0px 0px ${f.clip ?? 0}% 0px)`,
    opacity: f.opacity ?? 1,
    easing: STEP,
  };
}

// 旧画面: 6コマ揺れて白く飛び、下から欠けて 22.2% で消える。f = jitter / 5(出典の値が f=1)
function outFrames(f: number): Keyframe[] {
  return [
    { offset: 0, x: -2 * f, skew: -3 * f, filter: "brightness(1.35) contrast(1.4)" },
    { offset: 0.037, x: 3 * f, skew: 4 * f, filter: "brightness(1.5) contrast(1.6)", bands: true },
    { offset: 0.074, x: -1 * f, y: -2 * f, filter: "contrast(2.2) brightness(1.5)" },
    { offset: 0.111, x: 4 * f, skew: -6 * f, filter: "brightness(1.4) contrast(1.5)", bands: true },
    { offset: 0.148, y: -4 * f, clip: 40, filter: "brightness(0.7) contrast(1.6)" },
    { offset: 0.185, x: 1 * f, y: -9 * f, clip: 74, filter: "brightness(0.45)" },
    { offset: 0.222, opacity: 0 },
    { offset: 1, opacity: 0 },
  ].map(toKeyframe);
}

// 新画面: 51.8% で映り、揺れを減らしながら 88.8% で静止、92.5% で filter も戻る
function inFrames(f: number): Keyframe[] {
  return [
    { offset: 0, opacity: 0 },
    { offset: NEW_IN - 0.008, opacity: 0 },
    { offset: NEW_IN, x: -5 * f, y: 8 * f, scale: 1 + 0.1 * f, skew: -5 * f, filter: "contrast(2.2) brightness(1.6)", bands: true },
    { offset: 0.555, x: 4 * f, y: -4 * f, scale: 1 + 0.07 * f, skew: 4 * f, filter: "brightness(1.45) contrast(1.6)" },
    { offset: 0.592, x: -3 * f, y: 2 * f, scale: 1 + 0.05 * f, filter: "contrast(1.8) brightness(1.2)", bands: true },
    { offset: 0.63, x: 2.5 * f, scale: 1 + 0.03 * f, skew: -3 * f, filter: "brightness(1.35) contrast(1.4)" },
    { offset: 0.666, x: -1.5 * f, scale: 1 + 0.02 * f, filter: "contrast(1.4)" },
    { offset: 0.703, x: 1 * f, filter: "brightness(1.15) contrast(1.25)" },
    { offset: 0.777, x: -0.5 * f, filter: "contrast(1.12)" },
    { offset: 0.851, x: 0.8 * f, skew: -1 * f, filter: "contrast(1.08)", bands: true },
    { offset: 0.888, filter: "contrast(1.05)" },
    { offset: 0.925 },
    { offset: 1 },
  ].map(toKeyframe);
}

// 静止時の見え方を DOM に直接書く(アニメーションを cancel した後もずれない)
function settle(els: (HTMLDivElement | null)[], cur: number) {
  els.forEach((el, i) => {
    if (!el) return;
    el.getAnimations().forEach((a) => a.cancel());
    el.style.opacity = i === cur ? "1" : "0";
    el.style.zIndex = i === cur ? "2" : "1";
  });
}

export default function ChannelSwitch({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const { duration, jitter, snowFps, flash } = params;
  const screenRefs = useRef<(HTMLDivElement | null)[]>([null, null]);
  const snowRef = useRef<HTMLDivElement>(null);
  const blueRef = useRef<HTMLDivElement>(null);
  const curRef = useRef(0); // いま映っている画面
  const busyRef = useRef(false);
  const timers = useRef<number[]>([]);
  const [osd, setOsd] = useState(0); // 右上の表示(新画面が映った瞬間に替える)
  const [run, setRun] = useState(0); // ボタンで今すぐ切り替える

  useEffect(() => {
    const list = timers.current;
    const clear = () => {
      list.forEach((t) => window.clearTimeout(t));
      list.length = 0;
    };
    const stopAll = () => {
      [snowRef.current, blueRef.current, ...screenRefs.current].forEach((el) =>
        el?.getAnimations().forEach((a) => {
          a.onfinish = null;
          a.cancel();
        })
      );
    };

    const switchNow = () => {
      if (busyRef.current) return;
      const from = curRef.current;
      const to = 1 - from;
      // 毎回引き直す(ノードが入れ替わっても主役が止まらない)
      const oldEl = screenRefs.current[from];
      const newEl = screenRefs.current[to];
      const snow = snowRef.current;
      const blue = blueRef.current;
      if (!oldEl || !newEl || !snow || !blue) return;

      if (reduce) {
        curRef.current = to;
        settle(screenRefs.current, to);
        setOsd(to);
        return;
      }

      busyRef.current = true;
      const ms = duration * 1000;
      const f = jitter / 5;
      newEl.style.zIndex = "3"; // 映り込む側を手前へ
      oldEl.animate(outFrames(f), { duration: ms, fill: "forwards" });
      const last = newEl.animate(inFrames(f), { duration: ms, fill: "forwards" });

      // 砂嵐: ノイズ画像の位置を 1/snowFps s ごとに6か所へ飛ばす
      snow.animate(
        [...SNOW_POS, SNOW_POS[0]].map((p, i) => ({
          offset: i / SNOW_POS.length,
          backgroundPosition: p,
          easing: STEP,
        })),
        { duration: (SNOW_POS.length * 1000) / snowFps, iterations: Infinity }
      );
      if (flash === 0) {
        blue.animate(
          [
            { offset: 0, opacity: 0, easing: STEP },
            { offset: BLUE_ON, opacity: 1, easing: STEP },
            { offset: BLUE_OFF, opacity: 0, easing: STEP },
            { offset: 1, opacity: 0 },
          ],
          { duration: ms }
        );
      }
      list.push(window.setTimeout(() => setOsd(to), ms * NEW_IN));

      last.onfinish = () => {
        snowRef.current?.getAnimations().forEach((a) => a.cancel());
        curRef.current = to;
        settle(screenRefs.current, to);
        busyRef.current = false;
        list.push(window.setTimeout(switchNow, HOLD));
      };
    };

    stopAll();
    clear();
    busyRef.current = false;
    settle(screenRefs.current, curRef.current);
    if (run > 0) switchNow();
    else if (!reduce) list.push(window.setTimeout(switchNow, HOLD));

    return () => {
      clear();
      stopAll();
      busyRef.current = false;
    };
  }, [reduce, duration, jitter, snowFps, flash, run]);

  const onChange = () => {
    if (busyRef.current) return; // 切り替え中の操作は無視する
    setRun((n) => n + 1);
  };

  return (
    <DemoStage
      hint="自動で数秒ごとに切り替わる / PC: Change channel をクリックで今すぐ / スマホ: タップ"
      className={styles.stage}
    >
      <div className={styles.tv} data-md-bleed="">
        <div ref={snowRef} className={styles.snow} aria-hidden />
        <div ref={blueRef} className={styles.blue} aria-hidden />
        {CHANNELS.map((c, i) => (
          <div
            key={`screen-${c.ch}`}
            ref={(el) => {
              screenRefs.current[i] = el;
            }}
            className={styles.screen}
            style={{ opacity: i === 0 ? 1 : 0, zIndex: i === 0 ? 2 : 1 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.src} alt={c.title} className={styles.photo} draggable={false} />
            <p className={styles.title}>{c.title}</p>
          </div>
        ))}
        <p className={styles.osd} aria-live="polite">
          <i className={styles.dot} aria-hidden />
          {CHANNELS[osd].ch}
        </p>
      </div>

      <button type="button" className={styles.button} onClick={onChange}>
        Change channel
      </button>
    </DemoStage>
  );
}
