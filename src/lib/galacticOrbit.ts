import { Matrix4, Quaternion, Vector3 } from "three";
import { ECLIPTIC_GAL_CENTER, ECLIPTIC_GAL_NORTH } from "./coords";

/**
 * Geometry and clocks for the "Solar System in Motion" layer.
 *
 * World frame = galactic: Galactic Centre at the origin, galactic plane = XZ,
 * +Y toward the north galactic pole, Sun starting on the −X axis (as in the
 * Milky Way layer, just much larger).
 */

/** How much larger the Milky Way is drawn here than in the Milky Way layer. */
export const GALAXY_SCALE = 1000;
/** World units per light-year (Milky Way radius 50,000 ly ≙ 60 × GALAXY_SCALE). */
export const UNITS_PER_LY = (60 * GALAXY_SCALE) / 50000;

export const SUN_ORBIT_LY = 26000;
export const SUN_ORBIT_RADIUS = SUN_ORBIT_LY * UNITS_PER_LY;

// Real kinematics.
export const SUN_SPEED_KMS = 230;
const KM_PER_LY = 9.4607e12;
const SECONDS_PER_YEAR = 3.15576e7;
/** Light-years the Sun covers per year along its orbit (≈ 7.7 × 10⁻⁴). */
export const LY_PER_YEAR = (SUN_SPEED_KMS * SECONDS_PER_YEAR) / KM_PER_LY;
export const AU_PER_YEAR = (SUN_SPEED_KMS * SECONDS_PER_YEAR) / 1.495978707e8; // ≈ 48.5
/** One full lap at this speed: 2π·26,000 ly / speed ≈ 213 Myr (published 225–250 Myr). */
export const GALACTIC_YEAR_MYR = 230;

// Vertical motion: the Sun bobs through the disk a few times per lap,
// a few hundred light-years up and down. It is ~65 ly above the plane today, heading north.
const BOB_AMPLITUDE = 300 * UNITS_PER_LY;
const BOBS_PER_ORBIT = 3.3;
const BOB_PHASE = Math.asin((65 * UNITS_PER_LY) / BOB_AMPLITUDE);

/** Sun's position at orbital angle θ (θ = π today). The galaxy turns clockwise seen from the north. */
export function orbitPosition(theta: number, out = new Vector3()) {
  const y = BOB_AMPLITUDE * Math.sin(BOBS_PER_ORBIT * (theta - Math.PI) + BOB_PHASE);
  return out.set(Math.cos(theta) * SUN_ORBIT_RADIUS, y, Math.sin(theta) * SUN_ORBIT_RADIUS);
}

export function orbitVelocityDir(theta: number, out = new Vector3()) {
  const a = orbitPosition(theta - 1e-4, new Vector3());
  return orbitPosition(theta + 1e-4, out).sub(a).normalize();
}

/**
 * Rotation from the Solar System's own (ecliptic) axes into galactic axes.
 * The planets' plane is tilted about 60° to the galaxy's disk.
 */
export const ECLIPTIC_TO_GALACTIC = (() => {
  const gx = ECLIPTIC_GAL_CENTER.clone().normalize();
  const gy = ECLIPTIC_GAL_NORTH.clone().sub(gx.clone().multiplyScalar(ECLIPTIC_GAL_NORTH.dot(gx))).normalize();
  const gz = new Vector3().crossVectors(gx, gy);
  const m = new Matrix4().makeBasis(gx, gy, gz).transpose();
  return new Quaternion().setFromRotationMatrix(m);
})();

/**
 * Shared live state (written by the scene each frame, read by the HUD).
 * Two clocks: planets use the app's simulation clock; the galactic orbit uses
 * its own illustrative clock, which runs faster the further out you look.
 */
export const journey = {
  theta: Math.PI,
  /** Galactic-clock years elapsed since the layer opened. */
  galacticYears: 0,
  /** Current galactic-clock rate (years of galactic travel per real second). */
  yearsPerSecond: 0,
  /** Simulation-clock Julian date when the layer opened (planet clock zero). */
  startJd: 0,
  position: new Vector3(),
  velocity: new Vector3(0, 0, -1),
  reset(jd: number) {
    this.theta = Math.PI;
    this.galacticYears = 0;
    this.yearsPerSecond = 0;
    this.startJd = jd;
    orbitPosition(this.theta, this.position);
  },
};

/** World units of galactic travel per real second, chosen from the camera's distance to the Sun. */
export const travelRate = (d: number) => Math.min(5000, Math.max(0.8, 0.006 * d * (1 + d / 12000)));

/** Convert world units travelled along the orbit into years of real galactic motion. */
export const unitsToYears = (units: number) => units / UNITS_PER_LY / LY_PER_YEAR;

/** How many times larger the Solar System is drawn than true scale relative to the galaxy. */
export function solarEnlargement(neptuneDisplayRadius: number) {
  const trueNeptuneLy = (30.07 * 1.495978707e8) / KM_PER_LY;
  return neptuneDisplayRadius / UNITS_PER_LY / trueNeptuneLy;
}
