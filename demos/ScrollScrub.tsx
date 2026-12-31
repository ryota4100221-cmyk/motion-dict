"use client";

import { useEffect, useRef } from "react";
import DemoStage from "@/components/motion/DemoStage";
import { addTick } from "@/lib/raf";
import type { ParamValues } from "@/lib/types";
import styles from "./ScrollScrub.module.css";

// 総フレーム数。実務の<video>ならdurationに当たる値
const TOTAL = 120;
// 絵の中の時計。先頭のフレームが朝6時、最後が夕方18時
const clock = (frame: number) => {
  const min = Math.round((6 + (frame / (TOTAL - 1)) * 12) * 6) * 10;
  return `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
};
const mix = (a: number[], b: number[], k: number) =>
  `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`;

// frame番号だけを入力に取り、同じ絵を必ず返す描画(日が昇って沈む一日の早送り)。
// <video>のcurrentTimeを書き換える代わりに、ここでは連番画像(frame sequence)を
// その場で描いている。スクラブ側の設計はどちらでも同じ
function drawFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frame: number
) {
  const t = frame / (TOTAL - 1);
  const noon = Math.sin(t * Math.PI); // 0=朝夕 / 1=正午
  const horizon = h * 0.74;

  // 空。朝夕は濃紺、昼は明るい青
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, mix([10, 14, 44], [24, 110, 214], noon));
  sky.addColorStop(1, mix([58, 66, 150], [150, 212, 250], noon));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 太陽。左の山ぎわから昇り、右の山ぎわへ沈む
  const r = Math.min(w, h) * 0.12;
  const sx = w * (0.1 + t * 0.8);
  const sy = horizon - r * 0.2 - noon * (horizon - r * 2);
  const glow = ctx.createRadialGradient(sx, sy, r * 0.6, sx, sy, r * 3);
  glow.addColorStop(0, "rgba(255,255,255,0.5)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();

  // 奥と手前の山
  const ridge = (pts: number[][], fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (const [x, y] of pts) ctx.lineTo(x * w, y * h);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  };
  ridge(
    [[0, 0.66], [0.18, 0.54], [0.34, 0.68], [0.55, 0.5], [0.74, 0.67], [0.88, 0.57], [1, 0.66]],
    mix([28, 34, 84], [44, 116, 170], noon)
  );
  ridge(
    [[0, 0.74], [0.24, 0.68], [0.48, 0.77], [0.72, 0.7], [1, 0.78]],
    "#0a0a0a"
  );

  // 再生位置のバー。今どこにいるかを目で追えるようにする
  const barX = 28;
  const barW = w - 56;
  const barY = h * 0.89;
  const headX = barX + t * barW;
  ctx.lineCap = "round";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(255,255,255,0.32)";
  ctx.beginPath();
  ctx.moveTo(barX, barY);
  ctx.lineTo(barX + barW, barY);
  ctx.stroke();
  ctx.strokeStyle = "#a5e02e";
  ctx.beginPath();
  ctx.moveTo(barX, barY);
  ctx.lineTo(headX, barY);
  ctx.stroke();
  ctx.fillStyle = "#a5e02e";
  ctx.beginPath();
  ctx.arc(headX, barY, 11, 0, Math.PI * 2);
  ctx.fill();
}

export default function ScrollScrub({ params }: { params: ParamValues }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameLabelRef = useRef<HTMLSpanElement>(null);
  const paramsRef = useRef(params);

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const canvas = canvasRef.current;
    const label = frameLabelRef.current;
    if (!scroller || !canvas || !label) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    // 補間中の再生位置(frame)。実務では video.currentTime に当たる
    let current = 0;
    // 最後に実際に描いたフレーム。thresholdの判定はこれとの差で行う
    let drawn = Number.NaN;

    const paint = (frame: number) => {
      drawFrame(ctx, width, height, Math.round(frame));
      label.textContent = clock(Math.round(frame));
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(current);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const removeTick = addTick(() => {
      const p = paramsRef.current;
      const max = scroller.scrollHeight - scroller.clientHeight;
      const progress = max > 0 ? scroller.scrollTop / max : 0;
      const target = progress * (TOTAL - 1);

      // reduced-motion時とsmoothing=1は補間なしの即時代入
      const k = reduce || p.smoothing >= 1 ? 1 : p.smoothing;
      current += (target - current) * k;

      // 差がthreshold未満なら描き換えない。<video>ならここでシークを間引く
      if (!Number.isNaN(drawn) && Math.abs(current - drawn) < p.threshold) return;
      drawn = current;
      paint(current);
    });

    return () => {
      ro.disconnect();
      removeTick();
    };
  }, []);

  return (
    <DemoStage
      hint="PC: ステージ内をホイールでスクロール / スマホ: 上下スワイプ"
      className={styles.scrollStage}
    >
      <canvas className={styles.canvas} ref={canvasRef} aria-hidden />
      <div className={styles.hud} aria-hidden>
        <span className={styles.frame} ref={frameLabelRef}>
          6:00
        </span>
      </div>
      {/* スクロールを受けるのはこの層。canvasとHUDはpointer-events:noneで透過させる */}
      <div className={styles.scroller} ref={scrollerRef}>
        <div
          className={styles.track}
          style={{ height: `${params.length * 100}%` }}
        />
      </div>
    </DemoStage>
  );
}
