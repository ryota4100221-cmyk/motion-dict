"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { wake } from "./wake";
/** 中のカードを、近づいたものだけ動かす */
export default function Wall({ children }: { children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => wake(el.current!), []);
  return <div ref={el}>{children}</div>;
}
