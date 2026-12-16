import { createContext, useContext, useEffect, useId, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3, type Group, type Object3D } from "three";
import { labelStore, type LabelEntry } from "@/lib/labels";
import { useCosmos } from "@/store/cosmos";

interface LabelProps {
  id?: string;
  name: string;
  sub?: string;
  position?: [number, number, number] | Vector3;
  /** Only show when the camera is within this distance (world units). */
  maxDistance?: number;
  minDistance?: number;
  /** Ignore the global labels toggle. */
  persistent?: boolean;
  tone?: LabelEntry["tone"];
  /** Collision priority (lower wins); defaults from the tone. */
  rank?: number;
}

/** Default label range for everything inside it (e.g. hide planet names when far away). */
export const LabelRange = createContext(Infinity);

const defaultRank = (tone: LabelEntry["tone"]) => (tone === "grid" ? 5 : tone === "muted" ? 4 : 2);

/** Anchors a DOM label (rendered by <LabelLayer/>) to a point in the scene. */
export function Label({ id, name, sub, position, maxDistance: maxProp, minDistance = 0, persistent = false, tone = "default", rank }: LabelProps) {
  const range = useContext(LabelRange);
  const maxDistance = Math.min(maxProp ?? Infinity, range);
  const key = useId();
  const anchor = useRef<Group>(null);
  const r = rank ?? defaultRank(tone);

  useEffect(() => {
    if (!anchor.current) return;
    labelStore.add({ key, anchor: anchor.current, id, name, sub, maxDistance, minDistance, persistent, tone, rank: r, el: null });
    return () => labelStore.remove(key);
  }, [key, id, name, sub, maxDistance, minDistance, persistent, tone, r]);

  return <group ref={anchor} position={position as [number, number, number]} />;
}

const v = new Vector3();

function treeVisible(o: Object3D) {
  for (let p: Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

interface Candidate {
  e: LabelEntry;
  x: number;
  y: number;
  d: number;
  pinned: boolean;
}

const MARGIN = 4;
const HUD_MARGIN = 6;
const HUD_REFRESH_MS = 200;

/**
 * Screen rectangles of the interface panels (every visible `.glass` surface
 * or `[data-occlude]` element), relative to the canvas. Labels never draw
 * under them, so scene annotations cannot compete with the text in a panel.
 */
function readHudBoxes(canvas: HTMLCanvasElement, out: number[]) {
  out.length = 0;
  const c = canvas.getBoundingClientRect();
  document.querySelectorAll<HTMLElement>(".glass, [data-occlude]").forEach((el) => {
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    out.push(r.left - c.left - HUD_MARGIN, r.top - c.top - HUD_MARGIN, r.right - c.left + HUD_MARGIN, r.bottom - c.top + HUD_MARGIN);
  });
}

/**
 * Projects every registered label to screen space (inside the Canvas) and
 * declutters them: when two labels would overlap, the more important one
 * (Sun > planets > named objects > moons > minor bodies) wins, and labels that
 * were already showing keep their place so nothing flickers.
 */
export function LabelProjector() {
  const placed = useRef<number[]>([]);
  const hud = useRef<{ boxes: number[]; at: number }>({ boxes: [], at: 0 });
  const lastMode = useRef("");

  useFrame(({ camera, size, gl }) => {
    const st = useCosmos.getState();
    const mode = st.labelMode;
    const now = performance.now();
    if (mode !== lastMode.current) {
      // Sub-lines are hidden in "main" mode, so widths change.
      for (const e of labelStore.entries.values()) e.box = undefined;
      lastMode.current = mode;
    }
    const cands: Candidate[] = [];
    const hidden: Candidate[] = [];

    // 1. Project (no DOM access).
    for (const e of labelStore.entries.values()) {
      if (!e.el) continue;
      e.anchor.getWorldPosition(v);
      const d = v.distanceTo(camera.position);
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      const active = !!e.id && st.selectedId === e.id;
      const onScreen = v.z < 1 && x > -200 && x < size.width + 50 && y > -50 && y < size.height + 50;
      const inRange = active || (d <= e.maxDistance && d >= e.minDistance);
      const enabled =
        active ||
        e.persistent ||
        (mode !== "off" && (e.tone !== "grid" || st.showOrbits) && (mode === "all" || e.rank <= 2));
      const c = { e, x, y, d, pinned: active || e.persistent };
      if (onScreen && inRange && enabled && treeVisible(e.anchor)) cands.push(c);
      else hidden.push(c);
    }

    // 2. Measure label sizes and the panels' footprints (reads only, so the browser lays out at most once).
    if (now > hud.current.at) {
      readHudBoxes(gl.domElement, hud.current.boxes);
      hud.current.at = now + HUD_REFRESH_MS;
    }
    for (const c of cands) {
      const e = c.e;
      if (!e.box || now > e.box.at) {
        const inner = e.el!.firstElementChild as HTMLElement | null;
        // Re-check every few seconds (fonts load late); staggered so they don't all refresh together.
        e.box = { w: inner?.offsetWidth ?? 60, h: inner?.offsetHeight ?? 14, at: now + 2500 + Math.random() * 2500 };
      }
    }

    // 3. Most important first; labels already on screen win ties so they don't swap.
    cands.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (a.e.rank !== b.e.rank) return a.e.rank - b.e.rank;
      const as = a.e.last?.shown ? 0 : 1;
      const bs = b.e.last?.shown ? 0 : 1;
      if (as !== bs) return as - bs;
      return a.d - b.d;
    });

    const boxes = placed.current;
    boxes.length = 0;
    const shown: boolean[] = [];
    for (const c of cands) {
      const e = c.e;
      // Matches the CSS: text starts ~14px right of the anchor (6px for grid labels), centred vertically.
      const left = c.x + (e.tone === "grid" ? 6 : 4);
      const right = c.x + (e.tone === "grid" ? 6 : 14) + e.box!.w;
      const top = c.y - e.box!.h / 2;
      const bottom = c.y + e.box!.h / 2;
      let free = true;
      const ui = hud.current.boxes;
      for (let i = 0; i < ui.length; i += 4) {
        if (left < ui[i + 2] && right > ui[i] && top < ui[i + 3] && bottom > ui[i + 1]) {
          free = false;
          break;
        }
      }
      if (free && !c.pinned) {
        for (let i = 0; i < boxes.length; i += 4) {
          if (left < boxes[i + 2] + MARGIN && right > boxes[i] - MARGIN && top < boxes[i + 3] + MARGIN && bottom > boxes[i + 1] - MARGIN) {
            free = false;
            break;
          }
        }
      }
      if (free) boxes.push(left, top, right, bottom);
      shown.push(free);
    }

    // 4. Write (only what changed).
    cands.forEach((c, i) => write(c.e, c.x, c.y, shown[i], c.pinned && !!c.e.id));
    for (const c of hidden) write(c.e, c.x, c.y, false, false);
  });
  return null;
}

/** Only touches the DOM when something actually changed. */
function write(e: LabelEntry, x: number, y: number, shown: boolean, active: boolean) {
  const el = e.el!;
  const rx = Math.round(x * 2) / 2;
  const ry = Math.round(y * 2) / 2;
  const opacity = shown ? (e.tone === "default" || active ? "1" : "0.85") : "0";
  const last = e.last;
  if (!last || last.x !== rx || last.y !== ry) el.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
  if (!last || last.opacity !== opacity) el.style.opacity = opacity;
  if (!last || last.shown !== shown) {
    el.style.visibility = shown ? "visible" : "hidden";
    el.dataset.shown = String(shown);
  }
  const act = String(active);
  if (el.dataset.active !== act) el.dataset.active = act;
  e.last = { x: rx, y: ry, shown, opacity };
}
