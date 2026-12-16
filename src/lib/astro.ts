import { Vector3 } from "three";

export const J2000 = 2451545.0;
const DEG = Math.PI / 180;

export const dateToJD = (d: Date) => d.getTime() / 86400000 + 2440587.5;
export const jdToDate = (jd: number) => new Date((jd - 2440587.5) * 86400000);

/**
 * Keplerian elements + rates per Julian century (JPL "Approximate Positions of
 * the Planets", E.M. Standish). Angles in degrees, distances in AU.
 */
export interface OrbitalElements {
  a: number;
  e: number;
  i: number;
  L: number;
  peri: number; // longitude of perihelion ϖ
  node: number; // longitude of ascending node Ω
  rates: { a: number; e: number; i: number; L: number; peri: number; node: number };
}

interface ResolvedElements {
  a: number;
  e: number;
  i: number;
  w: number; // argument of perihelion (rad)
  node: number; // rad
  M: number; // mean anomaly (rad, 0..2π)
}

const TAU = Math.PI * 2;
const wrap = (x: number) => ((x % TAU) + TAU) % TAU;

export function resolveElements(el: OrbitalElements, jd: number): ResolvedElements {
  const T = (jd - J2000) / 36525;
  const a = el.a + el.rates.a * T;
  const e = el.e + el.rates.e * T;
  const i = (el.i + el.rates.i * T) * DEG;
  const L = (el.L + el.rates.L * T) * DEG;
  const peri = (el.peri + el.rates.peri * T) * DEG;
  const node = (el.node + el.rates.node * T) * DEG;
  return { a, e, i, w: peri - node, node, M: wrap(L - peri) };
}

export function solveKepler(M: number, e: number) {
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 8; k++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-9) break;
  }
  return E;
}

/** Ecliptic (x, y, z) → three.js world (y-up, ecliptic plane = XZ). */
function eclToWorld(x: number, y: number, z: number, out: Vector3) {
  return out.set(x, z, -y);
}

function positionFromAnomaly(r: ResolvedElements, E: number, out: Vector3) {
  const xp = r.a * (Math.cos(E) - r.e);
  const yp = r.a * Math.sqrt(1 - r.e * r.e) * Math.sin(E);
  const cw = Math.cos(r.w),
    sw = Math.sin(r.w);
  const cO = Math.cos(r.node),
    sO = Math.sin(r.node);
  const cI = Math.cos(r.i),
    sI = Math.sin(r.i);
  const x = (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp;
  const y = (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp;
  const z = sw * sI * xp + cw * sI * yp;
  return eclToWorld(x, y, z, out);
}

/** Heliocentric position in AU (world axes). */
export function heliocentric(el: OrbitalElements, jd: number, out: Vector3) {
  const r = resolveElements(el, jd);
  return positionFromAnomaly(r, solveKepler(r.M, r.e), out);
}

export function meanAnomaly(el: OrbitalElements, jd: number) {
  return resolveElements(el, jd).M;
}

/**
 * Solar System display mode. In the default view the real system, which spans
 * ~10,000× from the Sun's radius to Neptune, is compressed with a power law so
 * every orbit stays readable. "True scale" uses one linear scale for both
 * distances and sizes.
 */
export const viewMode = { trueScale: false };
export const UNITS_PER_AU_TRUE = 40;
const KM_PER_AU = 149597870.7;

export const compressAU = (au: number) => (viewMode.trueScale ? au * UNITS_PER_AU_TRUE : 11 * Math.pow(au, 0.6) + 7);
export const kmToUnitsTrue = (km: number) => (km / KM_PER_AU) * UNITS_PER_AU_TRUE;

export function toDisplay(au: Vector3, out: Vector3) {
  const d = au.length();
  if (d === 0) return out.set(0, 0, 0);
  return out.copy(au).multiplyScalar(compressAU(d) / d);
}

/**
 * Display-space points around an orbit, sampled evenly in eccentric anomaly
 * (dense near perihelion, so comet orbits stay smooth). Each point carries
 * its mean-anomaly phase for the trailing-glow shader.
 */
export function orbitPath(el: OrbitalElements, jd: number, segments = 360) {
  const r = resolveElements(el, jd);
  const positions = new Float32Array(segments * 3);
  const phases = new Float32Array(segments);
  const v = new Vector3();
  for (let k = 0; k < segments; k++) {
    const E = (k / segments) * TAU;
    positionFromAnomaly(r, E, v);
    toDisplay(v, v);
    positions.set([v.x, v.y, v.z], k * 3);
    phases[k] = wrap(E - r.e * Math.sin(E)) / TAU;
  }
  return { positions, phases };
}

/** Display radius for a body of a given radius in km (sqrt-compressed, or true). */
export const displayRadius = (km: number) => (viewMode.trueScale ? kmToUnitsTrue(km) : Math.max(0.16, 0.62 * Math.sqrt(km / 6371)));

/** Distance of a moon from its planet: compressed value, or true orbit radius. */
export const moonDistance = (display: number, km: number) => (viewMode.trueScale ? kmToUnitsTrue(km) : display);
