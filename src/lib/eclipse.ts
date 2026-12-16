import * as Astronomy from "astronomy-engine";
import { Euler, Vector3 } from "three";
import { jdToDate, dateToJD } from "./astro";

const KM_PER_AU = 149597870.7;
const EQ_TO_ECL = new Euler((-23.4393 * Math.PI) / 180, 0, 0);

/** Geocentric Moon position in km, in the Solar System scene's (ecliptic) world axes. */
export function moonGeocentricKm(jd: number, out = new Vector3()) {
  const v = Astronomy.GeoMoon(jdToDate(jd)); // J2000 equatorial, AU
  return out.set(v.x, v.z, -v.y).applyEuler(EQ_TO_ECL).multiplyScalar(KM_PER_AU);
}

/** Greenwich apparent sidereal time in radians (Earth's rotation angle). */
export const earthRotationAngle = (jd: number) => (Astronomy.SiderealTime(jdToDate(jd)) / 24) * Math.PI * 2;

export interface EclipseEvent {
  kind: "solar" | "lunar";
  type: string;
  jd: number;
}

export function nextSolarEclipse(jd: number): EclipseEvent {
  const e = Astronomy.SearchGlobalSolarEclipse(jdToDate(jd + 0.5));
  return { kind: "solar", type: e.kind, jd: dateToJD(e.peak.date) };
}

export function nextLunarEclipse(jd: number): EclipseEvent {
  const e = Astronomy.SearchLunarEclipse(jdToDate(jd + 0.5));
  return { kind: "lunar", type: e.kind, jd: dateToJD(e.peak.date) };
}
