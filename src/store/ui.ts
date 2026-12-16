import { create } from "zustand";

export type ControlTab = "camera" | "visual" | "simulation" | "graphics" | "preferences";
export type Overlay = "search" | "help" | "credits";

/**
 * Every floating surface (dropdown menus, Control Center, Compare/Measure,
 * search, help, credits) is opened through this store, and opening one closes
 * the others. Only one transient surface can therefore be on screen at a time,
 * whichever component asked for it.
 */
interface UiState {
  controlOpen: boolean;
  tab: ControlTab;
  /** Open dropdown (menu id), or null. */
  menu: string | null;
  /** Modal overlay (search, help, credits), or null. */
  overlay: Overlay | null;
  /** A scene is still downloading. */
  loading: boolean;
  /** Compare-and-measure panel: which tab, and the two chosen bodies. */
  tools: null | "compare" | "measure";
  toolA: string;
  toolB: string;
  /** Collapsed Control Center sections (by id). */
  collapsed: Record<string, boolean>;
  /** Left information card: compact or expanded. */
  infoExpanded: boolean;
  openTools: (tab: "compare" | "measure", a?: string, b?: string) => void;
  closeTools: () => void;
  setTool: (which: "a" | "b", id: string) => void;
  openControl: (tab?: ControlTab) => void;
  closeControl: () => void;
  setTab: (t: ControlTab) => void;
  setMenu: (m: string | null) => void;
  openOverlay: (o: Overlay) => void;
  closeOverlay: () => void;
  toggleSection: (id: string) => void;
  setInfoExpanded: (v: boolean) => void;
  /** Closes the top-most open surface; returns false when nothing was open. */
  closeTop: () => boolean;
}

const NONE = { menu: null, controlOpen: false, tools: null, overlay: null } as const;

export const useUi = create<UiState>((set, get) => ({
  controlOpen: false,
  tab: "camera",
  menu: null,
  overlay: null,
  loading: false,
  tools: null,
  toolA: "jupiter",
  toolB: "earth",
  collapsed: {},
  infoExpanded: false,
  openTools: (tab, a, b) => set((s) => ({ ...NONE, tools: tab, toolA: a ?? s.toolA, toolB: b ?? s.toolB })),
  closeTools: () => set({ tools: null }),
  setTool: (which, id) => set(which === "a" ? { toolA: id } : { toolB: id }),
  openControl: (tab) => set((s) => ({ ...NONE, controlOpen: true, tab: tab ?? s.tab })),
  closeControl: () => set({ controlOpen: false }),
  setTab: (tab) => set({ tab }),
  setMenu: (menu) => set(menu ? { ...NONE, menu } : { menu: null }),
  openOverlay: (overlay) => set({ ...NONE, overlay }),
  closeOverlay: () => set({ overlay: null }),
  toggleSection: (id) => set((s) => ({ collapsed: { ...s.collapsed, [id]: !s.collapsed[id] } })),
  setInfoExpanded: (infoExpanded) => set({ infoExpanded }),
  closeTop: () => {
    const s = get();
    if (s.overlay) set({ overlay: null });
    else if (s.menu) set({ menu: null });
    else if (s.tools) set({ tools: null });
    else if (s.controlOpen) set({ controlOpen: false });
    else return false;
    return true;
  },
}));
