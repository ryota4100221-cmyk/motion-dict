"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import DemoStage from "@/components/motion/DemoStage";
import type { ParamValues } from "@/lib/types";
import styles from "./ReceiptPrint.module.css";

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

// 商店街のレシート3枚。右に金額を寄せる
const RECEIPTS = [
  {
    title: "パン屋",
    rows: [
      ["食パン", "¥320"],
      ["あんぱん", "¥180"],
    ],
    total: ["合計", "¥500"],
  },
  {
    title: "花屋",
    rows: [
      ["チューリップ", "¥480"],
      ["花びん", "¥900"],
    ],
    total: ["合計", "¥1,380"],
  },
  {
    title: "喫茶店",
    rows: [
      ["コーヒー", "¥450"],
      ["プリン", "¥380"],
    ],
    total: ["合計", "¥830"],
  },
];

const HOLD_MS = 2600; // 刷り終わってから自動で刷り直すまで

export default function ReceiptPrint({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const [run, setRun] = useState(0);

  // 無操作でも刷り終わり→2.6s置いて刷り直す(録画で静止画にしないため)。ボタンで刷り直すと数え直す
  useEffect(() => {
    if (reduce) return;
    const total = params.duration * 1000 + params.stagger * (RECEIPTS.length - 1) + HOLD_MS;
    const t = setTimeout(() => setRun((r) => r + 1), total);
    return () => clearTimeout(t);
  }, [run, reduce, params.duration, params.stagger]);

  const vars = {
    "--rp-duration": `${params.duration}s`,
    "--rp-lines": params.lines,
    "--rp-teeth": `${params.teeth}px`,
  } as CSSProperties;

  return (
    <DemoStage hint="PC/スマホ: 表示で刷り出す／ボタンで刷り直す">
      <div className={styles.desk} style={vars} data-reduce={reduce ? "" : undefined}>
        <div className={styles.slot} aria-hidden />
        <div className={styles.row}>
          {RECEIPTS.map((r, i) => (
            <article
              // 接頭辞付きの key で、刷り直すたびにノードごと作り直してアニメーションを頭から流す
              key={`rc-${run}-${i}`}
              className={styles.paper}
              data-receipt=""
              style={{ "--rp-delay": `${i * params.stagger}ms` } as CSSProperties}
            >
              <header className={styles.head}>
                <span className={styles.title}>{r.title}</span>
              </header>
              <span className={styles.rule} aria-hidden />
              <ul className={styles.items}>
                {r.rows.map(([k, v]) => (
                  <li key={k} className={styles.item}>
                    <span>{k}</span>
                    <span>{v}</span>
                  </li>
                ))}
              </ul>
              <span className={styles.double} aria-hidden />
              <p className={styles.total}>
                <span>{r.total[0]}</span>
                <span>{r.total[1]}</span>
              </p>
              <span className={styles.bars} aria-hidden />
              <p className={styles.bye}>またどうぞ</p>
            </article>
          ))}
        </div>

        <button type="button" className={styles.again} onClick={() => setRun((r) => r + 1)}>
          もう一度印刷
        </button>
      </div>
    </DemoStage>
  );
}
