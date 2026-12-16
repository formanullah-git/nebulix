import { useCallback, useEffect, useRef } from "react";

/**
 * The HUD is laid out in regions (top stack, left column, right dock, bottom
 * stack). Regions that depend on another region's size read it from a CSS
 * variable that this hook keeps up to date, e.g. the right dock ends above the
 * bottom stack (`--hud-bottom`) and starts under the command bar (`--hud-top`).
 *
 * `edge: "bottom"` writes the element's bottom edge (distance from the top of
 * the window); `edge: "height"` writes its height.
 */
export function useHudVar(name: `--${string}`, edge: "bottom" | "height") {
  const node = useRef<HTMLElement | null>(null);
  const ro = useRef<ResizeObserver | null>(null);

  const write = useCallback(() => {
    const el = node.current;
    const root = document.documentElement;
    if (!el) return root.style.removeProperty(name);
    const r = el.getBoundingClientRect();
    root.style.setProperty(name, `${Math.round(edge === "bottom" ? r.bottom : r.height)}px`);
  }, [name, edge]);

  useEffect(() => {
    window.addEventListener("resize", write);
    return () => {
      window.removeEventListener("resize", write);
      ro.current?.disconnect();
      document.documentElement.style.removeProperty(name);
    };
  }, [write, name]);

  return useCallback(
    (el: HTMLElement | null) => {
      ro.current?.disconnect();
      node.current = el;
      if (el) {
        ro.current = new ResizeObserver(write);
        ro.current.observe(el);
      }
      write();
    },
    [write],
  );
}

/** Combines several ref callbacks into one. */
export function mergeRefs<T>(...refs: ((el: T | null) => void)[]) {
  return (el: T | null) => refs.forEach((r) => r(el));
}
