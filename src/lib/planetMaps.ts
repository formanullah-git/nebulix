import { DataTexture, LinearMipmapLinearFilter, RGBAFormat, SRGBColorSpace, TextureLoader, Color, type Texture } from "three";
import { QUALITY } from "./quality";

/**
 * Real global maps (see CREDITS.md): spacecraft-based maps from Solar System
 * Scope (CC BY 4.0) and NASA's LRO colour map of the Moon (public domain).
 * Venus shows its cloud tops, which is what the planet looks like from space.
 */
export const PLANET_MAPS: Record<string, { file: string; bump: boolean }> = {
  mercury: { file: "mercury", bump: true },
  venus: { file: "venus", bump: false },
  mars: { file: "mars", bump: true },
  jupiter: { file: "jupiter", bump: false },
  saturn: { file: "saturn", bump: false },
  uranus: { file: "uranus", bump: false },
  neptune: { file: "neptune", bump: false },
  moon: { file: "moon", bump: true },
};

const cache = new Map<string, Promise<Texture>>();
let anisotropy = 4;

export function setMapAnisotropy(n: number) {
  anisotropy = Math.min(8, n);
}

/** Phones get 1024×512 maps (a quarter of the memory), everything else 2048×1024. */
export function loadPlanetMap(file: string) {
  let p = cache.get(file);
  if (!p) {
    const size = QUALITY < 1 ? "1k" : "2k";
    p = new TextureLoader().loadAsync(`${import.meta.env.BASE_URL}textures/planets/${file}-${size}.jpg`).then((t) => {
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = anisotropy;
      t.minFilter = LinearMipmapLinearFilter;
      return t;
    });
    p.catch(() => cache.delete(file));
    cache.set(file, p);
  }
  return p;
}

let ringPromise: Promise<Texture> | null = null;
export function loadSaturnRingMap() {
  if (!ringPromise) {
    ringPromise = new TextureLoader().loadAsync(`${import.meta.env.BASE_URL}textures/planets/saturn-ring.png`).then((t) => {
      t.colorSpace = SRGBColorSpace;
      return t;
    });
    ringPromise.catch(() => (ringPromise = null));
  }
  return ringPromise;
}

/** One-pixel stand-in (the body's average colour) shown until the real map arrives. */
export function solidTexture(hex: string, alpha = 1) {
  const h = new Color(hex).getHex(); // sRGB bytes, as a JPEG map would hold them
  const data = new Uint8Array([(h >> 16) & 255, (h >> 8) & 255, h & 255, Math.round(alpha * 255)]);
  const t = new DataTexture(data, 1, 1, RGBAFormat);
  t.colorSpace = SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
