"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import DemoStage from "@/components/motion/DemoStage";
import { addTick } from "@/lib/raf";
import type { ParamValues } from "@/lib/types";
import styles from "./TabBarIcons.module.css";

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

// 無操作が続いたら、右隣のタブへ選択を送り続ける(ms)
const IDLE_AFTER = 1800;
const AUTO_STEP = 1400;

const TABS = [
  { id: "index", label: "Index", folio: "Entry 001–248", title: "All headwords" },
  { id: "ink", label: "Ink", folio: "Drafts · 3", title: "Notes in progress" },
  { id: "saved", label: "Saved", folio: "Plates · 12", title: "Pressed for later" },
  { id: "try", label: "Try", folio: "Playground", title: "Tweak a motion" },
] as const;

type TabId = (typeof TABS)[number]["id"];

// 線画アイコン。動かす部品ごとに要素を分け、class で動きを割り当てる
function Icon({ id }: { id: TabId }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: styles.icon,
    "aria-hidden": true,
  };
  if (id === "index") {
    return (
      <svg {...common}>
        <path className={styles.gustA} d="M4 6.5h16M4 17.5h11" />
        <path className={styles.gustB} d="M4 12h13" />
      </svg>
    );
  }
  if (id === "ink") {
    return (
      <svg {...common}>
        <g className={styles.squeeze}>
          <path d="M12 2.8 17 8.6 12 16.4 7 8.6Z" />
          <path d="M12 10.6v3.2" />
          <circle cx="12" cy="9" r="1.1" />
        </g>
        <path
          className={styles.drip}
          d="M12 18.2c1.3 1.6 1.9 2.5 1.9 3.2a1.9 1.9 0 0 1-3.8 0c0-.7.6-1.6 1.9-3.2Z"
          fill="currentColor"
          stroke="none"
        />
      </svg>
    );
  }
  if (id === "saved") {
    return (
      <svg {...common}>
        <g className={styles.petals}>
          <circle cx="12" cy="6.6" r="3.4" />
          <circle cx="17.4" cy="12" r="3.4" />
          <circle cx="12" cy="17.4" r="3.4" />
          <circle cx="6.6" cy="12" r="3.4" />
        </g>
        <circle className={styles.heart} cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <g className={styles.tap}>
        <path d="M6.2 9.4a6.2 6.2 0 0 1 11.6 0" />
        <path d="M8.6 10.4a3.6 3.6 0 0 1 6.8 0" />
        <path d="M10.4 21v-8.2a1.6 1.6 0 0 1 3.2 0v4.4l3 .9a1.8 1.8 0 0 1 1.3 2l-.2 .9" />
      </g>
    </svg>
  );
}

export default function TabBarIcons({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const touchedRef = useRef(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (i: number) => {
    const n = (i + TABS.length) % TABS.length;
    activeRef.current = n;
    setActive(n);
  };

  // 無操作時の自走。時刻は rAF の time だけで扱う
  useEffect(() => {
    if (reduce) return;
    let lastInput = -Infinity;
    let lastAuto = -Infinity;
    return addTick((time) => {
      if (touchedRef.current) {
        touchedRef.current = false;
        lastInput = time;
      }
      if (time - lastInput < IDLE_AFTER) return;
      if (time - lastAuto < AUTO_STEP) return;
      lastAuto = time;
      select(activeRef.current + 1);
    });
  }, [reduce]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    touchedRef.current = true;
    const n = (activeRef.current + step + TABS.length) % TABS.length;
    select(n);
    tabRefs.current[n]?.focus();
  };

  const vars = {
    "--tbi-dur": `${params.duration}s`,
    "--tbi-amt": params.amount,
    "--tbi-lag": `${params.lag}s`,
  } as CSSProperties;

  const tab = TABS[active];

  return (
    <DemoStage hint="PC: タブをクリック(← → キーでも移動) / スマホ: タブをタップ(無操作時は自動で切り替え)">
      <div className={styles.wrap} style={vars} onPointerMove={() => (touchedRef.current = true)}>
        <div className={styles.screen} role="tabpanel" aria-label={tab.label}>
          <span className={styles.folio}>{tab.folio}</span>
          <span className={styles.title}>{tab.title}</span>
        </div>
        <div className={styles.bar} role="tablist" aria-label="Sections" onKeyDown={onKeyDown}>
          {TABS.map((t, i) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              className={styles.tab}
              aria-selected={i === active}
              tabIndex={i === active ? 0 : -1}
              onClick={() => {
                touchedRef.current = true;
                if (i !== activeRef.current) select(i);
              }}
            >
              <Icon id={t.id} />
              <span className={styles.label}>{t.label}</span>
              <span className={styles.dot} aria-hidden />
            </button>
          ))}
        </div>
      </div>
    </DemoStage>
  );
}
