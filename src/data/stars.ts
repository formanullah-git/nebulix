/** Nearby stars (J2000 RA/Dec in degrees, distance in light-years, luminosity in L☉). */
export interface NearbyStar {
  id: string;
  name: string;
  ra: number;
  dec: number;
  ly: number;
  spectral: string;
  lum: number;
  /** Confirmed (or noted candidate) exoplanets. */
  planets?: string[];
}

export const LY_SCALE = 2.4; // world units per light-year in the neighbourhood view

export const NEARBY_STARS: NearbyStar[] = [
  { id: "alpha-centauri", name: "Alpha Centauri A & B", ra: 219.9, dec: -60.83, ly: 4.37, spectral: "G2V + K1V", lum: 2.0 },
  { id: "proxima", name: "Proxima Centauri", ra: 217.43, dec: -62.68, ly: 4.24, spectral: "M5.5Ve", lum: 0.0017, planets: ["Proxima b", "Proxima d"] },
  { id: "barnard", name: "Barnard's Star", ra: 269.45, dec: 4.69, ly: 5.96, spectral: "M4V", lum: 0.0035, planets: ["b", "c", "d", "e"] },
  { id: "wolf-359", name: "Wolf 359", ra: 164.12, dec: 7.01, ly: 7.86, spectral: "M6V", lum: 0.001 },
  { id: "lalande-21185", name: "Lalande 21185", ra: 165.83, dec: 35.97, ly: 8.31, spectral: "M2V", lum: 0.02, planets: ["b", "c"] },
  { id: "sirius", name: "Sirius", ra: 101.29, dec: -16.72, ly: 8.6, spectral: "A1V + DA2", lum: 25.4 },
  { id: "uv-ceti", name: "Luyten 726-8", ra: 24.76, dec: -17.95, ly: 8.73, spectral: "M5.5V", lum: 0.0006 },
  { id: "ross-154", name: "Ross 154", ra: 282.45, dec: -23.84, ly: 9.7, spectral: "M3.5V", lum: 0.0038 },
  { id: "epsilon-eridani", name: "Epsilon Eridani", ra: 53.23, dec: -9.46, ly: 10.47, spectral: "K2V", lum: 0.34, planets: ["Ægir (b)"] },
  { id: "lacaille-9352", name: "Lacaille 9352", ra: 346.47, dec: -35.85, ly: 10.72, spectral: "M0.5V", lum: 0.033, planets: ["b", "c"] },
  { id: "ross-128", name: "Ross 128", ra: 176.94, dec: 0.8, ly: 11.01, spectral: "M4V", lum: 0.0036, planets: ["b"] },
  { id: "61-cygni", name: "61 Cygni", ra: 316.73, dec: 38.75, ly: 11.4, spectral: "K5V + K7V", lum: 0.24 },
  { id: "procyon", name: "Procyon", ra: 114.83, dec: 5.22, ly: 11.46, spectral: "F5IV-V", lum: 6.93 },
  { id: "epsilon-indi", name: "Epsilon Indi", ra: 330.84, dec: -56.79, ly: 11.87, spectral: "K5V", lum: 0.22, planets: ["Ab (imaged by JWST)"] },
  { id: "tau-ceti", name: "Tau Ceti", ra: 26.02, dec: -15.94, ly: 11.91, spectral: "G8V", lum: 0.52, planets: ["e?", "f?", "g?", "h?"] },
  { id: "teegarden", name: "Teegarden's Star", ra: 43.25, dec: 16.88, ly: 12.5, spectral: "M7V", lum: 0.0007, planets: ["b", "c", "d"] },
  { id: "kapteyn", name: "Kapteyn's Star", ra: 77.92, dec: -45.02, ly: 12.83, spectral: "sdM1", lum: 0.012 },
  { id: "altair", name: "Altair", ra: 297.7, dec: 8.87, ly: 16.73, spectral: "A7V", lum: 10.6 },
  { id: "vega", name: "Vega", ra: 279.23, dec: 38.78, ly: 25.04, spectral: "A0V", lum: 40.1 },
  { id: "fomalhaut", name: "Fomalhaut", ra: 344.41, dec: -29.62, ly: 25.13, spectral: "A3V", lum: 16.6 },
  { id: "pollux", name: "Pollux", ra: 116.33, dec: 28.03, ly: 33.78, spectral: "K0III", lum: 32.7, planets: ["Thestias (b)"] },
  { id: "trappist-1", name: "TRAPPIST-1", ra: 346.62, dec: -5.04, ly: 40.66, spectral: "M8V", lum: 0.00055, planets: ["b", "c", "d", "e", "f", "g", "h"] },
  { id: "arcturus", name: "Arcturus", ra: 213.92, dec: 19.18, ly: 36.7, spectral: "K1.5III", lum: 170 },
];

const CLASS_COLORS: Record<string, string> = {
  O: "#9bb0ff",
  B: "#aabfff",
  A: "#cad8ff",
  F: "#f6f4ff",
  G: "#fff1dc",
  K: "#ffcf96",
  M: "#ffad66",
};

export function spectralColor(spectral: string) {
  const c = spectral.replace(/^sd/, "")[0];
  return CLASS_COLORS[c] ?? "#ffffff";
}

/** Visual size grows with the log of luminosity. */
export const starSize = (lum: number) => 0.5 + 0.55 * Math.log10(1 + lum * 30);
