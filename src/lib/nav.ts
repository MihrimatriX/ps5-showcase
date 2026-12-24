"use client";
/** Row/column focus for screens laid out as rows of items (keyboard + gamepad navigation). */
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { Action } from "./input";
import { sound } from "./sound";

export type Pos = { r: number; c: number };

export function useGrid(rows: number[], initial: Pos = { r: 0, c: 0 }) {
  const [pos, setPos] = useState<Pos>(initial);
  const lastCol = useRef<Record<number, number>>({});
  const rowsRef = useRef(rows);
  rowsRef.current = rows;

  const posRef = useRef(pos);
  posRef.current = pos;

  const set = useCallback((p: Pos) => {
    posRef.current = p;
    setPos(p);
  }, []);

  const move = useCallback(
    (a: Action): boolean => {
      const rs = rowsRef.current;
      const p = posRef.current;
      let next: Pos | null = null;
      if (a === "left" || a === "right") {
        const nc = p.c + (a === "left" ? -1 : 1);
        if (nc >= 0 && nc < (rs[p.r] ?? 0)) next = { r: p.r, c: nc };
      } else if (a === "up" || a === "down") {
        const dir = a === "up" ? -1 : 1;
        let nr = p.r + dir;
        while (nr >= 0 && nr < rs.length && rs[nr] === 0) nr += dir;
        if (nr >= 0 && nr < rs.length) next = { r: nr, c: Math.min(lastCol.current[nr] ?? 0, rs[nr] - 1) };
      }
      if (!next) return false;
      lastCol.current[next.r] = next.c;
      set(next);
      sound.move();
      return true;
    },
    [set],
  );

  const focus = useCallback(
    (r: number, c: number) => {
      const p = posRef.current;
      if (p.r === r && p.c === c) return;
      lastCol.current[r] = c;
      set({ r, c });
    },
    [set],
  );

  return { pos, move, focus, setPos: set };
}

/** Keep the focused element in view inside a scrolling container. */
export function useScrollToFocus(container: RefObject<HTMLElement | null>, pos: Pos) {
  useEffect(() => {
    const root = container.current;
    if (!root) return;
    // Only keys and pads follow the focus. A mouse focuses on hover, and scrolling the hovered item away would put
    // another one under the cursor, which would scroll again: the page would run off by itself.
    const m = document.documentElement.dataset.input;
    if (m === "pointer" || m === "touch") return;
    const el = root.querySelector<HTMLElement>(`[data-nav="${pos.r}-${pos.c}"]`);
    if (!el) return;
    // The focused shelf comes to rest under the header with its heading; a line of a longer grid goes to the middle.
    const y = (e: Element) => e.getBoundingClientRect().top - root.getBoundingClientRect().top;
    const css = getComputedStyle(root), top = parseFloat(css.scrollPaddingTop) || parseFloat(css.paddingTop);
    const shelf = y(el.closest("section") ?? el), item = y(el), h = el.offsetHeight;
    const by = item + h - shelf < root.clientHeight - top ? shelf - top : item + h / 2 - root.clientHeight / 2;
    root.scrollTo({ top: pos.r ? root.scrollTop + by : 0, behavior: "smooth" });
    // A row slides under the focus: the focused item stays at the page's left edge.
    const row = el.closest<HTMLElement>("[data-row-scroll]");
    row?.scrollTo({ left: el.offsetLeft - parseFloat(getComputedStyle(row).scrollPaddingLeft || "0"), behavior: "smooth" });
  }, [container, pos.r, pos.c]);
}

/** Moving onto a tab with keys or a pad opens it, like on the console; a mouse has to click. */
export function useTabFocus<T extends string>(pos: Pos, tabs: { id: T }[], open: (id: T) => void) {
  useEffect(() => {
    const m = document.documentElement.dataset.input;
    if (pos.r === 0 && tabs[pos.c] && m !== "pointer" && m !== "touch") open(tabs[pos.c].id);
    // Only a move of the focus counts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos.r, pos.c]);
}

/** How many columns fit: the first `[max width, columns]` that matches the window, else `wide`. */
export function useColumns(steps: [number, number][], wide: number) {
  const [cols, setCols] = useState(wide);
  useEffect(() => {
    const calc = () => setCols(steps.find(([w]) => window.innerWidth <= w)?.[1] ?? wide);
    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
    // The steps are constants written at the call.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return cols;
}

/** Props that make an element focusable by hover/tap and mark it for keyboard focus styling. */
export function navProps(pos: Pos, r: number, c: number, focus: (r: number, c: number) => void, onActivate: () => void) {
  const active = pos.r === r && pos.c === c;
  return {
    "data-nav": `${r}-${c}`,
    "data-focus": active ? "true" : undefined,
    onMouseEnter: () => {
      if (document.documentElement.dataset.input === "pointer") focus(r, c);
    },
    onClick: () => {
      focus(r, c);
      onActivate();
    },
  };
}
