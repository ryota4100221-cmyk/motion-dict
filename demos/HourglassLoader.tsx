"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./HourglassLoader.module.css";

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

// 上のふくらみの砂(満ちた形)。下の山はこれを中心(12,12)で 180° 回した形にして、返したあとの絵を周期の頭と一致させる
const TOP_SAND = "8.3,4 15.7,4 15.7,6.1 12.6,9.4 11.4,9.4 8.3,6.1";
const PILE = "15.7,20 8.3,20 8.3,17.9 11.4,14.6 12.6,14.6 15.7,17.9";
const STREAM_OFF = 0.04; // 返し始める何割手前で落ちる糸を消すか

export default function HourglassLoader({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const glassRef = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);

  const ms = params.duration * 1000;
  const hold = params.hold / 100;

  // 止める割合でキーフレームの位置が変わるので WAAPI で書く。easing は各キーフレームに書く(オプションだと反復全体に掛かる)
  useEffect(() => {
    const glass = glassRef.current;
    if (!glass || reduce) return;
    // 再生のたびにノードを引き直す(key が変わると中身は作り直される)
    const top = glass.querySelector<SVGPolygonElement>("[data-hg-top]");
    const pile = glass.querySelector<SVGPolygonElement>("[data-hg-pile]");
    const stream = glass.querySelector<SVGLineElement>("[data-hg-stream]");
    if (!top || !pile || !stream) return;
    const opts: KeyframeAnimationOptions = { duration: ms, iterations: Infinity };
    const anims = [
      // 外枠：hold までは止め、残りで 0 → 180deg を ease-in-out。上下対称なので周期の頭へ戻っても継ぎ目は出ない
      glass.animate(
        [
          { offset: 0, transform: "rotate(0deg)" },
          { offset: hold, transform: "rotate(0deg)", easing: "ease-in-out" },
          { offset: 1, transform: "rotate(180deg)" },
        ],
        opts
      ),
      // 上の砂：首に向かって減る(返している間は空のまま)
      top.animate(
        [
          { offset: 0, transform: "scaleY(1)", easing: "linear" },
          { offset: hold, transform: "scaleY(0)" },
          { offset: 1, transform: "scaleY(0)" },
        ],
        opts
      ),
      // 下の山：底から積もる
      pile.animate(
        [
          { offset: 0, transform: "scaleY(0)", easing: "linear" },
          { offset: hold, transform: "scaleY(1)" },
          { offset: 1, transform: "scaleY(1)" },
        ],
        opts
      ),
      // 落ちる糸：返し始める直前に消す
      stream.animate(
        [
          { offset: 0, opacity: 1 },
          { offset: hold - STREAM_OFF, opacity: 1, easing: "linear" },
          { offset: hold, opacity: 0 },
          { offset: 1, opacity: 0 },
        ],
        opts
      ),
    ];
    return () => anims.forEach((a) => a.cancel());
  }, [run, ms, hold, reduce]);

  return (
    <DemoStage hint="PC/スマホ: 表示で砂が落ちて返る／ボタンで最初から">
      <div className={styles.desk} data-reduce={reduce ? "" : undefined}>
        {/* 接頭辞付きの key で、やり直すたびに砂時計を作り直して砂が上に満ちた状態から流す */}
        <div key={`hg-${run}`} ref={glassRef} className={styles.glass}>
          <svg className={styles.svg} viewBox="0 0 24 24" role="img" aria-label="loading">
            <line x1={12} y1={11.4} x2={12} y2={20} className={styles.stream} data-hg-stream="" />
            <polygon points={TOP_SAND} className={styles.sand} data-hg-top="" />
            <polygon points={PILE} className={styles.sand} data-hg-pile="" />
            {/* 上下のふた */}
            <path d="M5 2h14M5 22h14" className={styles.frame} />
            {/* 首でくびれた2つのふくらみ */}
            <path
              d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"
              className={styles.frame}
            />
            <path
              d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"
              className={styles.frame}
            />
          </svg>
        </div>

        <p className={styles.caption}>
          Loading the index
          <span className={styles.dots} aria-hidden>
            <span>.</span>
            <span className={styles.dot2}>.</span>
            <span className={styles.dot3}>.</span>
          </span>
        </p>

        <button type="button" className={styles.again} onClick={() => setRun((r) => r + 1)}>
          Load again
        </button>
      </div>
    </DemoStage>
  );
}
