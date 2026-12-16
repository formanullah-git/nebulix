import { useEffect, useState } from "react";

/**
 * Live position of the International Space Station from the public
 * wheretheiss.at API (no key). Shown only while fresh data is arriving: if the
 * request is blocked or fails, nothing is drawn rather than a stale or guessed position.
 */
export interface IssFix {
  lat: number;
  lon: number;
  /** km above the surface */
  alt: number;
  /** km/h */
  speed: number;
  /** ms since epoch of this fix */
  at: number;
  /** degrees per ms, from the last two fixes (for smooth motion between polls) */
  dLat: number;
  dLon: number;
}

const URL_ISS = "https://api.wheretheiss.at/v1/satellites/25544";
let current: IssFix | null = null;
let users = 0;
let timer = 0;
const listeners = new Set<() => void>();

async function poll() {
  try {
    const r = await fetch(URL_ISS, { cache: "no-store" });
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    const at = j.timestamp * 1000;
    const prev = current;
    const dt = prev ? at - prev.at : 0;
    let dLon = prev && dt > 0 ? (j.longitude - prev.lon) / dt : 0;
    if (Math.abs(dLon) > 0.01) dLon = 0; // date-line wrap
    current = {
      lat: j.latitude,
      lon: j.longitude,
      alt: j.altitude,
      speed: j.velocity,
      at,
      dLat: prev && dt > 0 ? (j.latitude - prev.lat) / dt : 0,
      dLon,
    };
    timer = window.setTimeout(poll, 5000);
  } catch {
    current = null;
    timer = window.setTimeout(poll, 60000);
  }
  listeners.forEach((l) => l());
}

/** Where the ISS is now (extrapolated a few seconds from the latest fix), or null. */
export function issNow(): { lat: number; lon: number; alt: number } | null {
  if (!current) return null;
  const age = Date.now() - current.at;
  if (age > 30000) return null; // too old to be "now"
  return { lat: current.lat + current.dLat * age, lon: current.lon + current.dLon * age, alt: current.alt };
}

/** Subscribe while mounted: starts polling with the first user, stops with the last. */
export function useIss() {
  const [fix, setFix] = useState<IssFix | null>(current);
  useEffect(() => {
    const l = () => setFix(current);
    listeners.add(l);
    if (users++ === 0) poll();
    return () => {
      listeners.delete(l);
      if (--users === 0) window.clearTimeout(timer);
    };
  }, []);
  return fix;
}

/** Direction from an observer to the ISS in My Sky's frame (east +X, up +Y, north −Z), or null when below the horizon. */
export function issDirection(obsLat: number, obsLon: number): [number, number, number] | null {
  const iss = issNow();
  if (!iss) return null;
  const R = 6371;
  const d = Math.PI / 180;
  const ecef = (lat: number, lon: number, h: number) => [
    (R + h) * Math.cos(lat * d) * Math.cos(lon * d),
    (R + h) * Math.cos(lat * d) * Math.sin(lon * d),
    (R + h) * Math.sin(lat * d),
  ];
  const s = ecef(iss.lat, iss.lon, iss.alt);
  const o = ecef(obsLat, obsLon, 0);
  const v = [s[0] - o[0], s[1] - o[1], s[2] - o[2]];
  const sl = Math.sin(obsLon * d), cl = Math.cos(obsLon * d), sp = Math.sin(obsLat * d), cp = Math.cos(obsLat * d);
  const east = -sl * v[0] + cl * v[1];
  const north = -sp * cl * v[0] - sp * sl * v[1] + cp * v[2];
  const up = cp * cl * v[0] + cp * sl * v[1] + sp * v[2];
  if (up <= 0) return null;
  const n = Math.hypot(east, north, up);
  return [east / n, up / n, -north / n];
}
