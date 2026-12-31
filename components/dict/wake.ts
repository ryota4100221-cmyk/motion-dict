// 一覧の「灯り」：カーソルの近く（スマホは画面の中ほど）の動きだけが動き出す。同時に動かすのは最大4本。
const MAX = 4;
export function wake(wall: HTMLElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const live = new Map<HTMLElement, HTMLVideoElement>();
  const seen = new Set<HTMLElement>();
  let px = -1, py = -1, raf = 0, focus: HTMLElement | null = null;

  const on = (el: HTMLElement) => {
    const v = document.createElement("video");
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto"; v.setAttribute("aria-hidden", "true"); v.tabIndex = -1;
    const start = Number(el.dataset.at) || 0;
    v.src = el.dataset.v!;
    v.addEventListener("loadedmetadata", () => { if (start) v.currentTime = start; }, { once: true });
    // 最初のコマが出てから見せる（ポスターと同じ瞬間から始まるので、絵が飛ばない）
    v.addEventListener("playing", () => requestAnimationFrame(() => v.classList.add("on")), { once: true });
    el.querySelector(".t-v")!.appendChild(v);
    el.classList.add("lit");
    v.play().catch(() => {});
    live.set(el, v);
  };
  const off = (el: HTMLElement) => {
    const v = live.get(el);
    if (!v) return;
    live.delete(el); el.classList.remove("lit"); v.classList.remove("on");
    setTimeout(() => { v.pause(); v.removeAttribute("src"); v.load(); v.remove(); }, 240);
  };
  const pick = () => {
    raf = 0;
    const vw = innerWidth, vh = innerHeight;
    const byPointer = fine && px >= 0;
    const cx = byPointer ? px : vw / 2, cy = byPointer ? py : vh * 0.52;
    const list: [number, HTMLElement][] = [];
    for (const el of seen) {
      if (!el.isConnected) { seen.delete(el); off(el); continue; }
      const r = el.getBoundingClientRect();
      if (r.bottom < 70 || r.top > vh || !r.width) continue;
      const dx = Math.max(r.left - cx, 0, cx - r.right), dy = Math.max(r.top - cy, 0, cy - r.bottom);
      const d = Math.hypot(dx * (byPointer ? 1 : 0.3), dy);
      list.push([el === focus ? -1 : d, el]);
    }
    list.sort((a, b) => a[0] - b[0]);
    // 近いものを最大4本。近くに無くても、いちばん近い2本は動かす（画面が止まって見える時間を作らない）
    const want = new Set(list.slice(0, fine ? MAX : 2).filter((x, i) => i < 2 || x[0] < 150).map((x) => x[1]));
    for (const el of [...live.keys()]) if (!want.has(el)) off(el);
    for (const el of want) if (!live.has(el)) on(el);
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(pick); };
  let slow = 0;
  const scroll = () => { ask(); clearTimeout(slow); slow = window.setTimeout(ask, 140); };
  const move = (e: PointerEvent) => { if (e.pointerType === "touch") return; px = e.clientX; py = e.clientY; ask(); };
  const leave = () => { px = -1; ask(); };
  const fin = (e: FocusEvent) => { focus = (e.target as HTMLElement).closest(".t"); ask(); };
  const fout = () => { focus = null; ask(); };
  // 名前の索引に触れたら、その動きをカーソルの横に出す
  let peek: HTMLDivElement | null = null;
  const unpeek = () => { peek?.remove(); peek = null; };
  const over = (e: PointerEvent) => {
    if (!fine) return;
    const a = (e.target as HTMLElement).closest<HTMLElement>(".rest a");
    if (!a) return unpeek();
    if (peek?.dataset.k === a.dataset.s) return;
    unpeek();
    peek = document.createElement("div");
    peek.className = "peek"; peek.dataset.k = a.dataset.s; peek.setAttribute("aria-hidden", "true");
    const v = document.createElement("video");
    v.muted = true; v.loop = true; v.playsInline = true; v.poster = a.dataset.p!; v.src = a.dataset.v!;
    peek.appendChild(v);
    const r = a.getBoundingClientRect(), w = 340, h = 191;
    peek.style.left = Math.min(innerWidth - w - 28, Math.max(28, r.left)) + "px";
    peek.style.top = (r.top - h - 14 > 84 ? r.top - h - 14 : r.bottom + 14) + "px";
    document.body.appendChild(peek);
    v.play().catch(() => {});
  };
  wall.addEventListener("pointerover", over); wall.addEventListener("pointerleave", unpeek); wall.addEventListener("click", unpeek);
  addEventListener("scroll", unpeek, { passive: true });
  const io = new IntersectionObserver((es) => { for (const e of es) { const el = e.target as HTMLElement; if (e.isIntersecting) seen.add(el); else { seen.delete(el); off(el); } } ask(); });
  const scan = () => wall.querySelectorAll<HTMLElement>(".t").forEach((el) => io.observe(el));
  scan();
  const mo = new MutationObserver(scan);
  mo.observe(wall, { childList: true, subtree: true });
  addEventListener("scroll", scroll, { passive: true });
  addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  wall.addEventListener("focusin", fin); wall.addEventListener("focusout", fout);
  return () => {
    unpeek(); wall.removeEventListener("pointerover", over); wall.removeEventListener("pointerleave", unpeek); wall.removeEventListener("click", unpeek); removeEventListener("scroll", unpeek);
    io.disconnect(); mo.disconnect(); cancelAnimationFrame(raf); clearTimeout(slow);
    removeEventListener("scroll", scroll); removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", leave);
    wall.removeEventListener("focusin", fin); wall.removeEventListener("focusout", fout);
    for (const el of [...live.keys()]) off(el);
  };
}
