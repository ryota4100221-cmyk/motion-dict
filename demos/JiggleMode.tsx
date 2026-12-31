"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import DemoStage from "@/components/motion/DemoStage";
import { addTick } from "@/lib/raf";
import type { ParamValues } from "@/lib/types";
import styles from "./JiggleMode.module.css";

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

// スマホの「ホーム画面」。写真は部品(アイコン)なので舞台いっぱいには敷かない
const TILES = [
  { id: "index", label: "おでかけ", photo: "photo-03" },
  { id: "glossary", label: "カフェ", photo: "photo-07" },
  { id: "folio", label: "ドライブ", photo: "photo-11" },
  { id: "plate", label: "建物", photo: "photo-14" },
  { id: "colophon", label: "もよう", photo: "photo-05" },
  { id: "notes", label: "メモ", photo: "photo-09" },
  { id: "saved", label: "お花", photo: "photo-16" },
  { id: "try", label: "果物", photo: "photo-12" },
] as const;

// 親に掛かった zoom の倍率。画面のpxを要素のpxへ割り戻すのに使う
const scaleOf = (el: HTMLElement) => el.getBoundingClientRect().width / el.offsetWidth || 1;

const COLS = 4;
const MOVE_CANCEL = 8; // 長押し中にこれ以上動いたら取り消す(px)

// 無操作時の自走: 編集に入る→入れ替える→戻す→抜ける
const IDLE_AFTER = 2500;
const AUTO_SWAP = 900;
const AUTO_BACK = 2100;
const AUTO_EXIT = 3300;

type Metrics = { pitchX: number; pitchY: number; w: number; h: number };
type Drag = { id: string; pointerId: number; dx: number; dy: number; x: number; y: number };

function moveTo(order: string[], id: string, to: number): string[] {
  const next = order.filter((v) => v !== id);
  next.splice(to, 0, id);
  return next;
}

export default function JiggleMode({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const [order, setOrder] = useState<string[]>(() => TILES.map((t) => t.id));
  const [editing, setEditing] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [metrics, setMetrics] = useState<Metrics | null>(null);

  const gridRef = useRef<HTMLDivElement>(null);
  const orderRef = useRef(order);
  const editingRef = useRef(false);
  const dragRef = useRef<Drag | null>(null);
  const holdRef = useRef<{ timer: number; x: number; y: number; id: string; pointerId: number } | null>(null);
  const touchedRef = useRef(false);
  const holdMs = params.hold;

  useEffect(() => {
    orderRef.current = order;
  }, [order]);
  useEffect(() => {
    editingRef.current = editing;
  }, [editing]);

  // 1マスの大きさは CSS が決める。測って px の位置を出す
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const measure = () => {
      const cs = getComputedStyle(grid);
      const w = parseFloat(cs.getPropertyValue("--jm-cell")) || 64;
      const h = w + (parseFloat(cs.getPropertyValue("--jm-label")) || 22);
      const gx = parseFloat(cs.columnGap) || 16;
      const gy = parseFloat(cs.rowGap) || 16;
      setMetrics({ pitchX: w + gx, pitchY: h + gy, w, h });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(grid);
    return () => ro.disconnect();
  }, []);

  const setEdit = (v: boolean) => {
    editingRef.current = v;
    setEditing(v);
  };

  const clearHold = () => {
    if (holdRef.current) window.clearTimeout(holdRef.current.timer);
    holdRef.current = null;
  };

  const startDrag = (id: string, pointerId: number, clientX: number, clientY: number) => {
    const grid = gridRef.current;
    const m = metrics;
    if (!grid || !m) return;
    const r = grid.getBoundingClientRect();
    const z = scaleOf(grid);
    const slot = orderRef.current.indexOf(id);
    const sx = (slot % COLS) * m.pitchX;
    const sy = Math.floor(slot / COLS) * m.pitchY;
    const d: Drag = { id, pointerId, dx: (clientX - r.left) / z - sx, dy: (clientY - r.top) / z - sy, x: sx, y: sy };
    dragRef.current = d;
    setDrag(d);
  };

  const onTileDown = (e: ReactPointerEvent<HTMLDivElement>, id: string) => {
    if (e.button !== 0) return;
    touchedRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (editingRef.current) {
      startDrag(id, e.pointerId, e.clientX, e.clientY);
      return;
    }
    clearHold();
    const { clientX, clientY, pointerId } = e;
    const timer = window.setTimeout(() => {
      holdRef.current = null;
      setEdit(true);
      startDrag(id, pointerId, clientX, clientY);
    }, holdMs);
    holdRef.current = { timer, x: clientX, y: clientY, id, pointerId };
  };

  const onTileMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    touchedRef.current = true;
    const h = holdRef.current;
    if (h && h.pointerId === e.pointerId) {
      if (Math.hypot(e.clientX - h.x, e.clientY - h.y) > MOVE_CANCEL) clearHold();
      return;
    }
    const d = dragRef.current;
    const grid = gridRef.current;
    const m = metrics;
    if (!d || d.pointerId !== e.pointerId || !grid || !m) return;
    const r = grid.getBoundingClientRect();
    const z = scaleOf(grid);
    const x = (e.clientX - r.left) / z - d.dx;
    const y = (e.clientY - r.top) / z - d.dy;
    const nd = { ...d, x, y };
    dragRef.current = nd;
    setDrag(nd);
    // タイルの中心が乗っているマスへ並びを入れ替える
    const rows = Math.ceil(TILES.length / COLS);
    const col = Math.min(COLS - 1, Math.max(0, Math.round(x / m.pitchX)));
    const row = Math.min(rows - 1, Math.max(0, Math.round(y / m.pitchY)));
    const to = Math.min(TILES.length - 1, row * COLS + col);
    if (orderRef.current.indexOf(d.id) !== to) {
      const next = moveTo(orderRef.current, d.id, to);
      orderRef.current = next;
      setOrder(next);
    }
  };

  const onTileUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const h = holdRef.current;
    if (h && h.pointerId === e.pointerId) clearHold();
    const d = dragRef.current;
    if (d && d.pointerId === e.pointerId) {
      dragRef.current = null;
      setDrag(null);
    }
  };

  // タイル以外(舞台の外も含む)への pointerdown と Escape で抜ける
  useEffect(() => {
    if (!editing) return;
    const leave = () => {
      editingRef.current = false;
      setEditing(false);
    };
    const onDown = (e: PointerEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      if (el?.closest("[data-jm-tile]") || el?.closest("[data-jm-done]")) return;
      touchedRef.current = true;
      leave();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") leave();
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [editing]);

  useEffect(() => () => clearHold(), []);

  // 無操作時の自走。時刻は rAF の time だけで扱う
  useEffect(() => {
    let lastInput = 0;
    let autoStart = -1;
    let step = 0;
    return addTick((time) => {
      if (touchedRef.current) {
        touchedRef.current = false;
        lastInput = time;
        autoStart = -1;
      }
      if (dragRef.current || holdRef.current) return;
      if (autoStart < 0) {
        if (time - lastInput < IDLE_AFTER) return;
        autoStart = time;
        step = 0;
        if (!editingRef.current) setEdit(true);
        return;
      }
      const t = time - autoStart;
      if (step === 0 && t > AUTO_SWAP) {
        step = 1;
        const next = moveTo(orderRef.current, orderRef.current[1], 2);
        orderRef.current = next;
        setOrder(next);
      } else if (step === 1 && t > AUTO_BACK) {
        step = 2;
        const next = moveTo(orderRef.current, orderRef.current[2], 1);
        orderRef.current = next;
        setOrder(next);
      } else if (step === 2 && t > AUTO_EXIT) {
        step = 3;
        setEdit(false);
        lastInput = time;
        autoStart = -1;
      }
    });
  }, []);

  const vars = {
    "--jm-angle": `${params.angle}deg`,
    "--jm-swing": `${params.swing}s`,
  } as CSSProperties;

  return (
    <DemoStage hint="PC: 長押し→ドラッグで並べ替え、外をクリックかEscで終了 / スマホ: 長押し→ドラッグ、外をタップで終了(無操作時は自動再生)">
      <div
        className={styles.wrap}
        style={vars}
        data-editing={editing || undefined}
        data-reduce={reduce || undefined}
        onPointerDown={() => {
          touchedRef.current = true;
        }}
      >
        <div className={styles.bar}>
          <span className={styles.folio}>ホーム</span>
          {editing ? (
            <button
              type="button"
              className={styles.done}
              data-jm-done=""
              onClick={() => {
                touchedRef.current = true;
                setEdit(false);
              }}
            >
              完了
            </button>
          ) : (
            <span className={styles.tip}>長押しで編集</span>
          )}
        </div>
        <div className={styles.grid} ref={gridRef}>
          {TILES.map((t) => {
            const i = order.indexOf(t.id);
            const dragging = drag?.id === t.id;
            const x = dragging ? drag.x : metrics ? (i % COLS) * metrics.pitchX : 0;
            const y = dragging ? drag.y : metrics ? Math.floor(i / COLS) * metrics.pitchY : 0;
            const style = {
              transform: `translate(${x}px, ${y}px)${dragging ? " scale(1.12)" : ""}`,
              "--jm-dir": i % 2 === 0 ? 1 : -1,
              "--jm-delay": `${-((params.phase * i) % params.swing)}s`,
              visibility: metrics ? undefined : "hidden",
            } as CSSProperties;
            return (
              <div
                key={`tile-${t.id}`}
                className={styles.tile}
                style={style}
                data-jm-tile=""
                data-dragging={dragging || undefined}
                onPointerDown={(e) => onTileDown(e, t.id)}
                onPointerMove={onTileMove}
                onPointerUp={onTileUp}
                onPointerCancel={onTileUp}
                onContextMenu={(e) => e.preventDefault()}
              >
                <div className={styles.wiggle}>
                  <span className={styles.icon}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/motion-dict/demo/${t.photo}.jpg`} alt="" draggable={false} />
                  </span>
                  <span className={styles.label}>{t.label}</span>
                </div>
              </div>
            );
          })}
        </div>
        <p className={styles.status} aria-live="polite">
          {editing ? "編集中：ドラッグで並べ替え" : ""}
        </p>
      </div>
    </DemoStage>
  );
}
