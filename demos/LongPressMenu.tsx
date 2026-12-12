"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import DemoStage from "@/components/motion/DemoStage";
import { addTick } from "@/lib/raf";
import type { ParamValues } from "@/lib/types";
import styles from "./LongPressMenu.module.css";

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

// 図版の並び。写真は部品(カード)なので舞台いっぱいには敷かない
const PLATES = [
  { id: "p01", label: "Plate 01", photo: "photo-01" },
  { id: "p02", label: "Plate 02", photo: "photo-02" },
  { id: "p04", label: "Plate 04", photo: "photo-04" },
  { id: "p06", label: "Plate 06", photo: "photo-06" },
  { id: "p08", label: "Plate 08", photo: "photo-08" },
  { id: "p10", label: "Plate 10", photo: "photo-10" },
] as const;

const ACTIONS = [
  { key: "save", label: "Save to Folio", done: "Saved to Folio" },
  { key: "share", label: "Copy link", done: "Link copied" },
  { key: "cite", label: "Open entry", done: "Opening entry" },
] as const;
type ActionKey = (typeof ACTIONS)[number]["key"];

const MOVE_CANCEL = 10; // 長押し中にこれ以上動いたら取り消す(px)
const EDGE = 30; // ボタンの中心を舞台の端からこれ以上離す(px)

// 無操作時の自走: 開く→ボタンを順に指す→Save で確定→閉じる
const IDLE_AFTER = 2500;
const AUTO_PLATE = 4;
const AUTO_OVER: [number, ActionKey][] = [
  [700, "save"],
  [1150, "share"],
  [1600, "cite"],
  [2150, "save"],
];
const AUTO_PICK = 2650;
const STATUS_MS = 1300;

type Menu = { plate: number; x: number; y: number };
type Pt = { x: number; y: number };

function ActionIcon({ k }: { k: ActionKey }) {
  if (k === "save")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 4h10v16l-5-3.6L7 20z" />
      </svg>
    );
  if (k === "share")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 15V4M8 8l4-4 4 4M6 12v7h12v-7" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 5h9l5 5v9H5zM14 5v5h5M8 14h8M8 17h5" />
    </svg>
  );
}

export default function LongPressMenu({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const [menu, setMenu] = useState<Menu | null>(null);
  const [over, setOver] = useState<ActionKey | null>(null);
  const [status, setStatus] = useState("");
  const [pts, setPts] = useState<Pt[]>([]);

  const stageRef = useRef<HTMLDivElement>(null);
  const plateRefs = useRef<(HTMLDivElement | null)[]>([]);
  const menuRef = useRef<Menu | null>(null);
  const overRef = useRef<ActionKey | null>(null);
  const gestureRef = useRef<number | null>(null); // メニューを開いた指の pointerId
  const holdRef = useRef<{ timer: number; x: number; y: number; pointerId: number } | null>(null);
  const touchedRef = useRef(false);
  const statusAtRef = useRef(-1); // 状態文を出したフレームの時刻(rAF が埋める)
  const pickedRef = useRef(false);
  const geoRef = useRef({ radius: params.radius, spread: params.spread });

  useEffect(() => {
    geoRef.current = { radius: params.radius, spread: params.spread };
  }, [params.radius, params.spread]);

  // 押した点から舞台の中心へ向く角度を真ん中に、spread 度おきに radius 離して並べる
  const layout = (x: number, y: number): Pt[] => {
    const stage = stageRef.current;
    if (!stage) return [];
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const base = Math.atan2(h / 2 - y, w / 2 - x);
    const step = (geoRef.current.spread * Math.PI) / 180;
    const n = ACTIONS.length;
    const clamp = (v: number, max: number) => Math.min(Math.max(v, EDGE), max - EDGE);
    return ACTIONS.map((_, i) => {
      const a = base + (i - (n - 1) / 2) * step;
      return {
        x: clamp(x + geoRef.current.radius * Math.cos(a), w),
        y: clamp(y + geoRef.current.radius * Math.sin(a), h),
      };
    });
  };

  const setOverKey = (k: ActionKey | null) => {
    if (overRef.current === k) return;
    overRef.current = k;
    setOver(k);
  };

  const open = (m: Menu) => {
    menuRef.current = m;
    setMenu(m);
    setPts(layout(m.x, m.y));
    setOverKey(null);
    setStatus("");
  };

  const close = () => {
    menuRef.current = null;
    gestureRef.current = null;
    setMenu(null);
    setOverKey(null);
  };

  const pick = (k: ActionKey) => {
    const m = menuRef.current;
    if (!m) return;
    const a = ACTIONS.find((v) => v.key === k);
    close();
    setStatus(`${a?.done ?? ""} — ${PLATES[m.plate].label}`);
    pickedRef.current = true;
  };

  // 動かした値は開いているメニューにもすぐ効かせる
  useEffect(() => {
    const m = menuRef.current;
    if (m) setPts(layout(m.x, m.y));
  }, [params.radius, params.spread]);

  const clearHold = () => {
    if (holdRef.current) window.clearTimeout(holdRef.current.timer);
    holdRef.current = null;
  };

  const local = (clientX: number, clientY: number): Pt => {
    const r = stageRef.current?.getBoundingClientRect();
    return { x: clientX - (r?.left ?? 0), y: clientY - (r?.top ?? 0) };
  };

  const onPlateDown = (e: ReactPointerEvent<HTMLDivElement>, plate: number) => {
    if (e.button !== 0) return;
    touchedRef.current = true;
    if (menuRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    clearHold();
    const { clientX, clientY, pointerId } = e;
    const timer = window.setTimeout(() => {
      holdRef.current = null;
      const p = local(clientX, clientY);
      gestureRef.current = pointerId;
      navigator.vibrate?.(10);
      open({ plate, x: p.x, y: p.y });
    }, params.hold);
    holdRef.current = { timer, x: clientX, y: clientY, pointerId };
  };

  const onPlateMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const h = holdRef.current;
    if (h && h.pointerId === e.pointerId && Math.hypot(e.clientX - h.x, e.clientY - h.y) > MOVE_CANCEL) clearHold();
  };

  const onPlateUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const h = holdRef.current;
    if (h && h.pointerId === e.pointerId) clearHold();
  };

  // 開いている間は、指(ポインタ)の下のボタンを「指している」にし、開いた指を離した場所のボタンを実行する
  useEffect(() => {
    if (!menu) return;
    const under = (x: number, y: number): ActionKey | null => {
      const el = document.elementFromPoint(x, y);
      const btn = el instanceof Element ? el.closest<HTMLElement>("[data-lpm-action]") : null;
      return (btn?.dataset.lpmAction as ActionKey | undefined) ?? null;
    };
    const onMove = (e: PointerEvent) => {
      touchedRef.current = true;
      setOverKey(under(e.clientX, e.clientY));
    };
    const onUp = (e: PointerEvent) => {
      if (gestureRef.current !== e.pointerId) return;
      gestureRef.current = null;
      const k = under(e.clientX, e.clientY);
      if (k) pick(k);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        touchedRef.current = true;
        close();
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
    };
    // pick / close は ref だけを読む
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu]);

  useEffect(() => () => clearHold(), []);

  // 無操作時の自走と、確定の文を消す時刻。時刻は rAF の time だけで扱う
  useEffect(() => {
    let lastInput = 0;
    let autoStart = -1;
    let step = 0;
    return addTick((time) => {
      if (pickedRef.current) {
        pickedRef.current = false;
        statusAtRef.current = time;
      }
      if (statusAtRef.current >= 0 && time - statusAtRef.current > STATUS_MS) {
        statusAtRef.current = -1;
        setStatus("");
      }
      if (touchedRef.current) {
        touchedRef.current = false;
        lastInput = time;
        autoStart = -1;
      }
      if (holdRef.current || gestureRef.current !== null) return;
      if (autoStart < 0) {
        if (menuRef.current || time - lastInput < IDLE_AFTER) return;
        const el = plateRefs.current[AUTO_PLATE];
        const stage = stageRef.current;
        if (!el || !stage) return;
        const r = el.getBoundingClientRect();
        const s = stage.getBoundingClientRect();
        autoStart = time;
        step = 0;
        open({ plate: AUTO_PLATE, x: r.left - s.left + r.width * 0.55, y: r.top - s.top + r.height * 0.5 });
        return;
      }
      const t = time - autoStart;
      while (step < AUTO_OVER.length && t > AUTO_OVER[step][0]) {
        setOverKey(AUTO_OVER[step][1]);
        step += 1;
      }
      if (step === AUTO_OVER.length && t > AUTO_PICK) {
        step += 1;
        pick("save");
        lastInput = time;
        autoStart = -1;
      }
    });
    // open / pick は ref だけを読む
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const vars = {
    "--lpm-stagger": `${params.stagger}ms`,
  } as CSSProperties;

  const overLabel = over ? ACTIONS.find((a) => a.key === over)?.label : null;

  return (
    <DemoStage
      stageRef={stageRef}
      hint="PC: 図版を長押し→ボタンへ動かして離す(クリックも可)、外かEscで閉じる / スマホ: 長押しのまま指を滑らせて離す(無操作時は自動再生)"
    >
      <div
        className={styles.wrap}
        style={vars}
        data-open={menu ? "" : undefined}
        data-reduce={reduce || undefined}
      >
        <p className={styles.folio}>Glossary · {PLATES.length} plates</p>
        <div className={styles.grid}>
          {PLATES.map((p, i) => (
            <div
              key={`plate-${p.id}`}
              ref={(el) => {
                plateRefs.current[i] = el;
              }}
              className={styles.plate}
              data-lifted={menu?.plate === i || undefined}
              onPointerDown={(e) => onPlateDown(e, i)}
              onPointerMove={onPlateMove}
              onPointerUp={onPlateUp}
              onPointerCancel={onPlateUp}
              onContextMenu={(e) => e.preventDefault()}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/motion-dict/demo/${p.photo}.jpg`} alt="" draggable={false} />
              <span className={styles.caption}>{p.label}</span>
            </div>
          ))}
        </div>
        <p className={styles.status} aria-live="polite">
          {status || (menu ? overLabel ?? "Slide to an action" : "Long-press a plate")}
        </p>
      </div>

      {menu && (
        <>
          <div
            className={styles.scrim}
            onPointerDown={() => {
              touchedRef.current = true;
              close();
            }}
          />
          <span className={styles.press} style={{ left: menu.x, top: menu.y }} aria-hidden="true" />
          {ACTIONS.map((a, i) => (
            <button
              key={`act-${a.key}`}
              type="button"
              className={styles.action}
              data-lpm-action={a.key}
              data-over={over === a.key || undefined}
              aria-label={`${a.label} — ${PLATES[menu.plate].label}`}
              style={{ left: pts[i]?.x ?? menu.x, top: pts[i]?.y ?? menu.y, "--lpm-i": i } as CSSProperties}
              onClick={() => {
                touchedRef.current = true;
                pick(a.key);
              }}
            >
              <ActionIcon k={a.key} />
            </button>
          ))}
        </>
      )}
    </DemoStage>
  );
}
