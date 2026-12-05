"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";
import DemoStage from "@/components/motion/DemoStage";
import { addTick } from "@/lib/raf";
import type { ParamValues } from "@/lib/types";
import styles from "./OtpInput.module.css";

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

const LEN = 6;
const RIGHT = "418072";
const WRONG = "418027";
const CHECK_DELAY = 150; // 6桁そろってから照合するまで(ms)
const AUTO_GAP = 140; // 自動入力の1桁の間隔(ms)
const IDLE_WAIT = 2500; // 何も入力されなければ自動入力を始めるまで(ms)
const VERIFIED_HOLD = 1400; // Verified を見せてから空に戻すまで(ms)

// 観察元(Shop Pay のコード入力)の緩急。CSS の @keyframes と同じく区間ごとに掛けるため各キーフレームに書く
const SPRING = "cubic-bezier(0.34, 1.56, 0.64, 1)";
const BACK_IN = "cubic-bezier(0.36, 0, 0.66, -0.56)";
const SHAKE_EASE = "cubic-bezier(0.25, 0.46, 0.45, 0.94)";
const FAN = 2.4; // 束ねたときに1枚ずつずらす量(px)

type Phase = "typing" | "error" | "success" | "verified";

export default function OtpInput({ params }: { params: ParamValues }) {
  const reduce = useReducedMotion();
  const [code, setCode] = useState("");
  const [phase, setPhase] = useState<Phase>("typing");
  // 空に戻すたびに増やし、枠を作り直して束ねたアニメの名残を消す
  const [round, setRound] = useState(0);

  const codeRef = useRef("");
  const phaseRef = useRef<Phase>("typing");
  const busyRef = useRef(false); // 退場・自動入力の最中は手入力を受けない
  const paramsRef = useRef(params);
  const reduceRef = useRef(reduce);
  const rowRef = useRef<HTMLDivElement>(null);
  const boxRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const digitRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const prevLenRef = useRef(0);
  const timersRef = useRef(new Set<ReturnType<typeof setTimeout>>());
  const animsRef = useRef<Animation[]>([]);
  const exitRef = useRef<Animation | null>(null); // Backspace で退場中の桁
  const touchedRef = useRef(true); // 入力があったら次のフレームで待ち時間を数え直す
  const idleUntilRef = useRef(-1);
  const nextAutoRef = useRef<"wrong" | "right">("wrong");

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);
  useEffect(() => {
    reduceRef.current = reduce;
  }, [reduce]);

  const later = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
  };

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };
  }, []);

  const go = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const write = (next: string) => {
    codeRef.current = next;
    setCode(next);
  };

  const keep = (a: Animation | undefined) => {
    if (a) animsRef.current.push(a);
  };

  // ---- 合否 ---------------------------------------------------------------

  const resetEmpty = () => {
    exitRef.current?.cancel();
    exitRef.current = null;
    animsRef.current.forEach((a) => a.cancel());
    animsRef.current = [];
    busyRef.current = false;
    write("");
    go("typing");
    setRound((n) => n + 1);
    touchedRef.current = true;
  };

  const fail = () => {
    go("error");
    busyRef.current = true;
    const p = paramsRef.current;
    if (reduceRef.current) {
      later(resetEmpty, 900);
      return;
    }
    const s = p.shake;
    const xs = [0, -s, s, -s * 0.75, s * 0.75, -s * 0.5, s * 0.5, -s * 0.25, s * 0.25, -s * 0.125, 0];
    keep(
      rowRef.current?.animate(
        xs.map((x) => ({ transform: `translateX(${x}px)`, easing: SHAKE_EASE })),
        { duration: 800 }
      )
    );
    const j = p.jumble;
    const jumble = [
      [0, 0],
      [-3, -j],
      [2, j * 0.75],
      [-2, -j * 0.5],
      [1, j * 0.5],
      [-1, -j * 0.25],
      [0, 0],
    ];
    for (let i = 0; i < LEN; i++) {
      keep(
        digitRefs.current[i]?.animate(
          jumble.map(([y, r]) => ({ transform: `translateY(${y}px) rotate(${r}deg)`, easing: SHAKE_EASE })),
          { duration: 600 }
        )
      );
    }
    // 首振りが終わったら全桁を退場させて空に戻す
    later(() => {
      for (let i = 0; i < LEN; i++) {
        keep(
          digitRefs.current[i]?.animate(
            [
              { transform: "translateY(0) scale(1)", opacity: 1, easing: BACK_IN },
              { offset: 0.3, transform: "translateY(-1px) scale(1.02)", opacity: 1, easing: BACK_IN },
              { transform: "translateY(4px) scale(0.95)", opacity: 0 },
            ],
            { duration: 100, fill: "forwards" }
          )
        );
      }
      later(resetEmpty, 110);
    }, 800);
  };

  const pass = () => {
    go("success");
    busyRef.current = true;
    const p = paramsRef.current;
    const dur = p.mergeDuration * 1000;
    if (reduceRef.current) {
      later(() => go("verified"), dur);
      later(resetEmpty, dur + VERIFIED_HOLD);
      return;
    }
    const row = rowRef.current;
    const mid = row ? row.offsetWidth / 2 : 0;
    const lit = { borderColor: "rgb(165, 224, 46)", boxShadow: "0 0 0 4px rgba(165, 224, 46, 0.22)" };
    for (let i = 0; i < LEN; i++) {
      const box = boxRefs.current[i];
      if (!box) continue;
      // offsetLeft はステージの拡大(transform)の影響を受けない素の px
      const dx = mid - (box.offsetLeft + box.offsetWidth / 2) + (2.5 - i) * FAN;
      const to = `translateX(${dx.toFixed(1)}px)`;
      keep(
        box.animate(
          [
            { transform: "translateX(0px)", opacity: 1, easing: "ease" },
            { offset: 0.18, ...lit, transform: "translateX(0px)", opacity: 1, easing: "ease" },
            { offset: 0.53, ...lit, transform: "translateX(0px)", opacity: 1, easing: "ease" },
            { offset: 0.82, ...lit, transform: to, opacity: 1, easing: "ease" },
            { ...lit, transform: to, opacity: 0 },
          ],
          { duration: dur, fill: "forwards" }
        )
      );
      keep(
        digitRefs.current[i]?.animate(
          [
            { transform: "scale(1)", easing: SPRING },
            { transform: "scale(1.25)", easing: SPRING },
            { transform: "scale(1.15)" },
          ],
          { duration: 450, fill: "forwards" }
        )
      );
    }
    later(() => go("verified"), dur);
    later(resetEmpty, dur + VERIFIED_HOLD);
  };

  // ---- 入力 ---------------------------------------------------------------

  const push = (digits: string) => {
    if (phaseRef.current !== "typing") return;
    settlePop();
    const next = (codeRef.current + digits).slice(0, LEN);
    if (next === codeRef.current) return;
    write(next);
    touchedRef.current = true;
    if (next.length === LEN) later(() => (next === RIGHT ? pass() : fail()), CHECK_DELAY);
  };

  // 退場中にまた打たれたら、退場を待たずにその桁を消し切ってから次へ進む(速打ちで数字を落とさない)
  const settlePop = () => {
    const a = exitRef.current;
    if (!a) return;
    exitRef.current = null;
    a.cancel();
    write(codeRef.current.slice(0, -1));
  };

  const pop = () => {
    if (phaseRef.current !== "typing" || busyRef.current) return;
    settlePop();
    const cur = codeRef.current;
    if (!cur) return;
    touchedRef.current = true;
    const el = digitRefs.current[cur.length - 1];
    if (reduceRef.current || !el) {
      write(cur.slice(0, -1));
      return;
    }
    const a = el.animate(
      [
        { transform: "translateY(0) scale(1)", opacity: 1, easing: BACK_IN },
        { offset: 0.3, transform: "translateY(-1px) scale(1.02)", opacity: 1, easing: BACK_IN },
        { transform: "translateY(4px) scale(0.95)", opacity: 0 },
      ],
      { duration: 100, fill: "forwards" }
    );
    exitRef.current = a;
    a.onfinish = () => {
      if (exitRef.current === a) settlePop();
    };
  };

  // 1桁増えたら、その桁にだけ登場を再生する
  useLayoutEffect(() => {
    const prev = prevLenRef.current;
    prevLenRef.current = code.length;
    if (reduce || code.length <= prev) return;
    const d = paramsRef.current.enterDuration * 1000;
    for (let i = prev; i < code.length; i++) {
      digitRefs.current[i]?.animate(
        [
          { transform: "translateY(4px) scale(0.95)", opacity: 0, easing: SPRING },
          { offset: 0.7, transform: "translateY(-1px) scale(1.02)", opacity: 1, easing: SPRING },
          { transform: "translateY(0) scale(1)", opacity: 1 },
        ],
        { duration: d }
      );
    }
  }, [code, reduce]);

  const autoType = (digits: string) => {
    if (phaseRef.current !== "typing" || busyRef.current) return;
    settlePop();
    if (codeRef.current) write("");
    busyRef.current = true;
    touchedRef.current = true;
    [...digits].forEach((ch, i) => {
      later(() => {
        if (i === digits.length - 1) busyRef.current = false;
        push(ch);
      }, AUTO_GAP * (i + 1));
    });
  };

  // 何も入力されなければ、違うコード→正しいコードを交互に自動入力する(reduced-motion では自走しない)
  useEffect(() => {
    return addTick((time) => {
      if (touchedRef.current || idleUntilRef.current < 0) {
        touchedRef.current = false;
        idleUntilRef.current = time + IDLE_WAIT;
        return;
      }
      if (reduceRef.current) return;
      if (phaseRef.current !== "typing" || busyRef.current || codeRef.current) {
        idleUntilRef.current = time + IDLE_WAIT;
        return;
      }
      if (time < idleUntilRef.current) return;
      const kind = nextAutoRef.current;
      nextAutoRef.current = kind === "wrong" ? "right" : "wrong";
      autoType(kind === "wrong" ? WRONG : RIGHT);
    });
    // autoType は ref だけを読むので、初回の関数を使い続けてよい
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (busyRef.current) return;
    const digits = e.target.value.replace(/\D/g, "").slice(0, LEN);
    const cur = codeRef.current;
    if (digits.length > cur.length && digits.startsWith(cur)) push(digits.slice(cur.length));
    else if (digits.length < cur.length) pop();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      pop();
    }
  };

  const typing = phase === "typing";
  const status =
    phase === "error"
      ? "That code didn't match"
      : phase === "success" || phase === "verified"
        ? "Code accepted"
        : "Enter the 6 digits from the slip";

  return (
    <DemoStage hint="PC: 数字キーで6桁を打つ(Backspace で消す) / スマホ: 枠をタップしてテンキーで入力。ボタンで正しいコード・違うコードを自動入力。放っておくと自動で交互に入る">
      <div className={styles.wrap} data-phase={phase}>
        <p className={styles.slip}>
          <span className={styles.slipLabel}>Code on the slip</span>
          <span className={styles.slipCode}>418 072</span>
        </p>

        <div className={styles.field}>
          <div key={`otp-row-${round}`} ref={rowRef} className={styles.row} aria-hidden>
            {Array.from({ length: LEN }, (_, i) => (
              <span
                key={`otp-box-${i}`}
                ref={(el) => {
                  boxRefs.current[i] = el;
                }}
                className={styles.box}
                data-next={typing && i === code.length ? "" : undefined}
              >
                {code[i] !== undefined && (
                  <span
                    key={`otp-digit-${i}`}
                    ref={(el) => {
                      digitRefs.current[i] = el;
                    }}
                    className={styles.digit}
                  >
                    {code[i]}
                  </span>
                )}
              </span>
            ))}
          </div>
          <input
            className={styles.input}
            value={code}
            onChange={onChange}
            onKeyDown={onKeyDown}
            readOnly={!typing}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={LEN}
            aria-label="Verification code, 6 digits"
            spellCheck={false}
          />
          {phase === "verified" && (
            <span className={styles.verified} aria-hidden>
              <svg viewBox="0 0 24 24" className={styles.check}>
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              Verified
            </span>
          )}
        </div>

        <p className={styles.status} aria-live="polite">
          {status}
        </p>

        <div className={styles.actions}>
          <button type="button" className={styles.btn} onClick={() => autoType(RIGHT)} disabled={!typing}>
            Fill the right code
          </button>
          <button type="button" className={styles.btn} onClick={() => autoType(WRONG)} disabled={!typing}>
            Try a wrong code
          </button>
        </div>
      </div>
    </DemoStage>
  );
}
