import { Vector3 } from "three";

const DEG = Math.PI / 180;

/** Equatorial (RA/Dec, degrees) → world, celestial north = +Y. */
export function equatorial(raDeg: number, decDeg: number, dist: number) {
  const ra = raDeg * DEG,
    dec = decDeg * DEG;
  const x = Math.cos(dec) * Math.cos(ra);
  const y = Math.cos(dec) * Math.sin(ra);
  const z = Math.sin(dec);
  return new Vector3(x, z, -y).multiplyScalar(dist);
}

/** Ecliptic (λ, β, degrees) → world, ecliptic north = +Y (matches astro.ts). */
export function ecliptic(lonDeg: number, latDeg: number, dist = 1) {
  const l = lonDeg * DEG,
    b = latDeg * DEG;
  return new Vector3(
    Math.cos(b) * Math.cos(l),
    Math.sin(b),
    -Math.cos(b) * Math.sin(l),
  ).multiplyScalar(dist);
}

/**
 * Galactic (l, b, degrees) → world with the galactic plane = XZ and the
 * direction Sun → Galactic Centre = +X.
 */
export function galactic(lDeg: number, bDeg: number, dist = 1) {
  const l = lDeg * DEG,
    b = bDeg * DEG;
  return new Vector3(
    Math.cos(b) * Math.cos(l),
    Math.sin(b),
    -Math.cos(b) * Math.sin(l),
  ).multiplyScalar(dist);
}

/** Galactic centre / north galactic pole as seen in ecliptic coordinates. */
export const ECLIPTIC_GAL_CENTER = ecliptic(266.84, -5.54);
export const ECLIPTIC_GAL_NORTH = ecliptic(180.02, 29.81);
/** …and in equatorial coordinates (J2000). */
export const EQUATORIAL_GAL_CENTER = equatorial(266.405, -28.936, 1);
export const EQUATORIAL_GAL_NORTH = equatorial(192.859, 27.128, 1);
