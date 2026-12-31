"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import DemoStage from "@/components/motion/DemoStage";
import { addTick } from "@/lib/raf";
import type { ParamValues } from "@/lib/types";
import styles from "./KnockoutTextReveal.module.css";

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

const WORD = "山の朝".split("");
const COVER = "#efefef"; // 舞台と同じ明るい幕
const PAPER = "#f4f4f4";

// 秒。くり抜きは線が描き終わる 0.95s 前から始める
const FADE_IN = 0.6;
const DRAW_START = 0.4;
const OVERLAP = 0.95;
const FILL = 0.5; // 開いたあと、文字が白くなるまで
const LETTER_STAGGER = 0.16; // 描画時間に対する割合
const DASH = 10.5; // 1文字の輪郭の長さの目安(文字サイズの倍数)
const PHOTO_PERIOD = 18;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

// 格子の乱数を補間した、なめらかな2Dノイズ。種は固定
const GRID = (() => {
  let s = 555;
  return Float32Array.from({ length: 65536 }, () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  });
})();

function noise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = smooth(x - xi);
  const v = smooth(y - yi);
  const x0 = xi & 255;
  const x1 = (xi + 1) & 255;
  const y0 = (yi & 255) << 8;
  const y1 = ((yi + 1) & 255) << 8;
  const top = GRID[y0 + x0] * (1 - u) + GRID[y0 + x1] * u;
  const bottom = GRID[y1 + x0] * (1 - u) + GRID[y1 + x1] * u;
  return top * (1 - v) + bottom * v;
}

// 斜めに流れる細い線の束。隣どうしが同じ流れに乗るので、薄い布が折れたように見える
const SHEETS = 4;
const LINES = 14;
const STEP = 11;
const ANGLE = (-59 * Math.PI) / 180;

function drawVeil(c: CanvasRenderingContext2D, w: number, h: number, t: number) {
  c.clearRect(0, 0, w, h);
  const diag = Math.hypot(w, h);
  const fx = Math.cos(ANGLE);
  const fy = Math.sin(ANGLE);
  const steps = Math.ceil((diag * 1.22) / STEP);
  const half = diag * 0.5;
  const g = c.createLinearGradient(
    w / 2 - fx * half,
    h / 2 - fy * half,
    w / 2 + fx * half,
    h / 2 + fy * half
  );
  g.addColorStop(0, "rgba(20, 20, 20, 0.5)");
  g.addColorStop(0.4, "rgba(20, 20, 20, 0.35)");
  g.addColorStop(1, "rgba(20, 20, 20, 0.12)");
  c.strokeStyle = g;
  c.lineWidth = 1;

  for (let k = 0; k < SHEETS; k += 1) {
    const center =
      (k / (SHEETS - 1) - 0.5) * diag * 1.02 + (noise(k * 13.7, 4.2) - 0.5) * diag * 0.12;
    const width = 0.1125 * diag * (0.6 + noise(k * 7.1, 1.3) * 1.5);
    const speed = 0.55 + noise(k * 5.9, 9.4) * 0.9;
    c.globalAlpha = 0.2 * (0.55 + noise(k * 3.3, 6.6) * 0.55);
    for (let i = 0; i < LINES; i += 1) {
      const u = i / (LINES - 1);
      const off = center + (u - 0.5) * 2 * width;
      const phase = u * 0.6 + k * 4.7;
      let x = w / 2 - fx * diag * 0.62 - fy * off;
      let y = h / 2 - fy * diag * 0.62 + fx * off;
      c.beginPath();
      c.moveTo(x, y);
      for (let s = 0; s < steps; s += 1) {
        const amp = 1.72 * (1 + (2 * s) / steps);
        const nx = x * 0.00213;
        const ny = y * 0.00213 + t * 0.37 * speed;
        const wu = (noise(nx * 0.6, ny * 0.6 + 3.1) - 0.5) * 1.44;
        const wv = (noise(nx * 0.6 + 7.3, ny * 0.6) - 0.5) * 1.44;
        const a1 = noise(nx + wu, ny + wv + phase) - 0.5;
        const a2 = noise(nx * 3.4 + wu, ny * 3.4 + phase * 1.6) - 0.5;
        const angle = ANGLE + (a1 + a2 * 0.38) * amp;
        x += Math.cos(angle) * STEP;
        y += Math.sin(angle) * STEP;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  }
  c.globalAlpha = 1;
}

type Layout = {
  size: number;
  xs: number[];
  y: number;
};

// 文字は枠の幅いっぱい近くまで散らす。1文字ずつ窓として読めるように間を空ける
function layout(c: CanvasRenderingContext2D, w: number, h: number, font: string): Layout {
  const narrow = w < 760;
  const room = w * (narrow ? 0.86 : 0.82);
  c.font = `600 100px ${font}`;
  const m = c.measureText(WORD.join(""));
  const unit = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const wantH = h * 0.5;
  const natural = WORD.reduce((sum, ch) => sum + c.measureText(ch).width, 0) / 100;
  const size = Math.min((wantH / unit) * 100, (room * 0.96) / natural);
  const k = size / 100;
  const y = h * 0.57 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) * k;
  const gap = (room - natural * size) / (WORD.length - 1);
  let x = (w - room) / 2;
  const xs = WORD.map((ch) => {
    const at = x;
    x += c.measureText(ch).width * k + gap;
    return at;
  });

  return { size, xs, y };
}

export default function KnockoutTextReveal({ params }: { params: ParamValues }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const photoRef = useRef<HTMLImageElement>(null);
  const paramsRef = useRef(params);
  const restartRef = useRef(true);
  const reduce = useReducedMotion();

  useEffect(() => {
    paramsRef.current = params;
    restartRef.current = true;
  }, [params]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const veil = document.createElement("canvas");
    const veilCtx = veil.getContext("2d");
    const line = document.createElement("canvas");
    const lineCtx = line.getContext("2d");
    if (!canvas || !ctx || !veilCtx || !lineCtx) return;

    const font = getComputedStyle(canvas).fontFamily;
    let w = 1;
    let h = 1;
    let lay: Layout | null = null;
    let last = -1;
    let elapsed = 0; // 登場の時計
    let clock = 0; // 線と写真の時計。やり直しても戻さない
    let waited = 0;
    let frame = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, canvas.clientWidth);
      h = Math.max(1, canvas.clientHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      line.width = canvas.width;
      line.height = canvas.height;
      lineCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // 線は淡いので等倍で足りる
      veil.width = w;
      veil.height = h;
      lay = layout(ctx, w, h, font);
      frame = 0;
    };

    const letters = (draw: (ch: string, x: number, y: number, i: number) => void, l: Layout, c = ctx) => {
      c.font = `600 ${l.size}px ${font}`;
      WORD.forEach((ch, i) => draw(ch, l.xs[i], l.y, i));
    };

    const paint = (e: number, still: boolean) => {
      if (!lay) return;
      const l = lay;
      const { draw, clear, hold, open } = paramsRef.current;
      const clearStart = Math.max(DRAW_START, DRAW_START + draw - OVERLAP);
      const openStart = clearStart + clear + hold;
      const fadeIn = smooth(clamp01(e / FADE_IN));
      const drawP = clamp01((e - DRAW_START) / draw);
      const clearP = smooth(clamp01((e - clearStart) / clear));
      const openP = smooth(clamp01((e - openStart) / open));
      const fillP = smooth(clamp01((e - openStart) / FILL));

      ctx.clearRect(0, 0, w, h);

      // 1. 明るい幕と、その上を流れる線
      ctx.globalAlpha = fadeIn * (1 - openP);
      ctx.fillStyle = COVER;
      ctx.fillRect(0, 0, w, h);
      if (!still) {
        ctx.globalAlpha = fadeIn * (1 - openP);
        ctx.drawImage(veil, 0, 0, w, h);
      }

      // 2. 輪郭線。破線の1本目を伸ばして、自分で描かれていくように見せる
      if (drawP > 0) {
        const ink = Math.round(20 + 224 * fillP); // 幕の上では黒、開いた写真の上では白
        lineCtx.clearRect(0, 0, w, h);
        lineCtx.strokeStyle = `rgb(${ink}, ${ink}, ${ink})`;
        lineCtx.lineWidth = 5; // 内側の半分は下で消す
        lineCtx.lineJoin = "round";
        const span = 1 - LETTER_STAGGER * (WORD.length - 1);
        letters((ch, x, y, i) => {
          const p = clamp01((drawP - i * LETTER_STAGGER) / span);
          if (p <= 0) return;
          lineCtx.setLineDash(p >= 1 ? [] : [smooth(p) * l.size * DASH, 1e7]);
          lineCtx.strokeText(ch, x, y);
        }, l, lineCtx);
        // 画どうしが重なる所の内側の線を消し、外側の輪郭だけを残す
        lineCtx.globalCompositeOperation = "destination-out";
        letters((ch, x, y) => lineCtx.fillText(ch, x, y), l, lineCtx);
        lineCtx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = fadeIn;
        ctx.drawImage(line, 0, 0, w, h);
      }

      // 3. 文字の形に、幕も線もまとめてくり抜く。穴の下が写真
      if (clearP > 0) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.globalAlpha = clearP * 0.98;
        ctx.fillStyle = "#000";
        letters((ch, x, y) => ctx.fillText(ch, x, y), l);
        ctx.globalCompositeOperation = "source-over";
      }

      // 4. 開いたあとは、同じ場所の文字を白で満たす。足元に薄い影を敷いて読めるようにする
      if (fillP > 0) {
        ctx.globalAlpha = fillP * 0.88;
        ctx.fillStyle = PAPER;
        ctx.shadowColor = "rgba(10, 10, 10, 0.3)";
        ctx.shadowBlur = l.size * 0.14 * (canvas.width / w);
        letters((ch, x, y) => ctx.fillText(ch, x, y), l);
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
      }

      ctx.globalAlpha = 1;
    };

    resize();
    // 書体が届いたら、その字幅で並べ直す
    let alive = true;
    document.fonts.load(`600 100px ${font}`, WORD.join("")).then(() => {
      if (alive) resize();
    });
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const removeTick = addTick((time) => {
      // 動きを減らす設定では、開ききった1枚だけを置く
      if (reduce) {
        if (frame === 0) paint(1e6, true);
        frame = 1;
        return;
      }
      const dt = last < 0 ? 0 : Math.min(0.05, (time - last) / 1000); // コマ落ちで演出が飛ばないよう上限を置く
      last = time;
      if (restartRef.current) {
        restartRef.current = false;
        elapsed = 0;
      }
      clock += dt;
      // 写真が読めるまで、くり抜く直前で待つ(穴の下が空になるのを防ぐ。待つのは最長3s)
      const photo = photoRef.current;
      const gate = Math.max(DRAW_START, DRAW_START + paramsRef.current.draw - OVERLAP);
      if (photo && !photo.complete && elapsed >= gate - 0.05 && waited < 3) waited += dt;
      else elapsed += dt;
      // 線は1フレームおきに描き直す
      if (frame % 2 === 0) drawVeil(veilCtx, w, h, clock);
      frame += 1;
      paint(elapsed, false);
      if (photo) {
        const x = Math.sin((clock / PHOTO_PERIOD) * Math.PI * 2) * 3;
        photo.style.transform = `translate3d(${x}%, 0, 0) scale(1.08)`;
      }
    });

    return () => {
      alive = false;
      ro.disconnect();
      removeTick();
    };
  }, [reduce]);

  return (
    <DemoStage
      className={styles.stage}
      hint="PC: 右上をクリック / スマホ: 右上をタップ"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.photo}
        ref={photoRef}
        src="/motion-dict/demo/photo-15.jpg"
        alt=""
        draggable={false}
        data-md-bleed=""
        data-knockout-photo=""
      />
      <canvas
        className={styles.canvas}
        ref={canvasRef}
        role="img"
        aria-label="山の朝"
        data-knockout-text=""
      />
      <button
        type="button"
        className={styles.replay}
        data-knockout-replay=""
        onClick={() => {
          restartRef.current = true;
        }}
      >
        もう一度見る
      </button>
    </DemoStage>
  );
}
