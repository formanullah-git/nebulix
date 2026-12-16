import { displayRadius, kmToUnitsTrue, viewMode, type OrbitalElements } from "@/lib/astro";

export type Surface =
  | {
      type: "rocky";
      colors: [string, string, string];
      craters: number;
      maria?: number;
      polar?: number;
      seed: number;
    }
  | { type: "earth"; seed: number }
  | { type: "cloudy"; colors: [string, string, string]; swirl: number; seed: number }
  | {
      type: "gas";
      colors: [string, string, string, string];
      bands: number;
      turbulence: number;
      seed: number;
      spot?: { lat: number; lon: number; size: number; color: string; strength: number };
    };

export interface RingDef {
  inner: number; // × planet radius
  outer: number;
  style: "saturn" | "uranus";
  colors: [string, string];
  /** Real radial brightness/opacity profile (Saturn). Spans inner → outer. */
  map?: boolean;
}

export interface MoonDef {
  id: string;
  name: string;
  radiusKm: number;
  /** Display orbit radius (world units, from planet centre); true radius in km. */
  orbit: number;
  orbitKm: number;
  periodDays: number;
  phase: number;
  inclination: number; // degrees
  surface: Surface;
}

export interface PlanetDef {
  id: string;
  name: string;
  radiusKm: number;
  radius: number; // display radius
  elements: OrbitalElements;
  rotationHours: number; // sidereal, negative = retrograde
  tilt: number; // degrees
  surface: Surface;
  atmosphere?: { color: string; strength: number; thickness: number };
  rings?: RingDef;
  moons?: MoonDef[];
  orbitColor: string;
}

const el = (
  a: number,
  e: number,
  i: number,
  L: number,
  peri: number,
  node: number,
  ra: number,
  re: number,
  ri: number,
  rL: number,
  rperi: number,
  rnode: number,
): OrbitalElements => ({
  a,
  e,
  i,
  L,
  peri,
  node,
  rates: { a: ra, e: re, i: ri, L: rL, peri: rperi, node: rnode },
});

const moonR = (km: number) => Math.max(0.12, displayRadius(km) * 0.85);

export const PLANETS: PlanetDef[] = [
  {
    id: "mercury",
    name: "Mercury",
    radiusKm: 2439.7,
    radius: displayRadius(2439.7),
    elements: el(0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081),
    rotationHours: 1407.6,
    tilt: 0.03,
    surface: { type: "rocky", colors: ["#6e6a66", "#a7a29c", "#4f4b48"], craters: 0.55, maria: 0.25, seed: 11 },
    orbitColor: "#b9b3ab",
  },
  {
    id: "venus",
    name: "Venus",
    radiusKm: 6051.8,
    radius: displayRadius(6051.8),
    elements: el(0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418),
    rotationHours: -5832.5,
    tilt: 177.4,
    surface: { type: "cloudy", colors: ["#c99a55", "#ecd3a0", "#fff1cf"], swirl: 1.6, seed: 23 },
    atmosphere: { color: "#ffd9a0", strength: 0.9, thickness: 1.06 },
    orbitColor: "#e8c98f",
  },
  {
    id: "earth",
    name: "Earth",
    radiusKm: 6371,
    radius: displayRadius(6371),
    elements: el(1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0),
    rotationHours: 23.934,
    tilt: 23.44,
    surface: { type: "earth", seed: 7 },
    atmosphere: { color: "#5fa4ff", strength: 1.25, thickness: 1.075 },
    orbitColor: "#7fb2ff",
    moons: [
      {
        id: "moon",
        name: "Moon",
        radiusKm: 1737.4,
        orbit: 1.55,
        orbitKm: 384400,
        periodDays: 27.3217,
        phase: 2.1,
        inclination: 5.14,
        surface: { type: "rocky", colors: ["#77746f", "#b4b0a8", "#3e3c3a"], craters: 0.45, maria: 0.75, seed: 31 },
      },
    ],
  },
  {
    id: "mars",
    name: "Mars",
    radiusKm: 3389.5,
    radius: displayRadius(3389.5),
    elements: el(1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343),
    rotationHours: 24.623,
    tilt: 25.19,
    surface: { type: "rocky", colors: ["#8a3b1c", "#c9693a", "#4a2214"], craters: 0.18, maria: 0.6, polar: 0.86, seed: 41 },
    atmosphere: { color: "#ff9b6a", strength: 0.45, thickness: 1.04 },
    orbitColor: "#ff8a5c",
  },
  {
    id: "jupiter",
    name: "Jupiter",
    radiusKm: 69911,
    radius: displayRadius(69911),
    elements: el(5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106),
    rotationHours: 9.925,
    tilt: 3.13,
    surface: {
      type: "gas",
      colors: ["#9c6b44", "#ead9bd", "#c8925e", "#7f6a5a"],
      bands: 9.5,
      turbulence: 0.5,
      seed: 53,
      spot: { lat: -0.39, lon: 1.2, size: 0.15, color: "#c2552e", strength: 0.9 },
    },
    atmosphere: { color: "#f3d6b0", strength: 0.35, thickness: 1.03 },
    orbitColor: "#e0b98d",
    moons: [
      { id: "io", name: "Io", radiusKm: 1821.6, orbit: 3.15, orbitKm: 421700, periodDays: 1.769, phase: 0.3, inclination: 3.1, surface: { type: "rocky", colors: ["#c9a43a", "#f1e07a", "#8e4a1c"], craters: 0, maria: 0.8, seed: 61 } },
      { id: "europa", name: "Europa", radiusKm: 1560.8, orbit: 3.85, orbitKm: 671034, periodDays: 3.551, phase: 2.0, inclination: 3.1, surface: { type: "rocky", colors: ["#b8a58c", "#efe6d6", "#8c6a4c"], craters: 0.02, maria: 0.35, seed: 67 } },
      { id: "ganymede", name: "Ganymede", radiusKm: 2634.1, orbit: 4.75, orbitKm: 1070412, periodDays: 7.155, phase: 4.1, inclination: 3.1, surface: { type: "rocky", colors: ["#6f6658", "#b2a796", "#4b4339"], craters: 0.3, maria: 0.55, seed: 71 } },
      { id: "callisto", name: "Callisto", radiusKm: 2410.3, orbit: 5.8, orbitKm: 1882709, periodDays: 16.689, phase: 5.3, inclination: 3.1, surface: { type: "rocky", colors: ["#3f3a33", "#6e665a", "#2a2622"], craters: 0.7, maria: 0.2, seed: 73 } },
    ],
  },
  {
    id: "saturn",
    name: "Saturn",
    radiusKm: 58232,
    radius: displayRadius(58232),
    elements: el(9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794),
    rotationHours: 10.656,
    tilt: 26.73,
    surface: { type: "gas", colors: ["#b8935c", "#ecdcb0", "#d1b27a", "#8d8a7c"], bands: 6.5, turbulence: 0.25, seed: 79 },
    atmosphere: { color: "#f4e2b8", strength: 0.3, thickness: 1.03 },
    // C ring (1.24 R) out to the F ring (~2.42 R), matching the real ring map.
    rings: { inner: 1.24, outer: 2.42, style: "saturn", colors: ["#c9b18d", "#efe0c2"], map: true },
    orbitColor: "#e8d3a2",
    moons: [
      { id: "titan", name: "Titan", radiusKm: 2574.7, orbit: 5.4, orbitKm: 1221870, periodDays: 15.945, phase: 1.4, inclination: 0, surface: { type: "cloudy", colors: ["#a8661f", "#d99a45", "#f0c27a"], swirl: 0.6, seed: 83 } },
    ],
  },
  {
    id: "uranus",
    name: "Uranus",
    radiusKm: 25362,
    radius: displayRadius(25362),
    elements: el(19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589),
    rotationHours: -17.24,
    tilt: 97.77,
    surface: { type: "gas", colors: ["#9fd8e0", "#c8f0f2", "#b0e4ea", "#a7d3dc"], bands: 4, turbulence: 0.08, seed: 89 },
    atmosphere: { color: "#aef4ff", strength: 0.55, thickness: 1.04 },
    rings: { inner: 1.6, outer: 2.05, style: "uranus", colors: ["#5e6670", "#9aa3ad"] },
    orbitColor: "#9fe3ea",
  },
  {
    id: "neptune",
    name: "Neptune",
    radiusKm: 24622,
    radius: displayRadius(24622),
    elements: el(30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664),
    rotationHours: 16.11,
    tilt: 28.32,
    surface: {
      type: "gas",
      colors: ["#2f5bd3", "#4f83ee", "#8fb5ff", "#2a4aa8"],
      bands: 5,
      turbulence: 0.22,
      seed: 97,
      spot: { lat: -0.35, lon: 2.4, size: 0.12, color: "#1a2f80", strength: 0.75 },
    },
    atmosphere: { color: "#6f9dff", strength: 0.65, thickness: 1.04 },
    orbitColor: "#7d9fff",
  },
  {
    id: "pluto",
    name: "Pluto",
    radiusKm: 1188.3,
    radius: displayRadius(1188.3),
    elements: el(39.48211675, 0.2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684, -0.00031596, 0.0000517, 0.00004818, 145.20780515, -0.04062942, -0.01183482),
    rotationHours: -153.29,
    tilt: 122.53,
    surface: { type: "rocky", colors: ["#8c6e58", "#e3d3bf", "#5a3d2c"], craters: 0.1, maria: 0.7, seed: 101 },
    orbitColor: "#b49c88",
  },
];

export const moonRadius = (km: number) => (viewMode.trueScale ? kmToUnitsTrue(km) : moonR(km));

// Radii depend on the display mode, so expose them as live getters.
for (const p of PLANETS) {
  Object.defineProperty(p, "radius", { get: () => displayRadius(p.radiusKm), enumerable: true });
}

export const sunRadius = () => (viewMode.trueScale ? kmToUnitsTrue(696340) : SUN_RADIUS);

export const SUN_RADIUS = 5;
