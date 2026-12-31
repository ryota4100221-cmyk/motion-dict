"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./DockMagnify.module.css";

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

// よく見るアプリの絵。24×24 の線画
const ICONS = [
  { name: "ホーム", d: "M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z" },
  { name: "メール", d: "M3.5 6h17v12h-17zM4 7l8 6 8-6" },
  { name: "カレンダー", d: "M4 6h16v14H4zM4 10.5h16M8.5 3.5V7M15.5 3.5V7" },
  { name: "カメラ", d: "M3.5 8H8l1.5-2.5h5L16 8h4.5v11h-17zM12 10a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6z" },
  { name: "音楽", d: "M9 17.5V5.5l10-2v12M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z" },
  { name: "地図", d: "M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" },
  { name: "メッセージ", d: "M4 5h16v11.5h-8L7.5 20.500v-4H4z" },
  { name: "検索", d: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 20.5 20.5" },
];

export default function DockMagnify({ params }: { params: ParamValues }) {
  const bandRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const paramsRef = useRef(params);
  const reduce = useReducedMotion();

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    const band = bandRef.current;
    const dock = dockRef.current;
    if (!band || !dock) return;

    const items = Array.from(dock.children) as HTMLElement[];

    // clientX=null は「どこも指していない」= 全アイテム等倍
    function apply(clientX: number | null) {
      if (!dock) return;
      const { maxScale, range, lift } = paramsRef.current;
      const box = dock.getBoundingClientRect();
      // 舞台が拡大(zoom)されていても、座標は拡大前の px に揃えて比べる
      const k = box.width / dock.offsetWidth || 1;
      let nearest = -1;
      let nearestDist = Infinity;

      items.forEach((item, i) => {
        // 中心は必ずレイアウト上の位置(offsetLeft)から出す。
        // 拡大後の矩形で測ると中心が自分の拡大に引きずられて震える
        const center = item.offsetLeft + item.offsetWidth / 2;
        const d = clientX === null ? Infinity : Math.abs((clientX - box.left) / k - center);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = i;
        }

        if (reduce) {
          item.style.transform = "";
          return;
        }
        // 二次で落とす。線形だと山の稜線が角張ってドックに見えない
        const t = Math.max(0, 1 - (d / range) ** 2);
        const scale = 1 + (maxScale - 1) * t;
        item.style.transform = `translateY(${-lift * t}px) scale(${scale})`;
      });

      // reduced-motion時は拡大の代わりに、指している1つを背景色で示す
      items.forEach((item, i) => {
        item.dataset.near =
          reduce && clientX !== null && i === nearest ? "1" : "0";
      });
    }

    const onMouseMove = (e: MouseEvent) => apply(e.clientX);
    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      apply(e.touches[0].clientX);
    };
    const reset = () => apply(null);

    band.addEventListener("mousemove", onMouseMove);
    band.addEventListener("mouseleave", reset);
    band.addEventListener("touchmove", onTouchMove, { passive: false });
    band.addEventListener("touchend", reset);
    reset();

    return () => {
      band.removeEventListener("mousemove", onMouseMove);
      band.removeEventListener("mouseleave", reset);
      band.removeEventListener("touchmove", onTouchMove);
      band.removeEventListener("touchend", reset);
    };
  }, [reduce]);

  // duration はCSSのtransitionへ渡す(値の飛びをここで吸収する)
  const dockStyle = {
    "--dock-dur": `${reduce ? 0 : params.duration}s`,
  } as CSSProperties;

  return (
    <DemoStage hint="PC: ドックの上を左右になぞる / スマホ: ドックを指でなぞる">
      <div className={styles.band} ref={bandRef}>
        <div className={styles.dock} ref={dockRef} style={dockStyle}>
          {ICONS.map((icon) => (
            <span key={icon.name} className={styles.item} data-near="0">
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d={icon.d} />
              </svg>
            </span>
          ))}
        </div>
      </div>
    </DemoStage>
  );
}
