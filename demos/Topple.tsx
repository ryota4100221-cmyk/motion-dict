"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./Topple.module.css";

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

// 右端の Colophon が主役(倒れる本)
const BOOKS = ["Index", "Glossary", "Folio", "Plate", "Colophon"];

// 1周の残り：寝たまま → 起き上がり → 立ったまま
const LIE = 1.4;
const RISE = 0.5;
const REST = 1.0;
// 出典(piyoncreative.com の PawnMascot_topple)の緩急。区間ごとに掛ける
const EASE = "cubic-bezier(0.6, 0, 0.3, 1)";

export default function Topple({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const { teeter, angle, duration, pause } = params;
  const bookRef = useRef<HTMLSpanElement>(null);
  const [run, setRun] = useState(0); // ボタンで1周目からやり直す
  const [down, setDown] = useState(false); // reduced-motion 時の2状態

  // 1周分を流し、終わったら次の周を予約する。ボタン(run)とパラメータ変更で最初から
  useEffect(() => {
    if (reduce) return;
    const timers: number[] = [];
    const cycle = () => {
      const book = bookRef.current; // 毎回引き直す
      if (!book) return;
      book.getAnimations().forEach((a) => a.cancel());
      const w = book.offsetWidth;
      // 全フレームを translateX() rotate() translateX() の同じ並びで書く。
      // 後ろへのぐらつきだけ左下の角が軸(右下軸のまま回すと左下が棚にめり込む)
      const fall = book.animate(
        [
          { offset: 0, transform: "translateX(0px) rotate(0deg) translateX(0px)", easing: EASE },
          {
            offset: 0.2,
            transform: `translateX(${-w}px) rotate(${-teeter}deg) translateX(${w}px)`,
            easing: EASE,
          },
          {
            offset: 0.35,
            transform: `translateX(0px) rotate(${(teeter * 5) / 6}deg) translateX(0px)`,
            easing: EASE,
          },
          { offset: 1, transform: `translateX(0px) rotate(${angle}deg) translateX(0px)` },
        ],
        { duration: duration * 1000, delay: pause * 1000, fill: "forwards" }
      );
      fall.onfinish = () => {
        timers.push(
          window.setTimeout(() => {
            const b = bookRef.current;
            if (!b) return;
            b.getAnimations().forEach((a) => a.cancel());
            const rise = b.animate(
              [
                { transform: `translateX(0px) rotate(${angle}deg) translateX(0px)` },
                { transform: "translateX(0px) rotate(0deg) translateX(0px)" },
              ],
              { duration: RISE * 1000, easing: "ease-out" }
            );
            rise.onfinish = () => {
              timers.push(window.setTimeout(cycle, REST * 1000));
            };
          }, LIE * 1000)
        );
      };
    };
    cycle();
    const book = bookRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      book?.getAnimations().forEach((a) => {
        a.onfinish = null;
        a.cancel();
      });
    };
  }, [reduce, teeter, angle, duration, pause, run]);

  const onKnock = () => {
    if (reduce) {
      setDown((v) => !v);
      return;
    }
    setRun((n) => n + 1);
  };

  return (
    <DemoStage
      hint="自動で倒れて起き上がる / PC: Knock over をクリックで最初から / スマホ: タップ"
      className={styles.toppleStage}
    >
      <div className={styles.caption}>
        <p className={styles.folio}>Plate 12 · Topple</p>
        <p className={styles.sub}>ぐらっ、バタン。底の角を軸に倒れる</p>
      </div>

      <div className={styles.shelf}>
        <div className={styles.books}>
          {BOOKS.map((t, i) => {
            const last = i === BOOKS.length - 1;
            return (
              <span
                key={t}
                ref={last ? bookRef : undefined}
                className={last ? `${styles.book} ${styles.hero}` : styles.book}
                style={
                  last && reduce && down
                    ? { transform: `rotate(${angle}deg)` }
                    : undefined
                }
              >
                {last && <i className={styles.mark} aria-hidden />}
                <span className={styles.spine}>{t}</span>
              </span>
            );
          })}
        </div>
        <div className={styles.board} aria-hidden />
      </div>

      <button type="button" className={styles.knock} onClick={onKnock}>
        {reduce ? (down ? "Stand it up" : "Knock over") : "Knock over"}
      </button>
    </DemoStage>
  );
}
