import type { Object3D } from "three";

export interface LabelEntry {
  key: string;
  anchor: Object3D;
  id?: string;
  name: string;
  sub?: string;
  maxDistance: number;
  minDistance: number;
  persistent: boolean;
  tone: "default" | "muted" | "grid";
  /**
   * Importance when labels collide: 0 Sun, 1 planets, 2 other named objects,
   * 3 moons, 4 minor bodies / annotations, 5 grid. "Main" mode shows ranks 0–2.
   */
  rank: number;
  el: HTMLDivElement | null;
  /** Layout cache filled in by the projector (`at`: when to measure again). */
  box?: { w: number; h: number; at: number };
  last?: { x: number; y: number; shown: boolean; opacity: string };
}

/**
 * All scene labels live in one DOM layer above the canvas. Scene components
 * register anchors here; <LabelProjector/> positions the elements each frame.
 */
const entries = new Map<string, LabelEntry>();
const listeners = new Set<() => void>();
let version = 0;
let snapshot: LabelEntry[] = [];

function emit() {
  version++;
  snapshot = Array.from(entries.values());
  listeners.forEach((l) => l());
}

export const labelStore = {
  add(entry: LabelEntry) {
    entries.set(entry.key, entry);
    emit();
  },
  update(key: string, patch: Partial<LabelEntry>) {
    const e = entries.get(key);
    if (!e) return;
    Object.assign(e, patch);
    emit();
  },
  remove(key: string) {
    if (entries.delete(key)) emit();
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  getSnapshot: () => snapshot,
  getVersion: () => version,
  entries,
};
