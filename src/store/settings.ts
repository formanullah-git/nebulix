import { create } from "zustand";

/** User preferences. Every field here is read by the renderer, camera or UI: nothing is decorative. */
export interface Settings {
  // Graphics
  quality: "auto" | "low" | "medium" | "high" | "ultra";
  rendering: "performance" | "balanced" | "quality";
  antialias: "auto" | "on" | "off";
  effects: "minimal" | "standard" | "cinematic";
  fps: "auto" | "30" | "60";
  // Visual
  starDensity: number; // 0.1 – 1
  nebula: number; // 0 – 1.5
  background: number; // 0.4 – 1.6 (star and Milky Way brightness)
  bloom: number; // 0 – 1.6
  constellations: boolean;
  atmosphere: boolean;
  // Camera
  autoRotate: boolean;
  cameraSpeed: number; // 0.4 – 2
  trackSelected: boolean;
  // Preferences
  intro: "full" | "short" | "off";
  motion: "system" | "reduced" | "full";
  highContrast: boolean;
}

export const DEFAULTS: Settings = {
  quality: "auto",
  rendering: "balanced",
  antialias: "auto",
  effects: "cinematic",
  fps: "auto",
  starDensity: 1,
  nebula: 1,
  background: 1,
  bloom: 1,
  constellations: true,
  atmosphere: true,
  autoRotate: true,
  cameraSpeed: 1,
  trackSelected: true,
  intro: "full",
  motion: "system",
  highContrast: false,
};

const KEY = "nebulix.settings";

function load(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw && typeof raw === "object") {
      const out = { ...DEFAULTS };
      for (const k of Object.keys(DEFAULTS) as (keyof Settings)[]) if (typeof raw[k] === typeof DEFAULTS[k]) (out as Record<string, unknown>)[k] = raw[k];
      return out;
    }
  } catch {
    /* storage unavailable or corrupt */
  }
  return { ...DEFAULTS };
}

interface SettingsStore extends Settings {
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  reset: () => void;
}

export const useSettings = create<SettingsStore>((set, get) => ({
  ...load(),
  set: (key, value) => {
    set({ [key]: value } as Partial<Settings>);
    save(get());
  },
  reset: () => {
    set({ ...DEFAULTS });
    save(get());
  },
}));

function save(s: Settings) {
  try {
    const out: Partial<Settings> = {};
    for (const k of Object.keys(DEFAULTS) as (keyof Settings)[]) (out as Record<string, unknown>)[k] = s[k];
    localStorage.setItem(KEY, JSON.stringify(out));
  } catch {
    /* storage unavailable */
  }
}

/**
 * Values the 3D scene reads every frame without re-rendering React
 * (kept in step with the store below).
 */
export const fx = {
  starDensity: 1,
  nebula: 1,
  background: 1,
};

function sync(s: Settings) {
  fx.starDensity = s.starDensity;
  fx.nebula = s.nebula;
  fx.background = s.background;
}
sync(useSettings.getState());
useSettings.subscribe(sync);

/** Whether animation should be reduced, from the user's choice or the system setting. */
export function reducedMotion() {
  const m = useSettings.getState().motion;
  if (m === "reduced") return true;
  if (m === "full") return false;
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

const QUALITY_DPR: Record<Settings["quality"], number> = { auto: 2, low: 1, medium: 1.5, high: 2, ultra: 2.5 };
const RENDER_FACTOR: Record<Settings["rendering"], number> = { performance: 0.75, balanced: 1, quality: 1 };

/** Highest pixel ratio the current graphics settings allow on this device. */
export function dprCap(s: Pick<Settings, "quality" | "rendering">, deviceDpr: number, smallDevice: boolean) {
  const base = s.quality === "auto" ? Math.min(deviceDpr, smallDevice ? 1.5 : 2) : Math.min(deviceDpr, QUALITY_DPR[s.quality]);
  return Math.max(0.75, Math.round(base * RENDER_FACTOR[s.rendering] * 4) / 4);
}
