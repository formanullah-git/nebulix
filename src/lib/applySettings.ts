import { useEffect } from "react";
import { reducedMotion, useSettings } from "@/store/settings";

/** Mirrors the accessibility preferences onto <html> so CSS can react to them. */
export function useApplySettings() {
  const motion = useSettings((s) => s.motion);
  const contrast = useSettings((s) => s.highContrast);
  useEffect(() => {
    const root = document.documentElement;
    const update = () => root.setAttribute("data-motion", reducedMotion() ? "reduced" : "full");
    update();
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, [motion]);
  useEffect(() => {
    document.documentElement.setAttribute("data-contrast", contrast ? "high" : "normal");
  }, [contrast]);
}
