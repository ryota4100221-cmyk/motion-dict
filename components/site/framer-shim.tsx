"use client";
// Framer のコードコンポーネントを Next で動かすための最小の置き換え（2026-12-31）。
// 部品は Framer 時代の書き方のまま使い、Framer 固有の口だけをここで受ける。
import { useMemo } from "react";
import { useRouter as useNextRouter } from "next/navigation";

export const useIsStaticRenderer = () => false;

/** MotionDictionaryV2 の morphAndGo が使う形（routes / navigate）。文書を切り替えずに詳細へ移る */
export function useRouter() {
  const r = useNextRouter();
  return useMemo(
    () => ({
      routes: { entry: { path: "/entries/:slug" } },
      navigate: (_id: string, hash: string | undefined, vars: Record<string, string>) =>
        r.push(`/entries/${vars.slug}/${typeof window !== "undefined" && nextSearch ? nextSearch : ""}${hash ? "#" + hash : ""}`),
    }),
    [r],
  );
}
let nextSearch = "";
/** 行き先の ?key=value（スライダーの値つきリンク）を navigate に渡す */
export const setNextSearch = (s: string) => { nextSearch = s; };
