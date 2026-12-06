"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import DemoStage from "@/components/motion/DemoStage";
import { addTick } from "@/lib/raf";
import type { ParamValues } from "@/lib/types";
import styles from "./CircleSelect.module.css";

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

const CHOICES = ["Linear", "Ease out", "Overshoot", "Steps"];

const IDLE_WAIT = 2400; // この時間操作が無ければ自走に戻る(ms)
const AUTO_GHOST = 600; // 自走: 次の選択肢を下書きしてから選ぶまで(ms)
const AUTO_STEP = 1600; // 自走: 1つ選んでから次を選ぶまで(ms)

// 観察元(gettingmarried.fyi の RSVP)の丸: 右上から反時計回り、半径を少しずつ広げて書き終わりを外側に重ねる
const START_DEG = -43;
const K_START = 0.97;
const K_END = 1.05;
const PAD_X = 14; // 丸が語の外へはみ出す余白(px)
const PAD_Y = 10;
const SAMPLES = 96;

function ringPath(w: number, h: number, overshoot: number): string {
  const cx = w / 2;
  const cy = h / 2;
  const rx = (w / 2) * 0.92;
  const ry = (h / 2) * 0.86;
  const sweep = 360 + overshoot;
  let d = "";
  for (let i = 0; i <= SAMPLES; i++) {
    const t = i / SAMPLES;
    const a = ((START_DEG - sweep * t) * Math.PI) / 180;
    const k = K_START + (K_END - K_START) * t;
    const x = cx + rx * k * Math.cos(a);
    const y = cy + ry * k * Math.sin(a);
    d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return d.trim();
}

function Ring({ overshoot, tilt }: { overshoot: number; tilt: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setSize({ w: Math.round(width), h: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <svg
      ref={ref}
      className={styles.ring}
      style={{
        transform: `rotate(${tilt}deg)`,
        left: -PAD_X,
        top: -PAD_Y,
        width: `calc(100% + ${PAD_X * 2}px)`,
        height: `calc(100% + ${PAD_Y * 2}px)`,
      }}
      viewBox={`0 0 ${size.w || 1} ${size.h || 1}`}
      aria-hidden
    >
      {size.w > 0 && <path d={ringPath(size.w, size.h, overshoot)} pathLength={100} />}
    </svg>
  );
}

export default function CircleSelect({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const [picked, setPicked] = useState(-1);
  const [preview, setPreview] = useState(-1);

  const pickedRef = useRef(-1);
  const touchedRef = useRef(false);
  // 最後に操作された時刻は rAF の time からだけ確定させる(performance.now は lint で落ちる)
  const lastInputRef = useRef(-Infinity);
  const nextRef = useRef(0);
  const stageRef = useRef<"ghost" | "pick">("ghost");

  const pick = (i: number) => {
    pickedRef.current = i;
    setPicked(i);
  };

  const onChange = (i: number) => {
    touchedRef.current = true;
    setPreview(-1);
    pick(i);
  };

  // 無操作のあいだは「次を下書き→選ぶ」を左から順に繰り返す。録画のループ動画にも丸が描かれる
  useEffect(() => {
    if (reduce) return;
    return addTick((time) => {
      if (touchedRef.current) {
        touchedRef.current = false;
        lastInputRef.current = time;
        nextRef.current = time + IDLE_WAIT;
        stageRef.current = "ghost";
        return;
      }
      if (time - lastInputRef.current < IDLE_WAIT) return;
      if (time < nextRef.current) return;
      const next = (pickedRef.current + 1) % CHOICES.length;
      if (stageRef.current === "ghost") {
        setPreview(next);
        stageRef.current = "pick";
        nextRef.current = time + AUTO_GHOST;
      } else {
        setPreview(-1);
        pick(next);
        stageRef.current = "ghost";
        nextRef.current = time + AUTO_STEP - AUTO_GHOST;
      }
    });
  }, [reduce]);

  const vars = {
    "--cs-dur": `${params.duration}s`,
    "--cs-ghost": String(params.ghost),
  } as CSSProperties;

  return (
    <DemoStage hint="PC: 選択肢にホバーで下書き・クリックで丸 / スマホ: タップで丸">
      <fieldset className={styles.sheet} style={vars}>
        <legend className={styles.question}>
          <span className={styles.folio}>Glossary quiz · Entry 07</span>
          Which easing settles past the mark, then back?
        </legend>
        <div className={styles.choices}>
          {CHOICES.map((label, i) => (
            <label
              key={label}
              className={styles.choice}
              data-preview={preview === i && picked !== i ? "" : undefined}
              onPointerEnter={() => {
                touchedRef.current = true;
                setPreview(-1);
              }}
            >
              <input
                type="radio"
                name="circle-select-demo"
                className={styles.input}
                checked={picked === i}
                onChange={() => onChange(i)}
              />
              <span className={styles.word}>
                {label}
                <Ring
                  overshoot={params.overshoot}
                  tilt={(i % 2 === 0 ? -1 : 0.93) * params.tilt}
                />
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </DemoStage>
  );
}
