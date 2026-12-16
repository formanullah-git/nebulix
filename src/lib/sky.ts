import * as Astronomy from "astronomy-engine";
import { Matrix4, Quaternion, Vector3 } from "three";
import { jdToDate } from "./astro";
import { equatorial } from "./coords";

export interface ObserverPlace {
  id: string;
  name: string;
  lat: number;
  lon: number;
  tz: string;
}

export const PLACES: ObserverPlace[] = [
  { id: "dhaka", name: "Dhaka", lat: 23.8103, lon: 90.4125, tz: "Asia/Dhaka" },
  { id: "chattogram", name: "Chattogram", lat: 22.3569, lon: 91.7832, tz: "Asia/Dhaka" },
  { id: "sylhet", name: "Sylhet", lat: 24.8949, lon: 91.8687, tz: "Asia/Dhaka" },
  { id: "rajshahi", name: "Rajshahi", lat: 24.3745, lon: 88.6042, tz: "Asia/Dhaka" },
  { id: "khulna", name: "Khulna", lat: 22.8456, lon: 89.5403, tz: "Asia/Dhaka" },
  { id: "kolkata", name: "Kolkata", lat: 22.5726, lon: 88.3639, tz: "Asia/Kolkata" },
  { id: "delhi", name: "New Delhi", lat: 28.6139, lon: 77.209, tz: "Asia/Kolkata" },
  { id: "dubai", name: "Dubai", lat: 25.2048, lon: 55.2708, tz: "Asia/Dubai" },
  { id: "singapore", name: "Singapore", lat: 1.3521, lon: 103.8198, tz: "Asia/Singapore" },
  { id: "tokyo", name: "Tokyo", lat: 35.6762, lon: 139.6503, tz: "Asia/Tokyo" },
  { id: "sydney", name: "Sydney", lat: -33.8688, lon: 151.2093, tz: "Australia/Sydney" },
  { id: "london", name: "London", lat: 51.5074, lon: -0.1278, tz: "Europe/London" },
  { id: "reykjavik", name: "Reykjavík", lat: 64.1466, lon: -21.9426, tz: "Atlantic/Reykjavik" },
  { id: "new-york", name: "New York", lat: 40.7128, lon: -74.006, tz: "America/New_York" },
  { id: "toronto", name: "Toronto", lat: 43.6532, lon: -79.3832, tz: "America/Toronto" },
  { id: "cape-town", name: "Cape Town", lat: -33.9249, lon: 18.4241, tz: "Africa/Johannesburg" },
];

export const SKY_BODIES = [
  { id: "sky-sun", body: Astronomy.Body.Sun },
  { id: "sky-moon", body: Astronomy.Body.Moon },
  { id: "sky-mercury", body: Astronomy.Body.Mercury },
  { id: "sky-venus", body: Astronomy.Body.Venus },
  { id: "sky-mars", body: Astronomy.Body.Mars },
  { id: "sky-jupiter", body: Astronomy.Body.Jupiter },
  { id: "sky-saturn", body: Astronomy.Body.Saturn },
  { id: "sky-uranus", body: Astronomy.Body.Uranus },
  { id: "sky-neptune", body: Astronomy.Body.Neptune },
] as const;

export const observerOf = (p: Pick<ObserverPlace, "lat" | "lon">) => new Astronomy.Observer(p.lat, p.lon, 0);

/**
 * Rotation taking J2000 equatorial world vectors (see coords.equatorial) into
 * the observer's horizon frame: +Y = zenith, −Z = north, +X = east.
 */
export function horizonQuaternion(jd: number, lat: number, lon: number, out = new Quaternion()) {
  const date = jdToDate(jd);
  const lst = (Astronomy.SiderealTime(date) * 15 + lon + 360) % 360;
  const up = equatorial(lst, lat, 1);
  const pole = new Vector3(0, 1, 0);
  const north = pole.sub(up.clone().multiplyScalar(pole.dot(up))).normalize();
  const east = new Vector3().crossVectors(north, up).normalize();
  const m = new Matrix4().makeBasis(east, up, north.clone().negate()).transpose();
  return out.setFromRotationMatrix(m);
}

/** J2000 equatorial direction of a body as seen by the observer (topocentric). */
export function bodyRaDec(body: Astronomy.Body, jd: number, p: Pick<ObserverPlace, "lat" | "lon">) {
  const eq = Astronomy.Equator(body, jdToDate(jd), observerOf(p), false, true);
  return { ra: eq.ra * 15, dec: eq.dec, dist: eq.dist };
}

export function bodyHorizon(body: Astronomy.Body, jd: number, p: Pick<ObserverPlace, "lat" | "lon">) {
  const date = jdToDate(jd);
  const obs = observerOf(p);
  const eq = Astronomy.Equator(body, date, obs, true, true);
  return Astronomy.Horizon(date, obs, eq.ra, eq.dec, "normal");
}

export function riseSet(body: Astronomy.Body, jd: number, p: Pick<ObserverPlace, "lat" | "lon">) {
  const obs = observerOf(p);
  const start = jdToDate(jd - 0.5);
  const rise = Astronomy.SearchRiseSet(body, obs, +1, start, 1.5);
  const set = Astronomy.SearchRiseSet(body, obs, -1, start, 1.5);
  return { rise: rise?.date ?? null, set: set?.date ?? null };
}

export const moonPhase = (jd: number) => Astronomy.Illumination(Astronomy.Body.Moon, jdToDate(jd)).phase_fraction;

const COMPASS_EN = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export const compassPoint = (az: number) =>
  COMPASS_EN[Math.round((((az % 360) + 360) % 360) / 45) % 8];
