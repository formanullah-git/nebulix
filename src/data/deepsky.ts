import { Vector3 } from "three";
import { equatorial, galactic } from "@/lib/coords";
import type { GalaxyParams } from "@/lib/galaxy";
import { q } from "@/lib/quality";

// ── Milky Way ───────────────────────────────────────────────────────────────
export const MW_RADIUS = 60; // world units ≙ 50,000 ly
export const LY_PER_UNIT_MW = 50000 / MW_RADIUS;
export const SUN_GALACTIC_RADIUS = 26000 / LY_PER_UNIT_MW;
/** The Sun sits on the −X axis; +X points from the Sun to the Galactic Centre. */
export const SUN_POSITION_MW = new Vector3(-SUN_GALACTIC_RADIUS, 0.25, 0);

const MW_PITCH = 13;
const MW_BAR = 0.2;
const sunTheta = Math.PI;
const tanP = Math.tan((MW_PITCH * Math.PI) / 180);
const r0 = MW_BAR * MW_RADIUS;
/** Phase chosen so the Sun lands between two arms, on the Orion Spur. */
const MW_PHASE =
  sunTheta + Math.PI / 4 - Math.log(SUN_GALACTIC_RADIUS / r0) / tanP;

export const MILKY_WAY_PARAMS: GalaxyParams = {
  seed: 1977,
  count: q(150000),
  radius: MW_RADIUS,
  type: "spiral",
  arms: 4,
  // Perseus (major), Outer/Norma (minor), Scutum–Centaurus (major), Sagittarius (minor)
  armWeights: [1, 0.55, 1, 0.55],
  pitch: MW_PITCH,
  armWidth: 0.2,
  armPhase: MW_PHASE,
  bar: MW_BAR,
  bulge: 0.12,
  thickness: 0.016,
  dust: 0.09,
  spur: {
    x: SUN_POSITION_MW.x,
    z: SUN_POSITION_MW.z,
    angle: Math.PI / 2 - (MW_PITCH * Math.PI) / 180,
    length: 6,
    count: q(1400),
  },
  colors: { core: "#ffd29a", arm: "#9fc0ff", disk: "#ffe9d2", hii: "#ff5f9a", dust: "#140c07" },
  brightness: 0.75,
  starSize: 0.0055,
};

export const MW_ARM_LABELS: { name: string; arm: number; r: number }[] = [
  { name: "Perseus Arm", arm: 0, r: 0.78 },
  { name: "Scutum–Centaurus Arm", arm: 2, r: 0.62 },
  { name: "Sagittarius Arm", arm: 3, r: 0.4 },
  { name: "Outer Arm", arm: 1, r: 0.92 },
];

/** Landmark positions: Sun + direction (galactic l, b) × distance. */
const fromSun = (l: number, b: number, ly: number) =>
  SUN_POSITION_MW.clone().add(galactic(l, b, ly / LY_PER_UNIT_MW));

export interface Landmark {
  id: string;
  name: string;
  position: Vector3;
  color: string;
  size: number;
  kind: "nebula" | "cluster" | "core" | "sun" | "remnant";
}

export const MW_LANDMARKS: Landmark[] = [
  { id: "sgr-a", name: "Sagittarius A*", position: new Vector3(0, 0, 0), color: "#ffcf8a", size: 3, kind: "core" },
  { id: "sun-mw", name: "Sun · You are here", position: SUN_POSITION_MW.clone(), color: "#fff2c4", size: 1.2, kind: "sun" },
  { id: "orion-nebula", name: "Orion Nebula", position: fromSun(209, -19.4, 1344), color: "#ff6f8e", size: 1.6, kind: "nebula" },
  { id: "carina-nebula", name: "Carina Nebula", position: fromSun(287.6, -0.6, 8500), color: "#ff8a5c", size: 2.6, kind: "nebula" },
  { id: "eagle-nebula", name: "Eagle Nebula", position: fromSun(17.0, 0.8, 5700), color: "#7fe3c2", size: 2.0, kind: "nebula" },
  { id: "crab-nebula", name: "Crab Nebula", position: fromSun(184.6, -5.8, 6500), color: "#9fc6ff", size: 1.4, kind: "remnant" },
  { id: "omega-centauri", name: "Omega Centauri", position: fromSun(309.1, 15.0, 17090), color: "#ffe2b0", size: 1.6, kind: "cluster" },
];

// ── Local Group ─────────────────────────────────────────────────────────────
export const UNITS_PER_MLY = 30;
const lg = (l: number, b: number, mly: number) => galactic(l, b, mly * UNITS_PER_MLY);

export interface LocalGalaxy {
  id: string;
  name: string;
  position: Vector3;
  rotation: [number, number, number];
  params: GalaxyParams;
  glow: string;
  labelOffset: number;
  /** Hide the label beyond this camera distance to avoid clutter. */
  labelRange?: number;
}

const ell = (seed: number, count: number, radius: number, axes: [number, number] = [0.75, 0.9]): GalaxyParams => ({
  seed,
  count: q(count),
  radius,
  type: "elliptical",
  axes,
  colors: { core: "#ffe3b8", disk: "#ffd9b0" },
  brightness: 0.85,
});

const m31Pos = lg(121.17, -21.57, 2.54);

export const LOCAL_GALAXIES: LocalGalaxy[] = [
  {
    id: "milky-way-lg",
    name: "Milky Way",
    position: new Vector3(0, 0, 0),
    rotation: [0, 0, 0],
    params: { ...MILKY_WAY_PARAMS, count: q(40000), radius: 1.5, dust: 0.08, spur: undefined, brightness: 0.9, starSize: 0.011 },
    glow: "#ffd9a0",
    labelOffset: 1.8,
  },
  {
    id: "andromeda",
    name: "Andromeda (M31)",
    position: m31Pos,
    rotation: [1.05, 0.4, 0.55],
    params: {
      seed: 31,
      count: q(70000),
      radius: 3.3,
      type: "spiral",
      arms: 2,
      pitch: 9,
      armWidth: 0.32,
      bulge: 0.2,
      thickness: 0.02,
      dust: 0.12,
      colors: { core: "#ffd9a6", arm: "#b4cbff", disk: "#ffe8d0", hii: "#ff7aa8" },
      brightness: 0.85,
    },
    glow: "#ffdcae",
    labelOffset: 3.6,
  },
  {
    id: "triangulum",
    name: "Triangulum (M33)",
    position: lg(133.61, -31.33, 2.73),
    rotation: [0.6, 1.1, -0.3],
    params: {
      seed: 33,
      count: q(22000),
      radius: 0.95,
      type: "spiral",
      arms: 4,
      pitch: 20,
      armWidth: 0.36,
      bulge: 0.05,
      flocculence: 0.35,
      thickness: 0.025,
      colors: { core: "#ffe0b8", arm: "#a5c4ff", disk: "#e6ecff", hii: "#ff6aa0" },
      brightness: 1.05,
    },
    glow: "#cfe0ff",
    labelOffset: 1.2,
  },
  {
    id: "lmc",
    name: "Large Magellanic Cloud",
    position: lg(280.47, -32.89, 0.163),
    rotation: [0.7, 0, 0.4],
    params: { seed: 51, count: q(9000), radius: 0.45, type: "irregular", bar: 0.45, thickness: 0.08, colors: { arm: "#bcd0ff", disk: "#f5ecff", hii: "#ff6f9c" }, brightness: 1.1 },
    glow: "#d7e2ff",
    labelOffset: 0.6,
    labelRange: 70,
  },
  {
    id: "smc",
    name: "Small Magellanic Cloud",
    position: lg(302.8, -44.3, 0.2),
    rotation: [0.3, 0.8, 0.2],
    params: { seed: 52, count: q(5000), radius: 0.26, type: "irregular", thickness: 0.15, colors: { arm: "#c4d4ff", disk: "#f5ecff", hii: "#ff6f9c" }, brightness: 1.1 },
    glow: "#d7e2ff",
    labelOffset: 0.4,
    labelRange: 70,
  },
  { id: "m32", name: "M32", position: m31Pos.clone().add(new Vector3(0.9, -1.4, 0.6)), rotation: [0, 0, 0], params: ell(321, 2500, 0.22), glow: "#ffe0b0", labelOffset: 0.35, labelRange: 60 },
  { id: "m110", name: "M110", position: m31Pos.clone().add(new Vector3(-1.6, 2.2, -0.8)), rotation: [0.3, 0.2, 0.5], params: ell(110, 3000, 0.35, [0.55, 0.85]), glow: "#ffe0b0", labelOffset: 0.45, labelRange: 60 },
  { id: "sagittarius-dsph", name: "Sagittarius Dwarf", position: lg(5.6, -14.2, 0.07), rotation: [0.2, 0, 1.1], params: ell(7, 1500, 0.22, [0.35, 0.6]), glow: "#ffe0b0", labelOffset: 0.3, labelRange: 70 },
  { id: "fornax", name: "Fornax Dwarf", position: lg(237.1, -65.7, 0.46), rotation: [0, 0, 0], params: ell(8, 1300, 0.18), glow: "#ffe0b0", labelOffset: 0.3, labelRange: 70 },
  { id: "sculptor", name: "Sculptor Dwarf", position: lg(287.5, -83.2, 0.29), rotation: [0, 0, 0], params: ell(9, 1000, 0.14), glow: "#ffe0b0", labelOffset: 0.25, labelRange: 70 },
  { id: "leo-i", name: "Leo I", position: lg(226, 49.1, 0.82), rotation: [0, 0, 0], params: ell(10, 1000, 0.14), glow: "#ffe0b0", labelOffset: 0.25, labelRange: 70 },
  { id: "ngc-6822", name: "Barnard's Galaxy", position: lg(25.3, -18.4, 1.6), rotation: [0.4, 0.2, 0], params: { seed: 6822, count: q(3500), radius: 0.35, type: "irregular", bar: 0.4, thickness: 0.1, brightness: 1.1 }, glow: "#d7e2ff", labelOffset: 0.4 },
  { id: "ic-1613", name: "IC 1613", position: lg(129.7, -60.6, 2.4), rotation: [0, 0, 0], params: { seed: 1613, count: q(3000), radius: 0.4, type: "irregular", thickness: 0.12, brightness: 1 }, glow: "#d7e2ff", labelOffset: 0.4 },
  { id: "wlm", name: "Wolf–Lundmark–Melotte", position: lg(75.9, -73.6, 3.0), rotation: [0.8, 0, 0.3], params: { seed: 2020, count: q(2500), radius: 0.35, type: "irregular", bar: 0.6, thickness: 0.1, brightness: 1 }, glow: "#d7e2ff", labelOffset: 0.4 },
];

// ── Observable Universe ─────────────────────────────────────────────────────
export const UNIVERSE_RADIUS = 140; // ≙ 46.5 billion ly (CMB)
export const WEB_RADIUS = 126;
/** Square-root radial compression so both nearby superclusters and the CMB fit. */
export const universeR = (gly: number) => UNIVERSE_RADIUS * Math.sqrt(gly / 46.5);
const u = (ra: number, dec: number, gly: number) => equatorial(ra, dec, universeR(gly));

export interface Structure {
  id: string;
  name: string;
  position: Vector3;
  color: string;
}

export const STRUCTURES: Structure[] = [
  { id: "laniakea", name: "Laniakea · You are here", position: new Vector3(0, 0, 0), color: "#ffe6b8" },
  { id: "perseus-pisces", name: "Perseus–Pisces", position: u(45, 40, 0.25), color: "#bcd2ff" },
  { id: "coma", name: "Coma Supercluster", position: u(195, 28, 0.32), color: "#bcd2ff" },
  { id: "shapley", name: "Shapley Supercluster", position: u(201, -31, 0.65), color: "#ffd2a8" },
  { id: "bootes-void", name: "Boötes Void", position: u(222, 46, 0.7), color: "#6c7aa8" },
  { id: "sloan-great-wall", name: "Sloan Great Wall", position: u(190, 2, 1.0), color: "#bcd2ff" },
  { id: "hercules-wall", name: "Hercules–Corona Borealis Great Wall", position: u(240, 27, 10), color: "#ffb48a" },
  { id: "jades-z14", name: "JADES-GS-z14-0", position: u(53.08, -27.89, 33.6), color: "#ff7a52" },
  { id: "cmb", name: "Cosmic Microwave Background", position: u(0, 60, 46.5), color: "#ffb36b" },
];

export const BOOTES_VOID = { center: u(222, 46, 0.7), radius: universeR(0.7) * 0.35 };
