"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./TargetHighlight.module.css";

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

// よくある質問(右のリスト)。目次から飛べるのは INDEX の5つ
const ENTRIES = [
  { id: "member", term: "会員登録", def: "登録は無料です。メールアドレスだけで始められます。" },
  { id: "shipping", term: "送料", def: "全国一律600円。5,000円以上のご注文は無料です。" },
  { id: "arrival", term: "お届け日", def: "ご注文から2〜4日でお届けします。日時の指定もできます。" },
  { id: "payment", term: "お支払い", def: "カード、コンビニ払い、代金引換が使えます。" },
  { id: "return", term: "返品と交換", def: "届いてから7日以内なら、未使用の品をお受けします。" },
  { id: "gift", term: "ギフト包装", def: "1点300円で箱とリボンをおかけします。" },
  { id: "receipt", term: "領収書", def: "購入履歴から、いつでも発行できます。" },
  { id: "contact", term: "お問い合わせ", def: "平日10時から17時まで、メールで承ります。" },
];
const INDEX = ["shipping", "payment", "return", "receipt", "contact"];

// 出典(paligan.com の glossary-target)の引く区間の緩急
const EASE_OUT = "cubic-bezier(.16, 1, .3, 1)";

export default function TargetHighlight({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const { duration, hold, strength } = params;
  const listRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<string | null>(null);

  const jump = useCallback(
    (id: string) => {
      const list = listRef.current; // 毎回引き直す
      if (!list) return;
      const el = list.querySelector<HTMLElement>(`[data-entry="${id}"]`);
      if (!el) return;
      // 前の項目の光は消す
      list.querySelectorAll<HTMLElement>("[data-entry]").forEach((n) =>
        n.getAnimations().forEach((a) => a.cancel())
      );
      // 一瞬で飛ぶ(scroll-behavior: auto)。上端に余白 8px を残す
      list.scrollTop = el.offsetTop - 8;
      setCurrent(id);

      const accent = getComputedStyle(el).getPropertyValue("--ai").trim() || "#a5e02e";
      const lit = `color-mix(in srgb, ${accent} ${strength}%, transparent)`;
      const off = `color-mix(in srgb, ${accent} 0%, transparent)`;
      const ms = duration * 1000;
      if (reduce) {
        // 色の変化はアニメーションさせず、点けて一度に消す
        el.animate(
          [
            { offset: 0, backgroundColor: lit, easing: "steps(1, end)" },
            { offset: 1, backgroundColor: lit },
          ],
          { duration: ms }
        );
        return;
      }
      // 0〜hold% は留め、hold% → 100% だけに ease-out を掛ける(区間ごとの緩急)
      const h = hold / 100;
      el.animate(
        [
          { offset: 0, backgroundColor: lit, easing: "linear" },
          { offset: h, backgroundColor: lit, easing: EASE_OUT },
          { offset: 1, backgroundColor: off },
        ],
        { duration: ms }
      );
    },
    [duration, hold, strength, reduce]
  );

  // 開いた直後に1回だけ見本を光らせる(操作前の画が止まらないように)
  useEffect(() => {
    if (reduce) return;
    const t = window.setTimeout(() => jump("return"), 500);
    return () => window.clearTimeout(t);
  }, [jump, reduce]);

  return (
    <DemoStage
      hint="PC: 左の目次をクリック / スマホ: タップ。飛んだ先の項目がぱっと光って引く"
      className={styles.targetStage}
    >
      <nav className={styles.index}>
        {INDEX.map((id) => {
          const e = ENTRIES.find((x) => x.id === id)!;
          return (
            <button
              type="button"
              key={id}
              className={current === id ? `${styles.link} ${styles.linkOn}` : styles.link}
              onClick={() => jump(id)}
            >
              <i className={styles.dot} aria-hidden />
              {e.term}
            </button>
          );
        })}
      </nav>

      <div className={styles.list} ref={listRef}>
        {ENTRIES.map((e) => (
          <article key={e.id} className={styles.entry} data-entry={e.id}>
            <h4 className={styles.term}>{e.term}</h4>
            <p className={styles.def}>{e.def}</p>
          </article>
        ))}
      </div>
    </DemoStage>
  );
}
