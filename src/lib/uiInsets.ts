import { useCallback, useEffect, useRef } from "react";

/**
 * How much of the screen the HUD covers at the top and bottom (phones).
 * The camera keeps the focused body centred in the space that is left.
 */
const tops = new Map<string, number>();
const bottoms = new Map<string, number>();

export const uiInsets = { top: 0, bottom: 0 };

function recompute() {
  uiInsets.top = Math.max(0, ...tops.values());
  uiInsets.bottom = Math.max(0, ...bottoms.values());
}

/** Ref callback that reports an element's footprint while it is mounted. */
export function useReportInset(key: string, side: "top" | "bottom", enabled = true) {
  const observer = useRef<ResizeObserver | null>(null);
  const node = useRef<HTMLElement | null>(null);
  const map = side === "top" ? tops : bottoms;

  const measure = useCallback(() => {
    const el = node.current;
    if (!el || !enabled) {
      map.delete(key);
    } else {
      const r = el.getBoundingClientRect();
      // A panel that is fading in counts as shown; one faded out to 0 does not.
      const fadingIn = el.getAnimations?.().some((a) => a.playState === "running") ?? false;
      const visible = r.height > 0 && (fadingIn || getComputedStyle(el).opacity !== "0");
      if (!visible) map.delete(key);
      else map.set(key, side === "top" ? r.bottom : window.innerHeight - r.top);
    }
    recompute();
  }, [key, side, enabled, map]);

  useEffect(() => {
    measure();
    const id = window.setInterval(measure, 400);
    window.addEventListener("resize", measure);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("resize", measure);
      map.delete(key);
      recompute();
    };
  }, [measure, key, map]);

  return useCallback(
    (el: HTMLElement | null) => {
      observer.current?.disconnect();
      node.current = el;
      if (el) {
        observer.current = new ResizeObserver(measure);
        observer.current.observe(el);
      }
      measure();
    },
    [measure],
  );
}
