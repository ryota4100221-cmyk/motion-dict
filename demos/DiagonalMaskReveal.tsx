"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import DemoStage from "@/components/motion/DemoStage";
import { addTick } from "@/lib/raf";
import type { ParamValues } from "@/lib/types";
import styles from "./DiagonalMaskReveal.module.css";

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

const PHOTOS = ["05", "14", "03", "17", "11"];
const CUT = 1.25; // 窓の中の写真を切り替える間隔(s)
const SNAP_FROM = 0.2; // ここを超えて手を離すと、最後まで吸い付く
const SNAP_TIME = 1.5;
const SNAP_IDLE = 0.12;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const quartInOut = (v: number) => (v < 0.5 ? 8 * v ** 4 : 1 - 8 * (1 - v) ** 4);
const quartOut = (v: number) => 1 - (1 - v) ** 4;
const quadOut = (v: number) => 1 - (1 - v) ** 2;
const quadInOut = (v: number) => (v < 0.5 ? 2 * v * v : 1 - 2 * (1 - v) ** 2);
const pct = (v: number) => `${v.toFixed(3)}%`;

// 等高線のように折れた縦線。隣どうしの間隔を波で詰めたり開いたりする
function drawContours(c: CanvasRenderingContext2D, w: number, h: number, t: number) {
  c.clearRect(0, 0, w, h);
  c.beginPath();
  let x0 = -160;
  for (let i = 0; x0 < w + 160; i += 1) {
    let x = x0;
    const knee = h * (0.36 + Math.sin(i / 10) * 0.16);
    const knee2 = h * (0.74 + Math.cos(i / 13) * 0.1);
    for (let y = -10; y <= h + 20; y += 20) {
      const px = x + Math.cos(x * 0.002 + t * 0.5) * 22;
      const py = y + Math.sin(y * 0.0015 + t * 0.35) * 10;
      if (y < 0) c.moveTo(px, py);
      else c.lineTo(px, py);
      x += y < knee ? 4.6 : y < knee2 ? -4.2 : 2.6;
    }
    x0 += 7 + Math.abs(Math.sin(i / 10)) * 19;
  }
  c.stroke();
}

type Tone = "photo" | "dark" | "light";

// 同じ見出しを3枚。位置は完全に同じで、色と切り抜きだけが違う
function Copy({ tone }: { tone: Tone }) {
  return (
    <div className={styles.copy} aria-hidden={tone === "photo" ? undefined : true}>
      <p className={styles.title}>
        <span className={styles.line}>
          <span>Turn the</span>
        </span>
        <span className={styles.line}>
          <span>glossary page?</span>
        </span>
      </p>
      {tone !== "dark" && (
        <span className={styles.arrow}>
          <svg viewBox="0 0 187 181" aria-hidden>
            <path d="M0 74H112L66 20L92 0L187 90L92 181L66 160L112 107H0Z" />
          </svg>
        </span>
      )}
      {tone === "dark" && (
        <div className={styles.note}>
          <p>
            Every motion has a name,
            <br />
            and every name
            <br />
            opens a plate.
          </p>
          <small>
            Entry 251 — from a narrow slit
            <br />
            to the full spread.
          </small>
        </div>
      )}
      {tone !== "dark" && <span className={styles.folio}>Folio 251 — Index</span>}
    </div>
  );
}

export default function DiagonalMaskReveal({ params }: { params: ParamValues }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const darkRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const photosRef = useRef<HTMLDivElement>(null);
  const paramsRef = useRef(params);
  const restartRef = useRef(true);
  const reduce = useReducedMotion();

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  // 開く時間を変えたときだけ、登場からやり直す
  useEffect(() => {
    restartRef.current = true;
  }, [params.open]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const frame = frameRef.current;
    const dark = darkRef.current;
    const light = lightRef.current;
    const canvas = canvasRef.current;
    const photos = photosRef.current;
    const ctx = canvas?.getContext("2d");
    if (!scroller || !frame || !dark || !light || !canvas || !photos || !ctx) return;
    const shots = Array.from(photos.children) as HTMLImageElement[];

    let w = 1;
    let h = 1;
    let last = -1;
    let elapsed = 0;
    let clock = 0;
    let waited = 0;
    let lastTop = 0;
    let idle = 0;
    let down = true;
    let snap: { from: number; to: number; t: number } | null = null;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, canvas.clientWidth);
      h = Math.max(1, canvas.clientHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.strokeStyle = "rgba(10, 10, 10, 0.24)";
      ctx.lineWidth = 1;
      drawContours(ctx, w, h, clock);
    };

    // e=登場からの秒、p=スクロールの進み(0〜1)
    const paint = (e: number, p: number) => {
      const { open, width, slant } = paramsRef.current;
      const s = quartInOut(clamp01(e / open)); // 登場: 0→1
      const k = quadOut(p); // スクロール: 0→1
      const shut = 1 - s;
      const topL = 47.5 - width / 2;
      const topR = 47.5 + width / 2;
      const left = (v: number) => pct(v * (1 - k) + (100 - v) * shut);
      const right = (v: number) => pct(v * s + (100 - v) * k);
      dark.style.clipPath = `polygon(0 0, ${left(topL)} 0, ${left(topL - 2)} 30%, ${left(topL + slant * 0.95)} 100%, 0 100%)`;
      light.style.clipPath = `polygon(${right(topR)} 0, 100% 0, 100% 100%, ${right(Math.min(100, topR + slant))} 100%)`;

      const title = quartOut(clamp01((e - open * 0.7) / 0.85));
      const arrow = quartOut(clamp01((e - open * 0.77) / 0.75));
      const note = quartOut(clamp01((e - open * 0.8) / 0.65));
      const away = quadInOut(clamp01(p / 0.875));
      const set = (key: string, v: string) => frame.style.setProperty(key, v);
      set("--dmr-rise", pct((1 - title) * 100));
      set("--dmr-arrow", pct((1 - arrow) * -101));
      set("--dmr-note", pct((1 - note) * 60));
      set("--dmr-note-o", note.toFixed(3));
      set("--dmr-up", away.toFixed(4));
      set("--dmr-text", pct(quadInOut(p) * -50));
    };

    const show = (t: number) => {
      const at = Math.floor(t / CUT) % shots.length;
      const q = (t % CUT) / CUT;
      shots.forEach((img, i) => {
        img.style.visibility = i === at ? "visible" : "hidden";
      });
      shots[at].style.transform = `scale(${(1.12 - q * 0.06).toFixed(4)}) translate3d(${(1.4 - q * 2.8).toFixed(3)}%, 0, 0)`;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // 動きを減らす設定では、窓が開いた1枚で止める(スクロール区間もCSS側で畳む)
    if (reduce) {
      const removeStill = addTick(() => paint(1e6, 0));
      return () => {
        ro.disconnect();
        removeStill();
      };
    }

    const cancelSnap = () => {
      snap = null;
      idle = 0;
    };
    scroller.addEventListener("wheel", cancelSnap, { passive: true });
    scroller.addEventListener("touchstart", cancelSnap, { passive: true });

    const removeTick = addTick((time) => {
      const dt = last < 0 ? 0 : Math.min(0.1, (time - last) / 1000);
      last = time;
      if (restartRef.current) {
        restartRef.current = false;
        elapsed = 0;
        clock = 0;
        snap = null;
        scroller.scrollTop = 0;
        lastTop = 0;
      }
      // 1枚目が読めるまで幕を開けない(待つのは最長3s)
      if (!shots[0].complete && waited < 3) waited += dt;
      else {
        elapsed += dt;
        clock += dt;
      }

      const room = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
      if (snap) {
        snap.t = Math.min(1, snap.t + dt / SNAP_TIME);
        scroller.scrollTop = snap.from + (snap.to - snap.from) * quadInOut(snap.t);
        lastTop = scroller.scrollTop;
        if (snap.t >= 1) snap = null;
      } else {
        const top = scroller.scrollTop;
        if (Math.abs(top - lastTop) > 0.5) {
          down = top > lastTop;
          lastTop = top;
          idle = 0;
        } else idle += dt;
        const at = top / room;
        if (idle > SNAP_IDLE && at > 0.002 && at < 0.998) {
          if (down && at > SNAP_FROM) snap = { from: top, to: room, t: 0 };
          else if (!down && at < 1 - SNAP_FROM) snap = { from: top, to: 0, t: 0 };
        }
      }

      const p = clamp01(scroller.scrollTop / room);
      paint(elapsed, p);
      show(clock);
      if (p < 0.99) drawContours(ctx, w, h, clock);
    });

    return () => {
      ro.disconnect();
      removeTick();
      scroller.removeEventListener("wheel", cancelSnap);
      scroller.removeEventListener("touchstart", cancelSnap);
    };
  }, [reduce]);

  return (
    <DemoStage className={styles.stage} hint="ステージ内をスクロール">
      <div className={styles.scroller} ref={scrollerRef} data-md-scroller="">
        <div
          className={styles.track}
          style={{ height: reduce ? "100%" : `${(1 + params.distance) * 100}%` }}
        >
          <div
            className={styles.frame}
            ref={frameRef}
            style={{ height: reduce ? "100%" : `${100 / (1 + params.distance)}%` }}
          >
            <div className={styles.photos} ref={photosRef} data-md-bleed="">
              {PHOTOS.map((n, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={n}
                  src={`/motion-dict/demo/photo-${n}.jpg`}
                  alt=""
                  draggable={false}
                  style={{ visibility: i === 0 ? "visible" : "hidden" }}
                />
              ))}
            </div>
            <div className={styles.photoCopy}>
              <Copy tone="photo" />
            </div>
            <div className={styles.dark} ref={darkRef}>
              <Copy tone="dark" />
            </div>
            <div className={styles.light} ref={lightRef} data-dmr-light="">
              <canvas className={styles.contours} ref={canvasRef} aria-hidden />
              <Copy tone="light" />
            </div>
            <div className={styles.rail} aria-hidden>
              <b>MD</b>
              <i />
              <span>Glossary</span>
            </div>
            <div className={styles.card}>
              <strong>Diagonal mask</strong>
              <p>A slanted slit opens onto the plate. Scroll and the slit takes the whole spread.</p>
              <button
                type="button"
                data-dmr-replay=""
                onClick={() => {
                  restartRef.current = true;
                }}
              >
                Replay opening
              </button>
            </div>
          </div>
        </div>
      </div>
    </DemoStage>
  );
}
