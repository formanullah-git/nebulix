import { create } from "zustand";
import { SCALES, SCALE_BY_ID, type ScaleId } from "@/data/scales";
import { objectsForScale } from "@/data/catalog";
import { PLACES, type ObserverPlace } from "@/lib/sky";
import { viewMode } from "@/lib/astro";
import { CATALOG_BY_ID } from "@/data/catalog";

export const SPEEDS = [
  { label: "Real time", daysPerSecond: 1 / 86400 },
  { label: "1 min / s", daysPerSecond: 1 / 1440 },
  { label: "1 hour / s", daysPerSecond: 1 / 24 },
  { label: "1 day / s", daysPerSecond: 1 },
  { label: "1 week / s", daysPerSecond: 7 },
  { label: "1 month / s", daysPerSecond: 30.44 },
  { label: "1 year / s", daysPerSecond: 365.25 },
];

export type TransitionPhase = "idle" | "out" | "in";
/** How many labels to draw: everything, only the main bodies, or none. */
export type LabelMode = "all" | "main" | "off";

const isPhone = typeof window !== "undefined" && window.matchMedia("(max-width: 767px), (max-height: 500px)").matches;

interface CosmosState {
  scale: ScaleId;
  previousScale: ScaleId | null;
  pendingScale: ScaleId | null;
  phase: TransitionPhase;
  selectedId: string | null;
  /** Body the camera tracks without opening its info card (e.g. the journey story). */
  followId: string | null;
  showLabels: boolean;
  labelMode: LabelMode;
  showOrbits: boolean;
  cinematic: boolean;
  paused: boolean;
  speedIndex: number;
  reverse: boolean;
  introDone: boolean;
  /** Bumped to ask the camera rig to fly back to the scale's home view. */
  homeNonce: number;
  /** Bumped to re-run the fly-to on the current selection. */
  focusNonce: number;
  /** Progress of a "scroll past the edge" scale change. */
  edgePush: { dir: 1 | -1; progress: number } | null;
  /** Where "My Sky" is seen from. */
  observer: ObserverPlace;
  tour: { active: boolean; step: number; playing: boolean };
  /** Earth uses NASA imagery instead of the procedural surface. */
  earthPhoto: boolean;
  /** One-shot hint for the next fly-to: look from the Sun or from Earth (eclipses). */
  focusFrom: "sun" | "earth" | null;
  /** Solar System drawn with true distances and sizes. */
  trueScale: boolean;
  sound: boolean;
  /** The "Solar System in Motion" story card is showing. */
  storyActive: boolean;
  photoMode: boolean;

  goToScale: (id: ScaleId) => void;
  stepScale: (dir: 1 | -1) => void;
  select: (id: string | null) => void;
  /** Fly to and keep tracking a body, without selecting it. */
  follow: (id: string | null) => void;
  /** All → main → off → all. */
  cycleLabels: () => void;
  cycleSelection: (dir: 1 | -1) => void;
  refocus: () => void;
  goHome: () => void;
  toggle: (key: "showLabels" | "showOrbits" | "cinematic" | "paused" | "reverse" | "earthPhoto" | "sound") => void;
  setSpeed: (index: number) => void;
  enter: () => void;
  /** Leave the intro straight into a given layer (the intro's cosmic-address lines). */
  enterAt: (id: ScaleId) => void;
  setEdgePush: (v: CosmosState["edgePush"]) => void;
  setObserver: (p: ObserverPlace) => void;
  startTour: () => void;
  endTour: () => void;
  tourStep: (step: number) => void;
  tourPlaying: (playing: boolean) => void;
  setPhotoMode: (v: boolean) => void;
  setTrueScale: (v: boolean) => void;
  /** Select any catalogue object, travelling to its scale first if needed. */
  flyTo: (id: string) => void;
}

const OUT_MS = 650;
const IN_MS = 1100;
let timers: number[] = [];

export const useCosmos = create<CosmosState>((set, get) => ({
  scale: "solar",
  previousScale: null,
  pendingScale: null,
  phase: "idle",
  selectedId: null,
  followId: null,
  showLabels: true,
  // Phones show only the main names by default; the label button cycles all / main / off.
  labelMode: isPhone ? "main" : "all",
  showOrbits: true,
  cinematic: true,
  paused: false,
  speedIndex: 3,
  reverse: false,
  introDone: false,
  homeNonce: 0,
  focusNonce: 0,
  edgePush: null,
  observer: PLACES[0],
  tour: { active: false, step: 0, playing: false },
  earthPhoto: true,
  focusFrom: null,
  trueScale: false,
  sound: false,
  storyActive: false,
  photoMode: false,

  goToScale: (id) => {
    const { scale, phase } = get();
    if (id === scale || phase !== "idle") return;
    timers.forEach(clearTimeout);
    set({ pendingScale: id, phase: "out", edgePush: null });
    timers = [
      window.setTimeout(() => {
        const from = get().scale;
        // Some layers read best at their own planet-clock speed: the sky turns once a day
        // (1 min/s); the galactic journey shows helices at 1 month/s. Restore 1 day/s after.
        const preferred: Partial<Record<ScaleId, number>> = { sky: 1, journey: 5 };
        const cur = get().speedIndex;
        const speed = preferred[id] ?? (preferred[from] !== undefined && cur === preferred[from] ? 3 : cur);
        set({ previousScale: from, scale: id, selectedId: null, followId: null, phase: "in", speedIndex: speed });
      }, OUT_MS),
      window.setTimeout(() => set({ phase: "idle", pendingScale: null }), OUT_MS + IN_MS),
    ];
  },
  stepScale: (dir) => {
    const next = SCALES[SCALE_BY_ID[get().scale].index + dir];
    if (next) get().goToScale(next.id);
  },
  select: (id) => set((st) => ({ selectedId: id, focusNonce: st.focusNonce + (id ? 1 : 0) })),
  follow: (id) => set((st) => ({ followId: id, selectedId: null, focusNonce: st.focusNonce + 1 })),
  cycleLabels: () =>
    set((st) => {
      const next: LabelMode = st.labelMode === "all" ? "main" : st.labelMode === "main" ? "off" : "all";
      return { labelMode: next, showLabels: next !== "off" };
    }),
  cycleSelection: (dir) => {
    const list = objectsForScale(get().scale);
    if (!list.length) return;
    const i = list.findIndex((o) => o.id === get().selectedId);
    const next = i === -1 ? (dir > 0 ? 0 : list.length - 1) : (i + dir + list.length) % list.length;
    get().select(list[next].id);
  },
  refocus: () => set((st) => ({ focusNonce: st.focusNonce + 1 })),
  goHome: () => set((st) => ({ selectedId: null, followId: null, homeNonce: st.homeNonce + 1 })),
  toggle: (key) =>
    set((st) => {
      if (key === "showLabels") return { showLabels: !st.showLabels, labelMode: st.showLabels ? "off" : isPhone ? "main" : "all" };
      return { [key]: !st[key] } as Partial<CosmosState>;
    }),
  setSpeed: (index) => set({ speedIndex: Math.max(0, Math.min(SPEEDS.length - 1, index)) }),
  enter: () => set({ introDone: true }),
  enterAt: (id) =>
    set((st) => {
      if (id === st.scale) return { introDone: true };
      const preferred: Partial<Record<ScaleId, number>> = { sky: 1, journey: 5 };
      return { introDone: true, previousScale: st.scale, scale: id, selectedId: null, followId: null, speedIndex: preferred[id] ?? st.speedIndex };
    }),
  setEdgePush: (edgePush) => set({ edgePush }),
  setObserver: (observer) => set({ observer }),
  startTour: () => set({ introDone: true, tour: { active: true, step: 0, playing: true } }),
  endTour: () => set((st) => ({ tour: { ...st.tour, active: false, playing: false } })),
  tourStep: (step) => set((st) => ({ tour: { ...st.tour, step } })),
  tourPlaying: (playing) => set((st) => ({ tour: { ...st.tour, playing } })),
  setPhotoMode: (photoMode) => set({ photoMode }),
  setTrueScale: (trueScale) => {
    viewMode.trueScale = trueScale;
    set({ trueScale, selectedId: null });
  },
  flyTo: (id) => {
    const obj = CATALOG_BY_ID[id];
    if (!obj) return;
    const st = get();
    if (st.scale === obj.scale && st.phase === "idle") return st.select(id);
    const go = () => {
      const s = get();
      if (s.phase !== "idle") return void window.setTimeout(go, 200);
      s.goToScale(obj.scale);
      const unsub = useCosmos.subscribe((n) => {
        if (n.scale === obj.scale && n.phase === "idle") {
          unsub();
          window.setTimeout(() => get().select(id), 250);
        }
      });
    };
    go();
  },
}));
