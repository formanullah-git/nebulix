import type { ScaleId } from "@/data/scales";

const KEY = "nebulix.last";

/** The layer someone was in last time (for "continue where you left off"). */
export function readLast(): { scale: ScaleId; at: number } | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return v && typeof v.scale === "string" ? v : null;
  } catch {
    return null;
  }
}

export function rememberScale(scale: ScaleId) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ scale, at: Date.now() }));
  } catch {
    /* storage unavailable */
  }
}
