import { create } from "zustand";
import { useCosmos } from "./cosmos";

/** Favourite objects and recently viewed objects, kept on this device. */
const KEY = "nebulix.library";
type Lib = { favorites: string[]; recent: string[] };

function load(): Lib {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (v && Array.isArray(v.favorites) && Array.isArray(v.recent)) return { favorites: v.favorites.filter((x: unknown) => typeof x === "string"), recent: v.recent.filter((x: unknown) => typeof x === "string") };
  } catch {
    /* storage unavailable */
  }
  return { favorites: [], recent: [] };
}

function save(l: Lib) {
  try {
    localStorage.setItem(KEY, JSON.stringify(l));
  } catch {
    /* storage unavailable */
  }
}

export const useLibrary = create<Lib & { toggleFavorite: (id: string) => void; visit: (id: string) => void; clearRecent: () => void }>((set, get) => ({
  ...load(),
  toggleFavorite: (id) => {
    const f = get().favorites;
    const favorites = f.includes(id) ? f.filter((x) => x !== id) : [id, ...f].slice(0, 40);
    set({ favorites });
    save({ favorites, recent: get().recent });
  },
  visit: (id) => {
    const recent = [id, ...get().recent.filter((x) => x !== id)].slice(0, 8);
    set({ recent });
    save({ favorites: get().favorites, recent });
  },
  clearRecent: () => {
    set({ recent: [] });
    save({ favorites: get().favorites, recent: [] });
  },
}));

// Every object opened in an info card counts as viewed.
useCosmos.subscribe((s, prev) => {
  if (s.selectedId && s.selectedId !== prev.selectedId) useLibrary.getState().visit(s.selectedId);
});
