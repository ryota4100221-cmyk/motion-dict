"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import DemoStage from "@/components/motion/DemoStage";
import { addTick } from "@/lib/raf";
import type { ParamValues } from "@/lib/types";
import styles from "./ClockHandSweep.module.css";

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

// 観察元(Vimeo プレーヤーの Watch later ボタン・AnimatedClock)の値
const EASE = "cubic-bezier(0.2, 0.9, 1, 1)";
const DELAY = 100; // ms
const POP_MS = 250;

const ROWS = [
  { folio: "Plate 04", title: "Motion blur lap" },
  { folio: "Plate 11", title: "Hourglass loader" },
  { folio: "Plate 17", title: "Circle select" },
];

// 無操作が続いたら、上から保存→上から解除を順に繰り返す(ms)
const IDLE_AFTER = 1800;
const AUTO_STEP = 1200;

export default function ClockHandSweep({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const [saved, setSaved] = useState<boolean[]>(() => ROWS.map(() => false));
  const savedRef = useRef(saved);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const paramsRef = useRef(params);
  const touchedRef = useRef(false);
  const busyRef = useRef<boolean[]>(ROWS.map(() => false));

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  // ノードは呼ばれるたびに引き直す
  const parts = (i: number) => {
    const btn = btnRefs.current[i];
    if (!btn) return null;
    const icon = btn.querySelector<SVGSVGElement>("[data-icon]");
    const minute = btn.querySelector<SVGPathElement>('[data-hand="minute"]');
    const hour = btn.querySelector<SVGPathElement>('[data-hand="hour"]');
    if (!icon || !minute || !hour) return null;
    return { icon, minute, hour };
  };

  // ホバー: 分針だけ一周＋アイコンの pop
  const hover = (i: number) => {
    if (reduce || busyRef.current[i]) return;
    const p = parts(i);
    if (!p) return;
    const { duration, laps, pop } = paramsRef.current;
    p.minute.getAnimations().forEach((a) => a.cancel());
    p.icon.getAnimations().forEach((a) => a.cancel());
    p.minute.animate([{ transform: "rotate(0deg)" }, { transform: `rotate(${Math.round(laps) * 360}deg)` }], {
      duration: duration * 1000,
      delay: DELAY,
      easing: EASE,
    });
    p.icon.animate(
      [
        { transform: "scale(1)", easing: "ease-in-out" },
        { offset: 0.1, transform: `scale(${pop})`, easing: "ease-in-out" },
        { transform: "scale(1)" },
      ],
      { duration: POP_MS, delay: DELAY }
    );
  };

  // 保存／解除: 分針と時針を同じ向きに回す(解除は逆回し)。時針は終わった角度にとどめる
  const toggle = (i: number) => {
    const next = !savedRef.current[i];
    savedRef.current = savedRef.current.map((v, k) => (k === i ? next : v));
    setSaved(savedRef.current);
    if (reduce) return;
    const p = parts(i);
    if (!p) return;
    const { duration, laps, hourTurn } = paramsRef.current;
    const dir = next ? 1 : -1;
    const D = duration * 1000;
    for (const el of [p.minute, p.hour, p.icon]) el.getAnimations().forEach((a) => a.cancel());
    busyRef.current[i] = true;
    p.minute.animate([{ transform: "rotate(0deg)" }, { transform: `rotate(${dir * Math.round(laps) * 360}deg)` }], {
      duration: D,
      delay: DELAY,
      easing: EASE,
    });
    const from = next ? 0 : hourTurn;
    const to = next ? hourTurn : 0;
    // 終わった角度は React の style が持つので、アニメは終わったら外す
    p.hour
      .animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }], {
        duration: D,
        delay: DELAY,
        easing: EASE,
        fill: "backwards",
      })
      .finished.then(
        () => {
          busyRef.current[i] = false;
        },
        () => {
          busyRef.current[i] = false;
        }
      );
  };

  // 無操作時の自走。時刻は rAF の time だけで扱う
  useEffect(() => {
    if (reduce) return;
    let lastInput = -Infinity;
    let lastAuto = -Infinity;
    let step = 0;
    return addTick((time) => {
      if (touchedRef.current) {
        touchedRef.current = false;
        lastInput = time;
      }
      if (time - lastInput < IDLE_AFTER) return;
      if (time - lastAuto < AUTO_STEP) return;
      lastAuto = time;
      const i = step % ROWS.length;
      const wantSaved = step < ROWS.length;
      if (savedRef.current[i] !== wantSaved) toggle(i);
      step = (step + 1) % (ROWS.length * 2);
    });
    // toggle は毎回ノードを引き直すので依存に入れなくてよい
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  return (
    <DemoStage hint="PC: 時計にホバーで分針が一周・クリックで保存/解除 / スマホ: タップで保存/解除(無操作時は自動で再生)">
      <ul
        className={styles.list}
        onPointerMove={() => {
          // ポインタが一覧の上にある間は自走を止めておく
          touchedRef.current = true;
        }}
      >
        {ROWS.map((row, i) => (
          <li key={row.title} className={styles.row}>
            <span className={styles.text}>
              <span className={styles.folio}>{row.folio}</span>
              <span className={styles.title}>{row.title}</span>
            </span>
            <button
              type="button"
              ref={(el) => {
                btnRefs.current[i] = el;
              }}
              className={styles.btn}
              data-saved={saved[i] ? "" : undefined}
              aria-pressed={saved[i]}
              aria-label={saved[i] ? "Saved" : "Save for later"}
              onPointerEnter={(e) => {
                touchedRef.current = true;
                if (e.pointerType === "mouse") hover(i);
              }}
              onFocus={(e) => {
                touchedRef.current = true;
                if (e.currentTarget.matches(":focus-visible")) hover(i);
              }}
              onClick={() => {
                touchedRef.current = true;
                toggle(i);
              }}
            >
              <svg
                className={styles.icon}
                viewBox="0 0 24 24"
                fill="none"
                data-icon=""
                aria-hidden
              >
                <circle className={styles.face} cx="12" cy="12" r="10.77" strokeWidth="2.46" />
                <path
                  className={styles.hand}
                  data-hand="minute"
                  d="M11.94 11.61V5.49"
                  strokeWidth="2.08"
                  strokeLinecap="round"
                />
                <path
                  className={styles.hand}
                  data-hand="hour"
                  d="M15.19 13.97L11.94 11.97"
                  strokeWidth="2.08"
                  strokeLinecap="round"
                  style={{ transform: `rotate(${saved[i] ? params.hourTurn : 0}deg)` } as CSSProperties}
                />
              </svg>
              <span className={styles.label} aria-hidden>
                {saved[i] ? "Saved" : "Save for later"}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </DemoStage>
  );
}
