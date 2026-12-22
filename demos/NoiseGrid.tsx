"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties, PointerEvent } from "react";
import DemoStage from "@/components/motion/DemoStage";
import { addTick } from "@/lib/raf";
import type { ParamValues } from "@/lib/types";
import styles from "./NoiseGrid.module.css";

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

const INK = "#0a0a0a";
const PAPER = "#f4f4f1";
// 登場の始点。ここから params.cell まで引く
const START_CELL = 150;
const CHAR_DELAY = 0.1;
const CHAR_STAGGER = 0.04;
const SCRAMBLE = 0.8;
const SCRAMBLE_STEP = 1 / 6;
// 反転の輪
const WAVE_SPEED = 0.9; // px/ms
const WAVE_LIFE = 2200; // ms
const WAVE_GAP = 400; // ms

const LINES = ["motion", "Glossary"];

// 0〜255 の並べ替え表。種を固定して、毎回同じ地形から始める
const PERM = (() => {
  let s = 1;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return Uint8Array.from({ length: 512 }, (_, i) => p[i & 255]);
})();

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (t: number, a: number, b: number) => a + t * (b - a);

function grad(hash: number, x: number, y: number, z: number): number {
  const h = hash & 15;
  const u = h < 8 ? x : y;
  const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return (h & 1 ? -u : u) + (h & 2 ? -v : v);
}

function perlin(px: number, py: number, pz: number): number {
  const X = Math.floor(px) & 255;
  const Y = Math.floor(py) & 255;
  const Z = Math.floor(pz) & 255;
  const x = px - Math.floor(px);
  const y = py - Math.floor(py);
  const z = pz - Math.floor(pz);
  const u = fade(x);
  const v = fade(y);
  const a = PERM[X] + Y;
  const b = PERM[X + 1] + Y;
  const aa = PERM[a] + Z;
  const ab = PERM[a + 1] + Z;
  const ba = PERM[b] + Z;
  const bb = PERM[b + 1] + Z;
  const plane = (o: number, dz: number) =>
    lerp(
      v,
      lerp(u, grad(PERM[aa + o], x, y, dz), grad(PERM[ba + o], x - 1, y, dz)),
      lerp(u, grad(PERM[ab + o], x, y - 1, dz), grad(PERM[bb + o], x - 1, y - 1, dz))
    );
  return lerp(fade(z), plane(0, z), plane(1, z - 1));
}

// 4オクターブ重ねて 0〜1 へ。2値化の境目は 0.5
function noise(x: number, y: number, z: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i += 1) {
    sum += amp * perlin(x * freq, y * freq, z * freq);
    amp *= 0.5;
    freq *= 2;
  }
  return Math.min(1, Math.max(0, 0.5 + sum * 0.82));
}

const expoOut = (p: number) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));

type Wave = { x: number; y: number; t0: number };

export default function NoiseGrid({ params }: { params: ParamValues }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const paramsRef = useRef(params);
  // 次の tick で処理する操作。時刻は rAF 側の time だけを使う
  const pendingWave = useRef<{ x: number; y: number } | null>(null);
  const [run, setRun] = useState(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  // run が変わるたびに登場から組み直す
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !ctx) return;

    let dpr = 1;
    let cellPx = 0; // 実画素でのマスの一辺
    let cols = 0;
    let rows = 0;
    let ox = 0;
    let oy = 0;
    let drawn = new Int8Array(0); // 前のフレームの状態。変わったマスだけ描き直す
    let tiles: HTMLCanvasElement[] = [];
    let waves: Wave[] = [];
    let start = -1;
    let last = -1;
    let t = 0;
    let stillSig = "";

    const makeTile = (on: boolean) => {
      const tile = document.createElement("canvas");
      tile.width = cellPx;
      tile.height = cellPx;
      const c = tile.getContext("2d");
      if (!c) return tile;
      c.fillStyle = on ? PAPER : INK;
      c.fillRect(0, 0, cellPx, cellPx);
      c.fillStyle = on ? INK : PAPER;
      c.font = `500 ${cellPx * 0.62}px Menlo, Monaco, Consolas, monospace`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(on ? "1" : "0", cellPx / 2, cellPx * 0.53);
      return tile;
    };

    const setGrid = (cell: number) => {
      const next = Math.max(8, Math.round(cell * dpr));
      if (next === cellPx) return;
      cellPx = next;
      cols = Math.ceil(canvas.width / cellPx);
      rows = Math.ceil(canvas.height / cellPx);
      ox = Math.floor((canvas.width - cols * cellPx) / 2);
      oy = Math.floor((canvas.height - rows * cellPx) / 2);
      drawn = new Int8Array(cols * rows).fill(-1);
      tiles = [makeTile(false), makeTile(true)];
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      cellPx = 0;
      stillSig = "";
    };

    const paint = (time: number) => {
      const { scale } = paramsRef.current;
      const size = cellPx / dpr;
      const band = size * 1.4;
      for (let r = 0; r < rows; r += 1) {
        const y = oy / dpr + (r + 0.5) * size;
        for (let c = 0; c < cols; c += 1) {
          const x = ox / dpr + (c + 0.5) * size;
          let on = noise(x * scale, y * scale, t) > 0.5;
          for (const w of waves) {
            const d = Math.hypot(x - w.x, y - w.y);
            if (Math.abs(d - (time - w.t0) * WAVE_SPEED) < band) on = !on;
          }
          const i = r * cols + c;
          const v = on ? 1 : 0;
          if (drawn[i] === v) continue;
          drawn[i] = v;
          ctx.drawImage(tiles[v], ox + c * cellPx, oy + r * cellPx);
        }
      }
    };

    const setChars = (elapsed: number) => {
      LINES.join("").split("").forEach((ch, i) => {
        const el = charRefs.current[i];
        if (!el) return;
        const local = elapsed - CHAR_DELAY - i * CHAR_STAGGER;
        // 確定するまでは約0.17sごとに 0 / 1 を引き直す(同じ刻みの間は同じ字)
        const text =
          local >= SCRAMBLE
            ? ch
            : PERM[(i * 37 + Math.max(0, Math.floor(local / SCRAMBLE_STEP)) * 11) & 255] & 1
              ? "1"
              : "0";
        if (el.textContent !== text) el.textContent = text;
      });
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const removeTick = addTick((time) => {
      const p = paramsRef.current;
      if (reduce) {
        const sig = `${p.cell}|${p.scale}|${canvas.width}x${canvas.height}`;
        if (sig === stillSig) return;
        stillSig = sig;
        cellPx = 0;
        setGrid(p.cell);
        paint(time);
        setChars(Infinity);
        return;
      }
      if (start < 0) {
        start = time;
        last = time;
      }
      // タブ復帰で時間が飛んでも地形が跳ばないように上限を置く
      t += (Math.min(50, time - last) / 1000) * p.speed;
      last = time;
      const elapsed = (time - start) / 1000;
      setGrid(START_CELL + (p.cell - START_CELL) * expoOut(elapsed / p.zoom));

      const wave = pendingWave.current;
      pendingWave.current = null;
      const prev = waves[waves.length - 1];
      if (wave && (!prev || time - prev.t0 >= WAVE_GAP)) waves.push({ ...wave, t0: time });
      waves = waves.filter((w) => time - w.t0 < WAVE_LIFE);

      paint(time);
      setChars(elapsed);
    });

    return () => {
      ro.disconnect();
      removeTick();
    };
  }, [reduce, run]);

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    // 録画用に拡大表示されていても、canvas の座標へ戻す
    const k = canvas.clientWidth / rect.width;
    pendingWave.current = { x: (e.clientX - rect.left) * k, y: (e.clientY - rect.top) * k };
  };

  return (
    <DemoStage
      className={styles.stage}
      hint="PC: 面をクリックで反転の輪 / スマホ: 面をタップ"
    >
      <div className={styles.field} onPointerDown={onDown}>
        <canvas className={styles.canvas} ref={canvasRef} data-noise-grid="" aria-hidden />

        <div className={styles.overlay} key={`overlay-${run}`}>
          <span className={`${styles.slab} ${styles.name}`} style={{ "--i": 0 } as CSSProperties}>
            <i className={styles.mark} />
            Noise grid
          </span>
          <span className={`${styles.kicker} ${styles.slab}`} style={{ "--i": 1 } as CSSProperties}>
            Folio 0110
          </span>
          <span
            className={`${styles.kicker2} ${styles.slab} ${styles.light}`}
            style={{ "--i": 2 } as CSSProperties}
          >
            Perlin noise
          </span>
          <p className={`${styles.lede} ${styles.slab}`} style={{ "--i": 3 } as CSSProperties}>
            One threshold, two states. The coastline never settles.
          </p>
          <span
            className={`${styles.note} ${styles.slab} ${styles.light}`}
            style={{ "--i": 4 } as CSSProperties}
          >
            Press the field to flip a ring of cells
          </span>
          <span className={`${styles.foot} ${styles.slab}`} style={{ "--i": 5 } as CSSProperties}>
            Plate 28 — neighbours stay together
          </span>

          <p className={styles.title} role="img" aria-label="motion Glossary">
            {LINES.map((line, l) => (
              <span className={styles.line} key={line} aria-hidden>
                {line.split("").map((ch, c) => {
                  const i = (l === 0 ? 0 : LINES[0].length) + c;
                  return (
                    <span
                      className={styles.char}
                      key={`char-${i}`}
                      style={{ "--c": i } as CSSProperties}
                    >
                      {/* 本来の字で幅を確保し、入れ替わる字はその上に重ねる(行の幅が揺れない) */}
                      <span className={styles.ghost}>{ch}</span>
                      <span
                        className={styles.live}
                        ref={(el) => {
                          charRefs.current[i] = el;
                        }}
                      />
                    </span>
                  );
                })}
              </span>
            ))}
          </p>
        </div>

        <button type="button" className={styles.replay} onClick={() => setRun((n) => n + 1)}>
          Replay zoom
        </button>
      </div>
    </DemoStage>
  );
}
