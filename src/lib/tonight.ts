import * as Astronomy from "astronomy-engine";
import { PLACES, observerOf, type ObserverPlace } from "./sky";

/** The observer place for the device's time zone, if we know one (no permission asked). */
export function placeFromTimeZone(): ObserverPlace | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    const city = (tz.split("/").pop() ?? "").replace(/_/g, " ").toLowerCase();
    const same = PLACES.filter((p) => p.tz === tz);
    return same.find((p) => p.name.toLowerCase() === city) ?? same[0] ?? null;
  } catch {
    return null;
  }
}

const NAKED_EYE: [string, Astronomy.Body][] = [
  ["mercury", Astronomy.Body.Mercury],
  ["venus", Astronomy.Body.Venus],
  ["mars", Astronomy.Body.Mars],
  ["jupiter", Astronomy.Body.Jupiter],
  ["saturn", Astronomy.Body.Saturn],
];

const altitude = (body: Astronomy.Body, at: Date, obs: Astronomy.Observer) => {
  const eq = Astronomy.Equator(body, at, obs, true, true);
  return Astronomy.Horizon(at, obs, eq.ra, eq.dec, "normal").altitude;
};

export interface TonightSky {
  /** When the summary is for: now if it is already dark, else about 90 min after sunset. */
  at: Date;
  sunset: Date | null;
  moonPercent: number;
  moonUp: boolean;
  moonRise: Date | null;
  /** Naked-eye planets more than 8° above the horizon at that time. */
  planets: string[];
  /** Venus as the evening star or morning star, when far enough from the Sun to see. */
  venus: "evening" | "morning" | null;
}

/** A plain summary of tonight's sky over a place, computed locally with astronomy-engine. */
export function tonightSky(place: Pick<ObserverPlace, "lat" | "lon">, now = new Date()): TonightSky {
  const obs = observerOf(place);
  const dark = altitude(Astronomy.Body.Sun, now, obs) < -6;
  const sunset = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, now, 1)?.date ?? null;
  const at = dark || !sunset ? now : new Date(sunset.getTime() + 90 * 60 * 1000);
  const moonUp = altitude(Astronomy.Body.Moon, at, obs) > 0;
  const moonRise = moonUp ? null : (Astronomy.SearchRiseSet(Astronomy.Body.Moon, obs, +1, at, 1)?.date ?? null);
  const planets = NAKED_EYE.filter(([, b]) => altitude(b, at, obs) > 8).map(([id]) => id);
  const el = Astronomy.Elongation(Astronomy.Body.Venus, at);
  return {
    at,
    sunset: dark ? null : sunset,
    moonPercent: Math.round(Astronomy.Illumination(Astronomy.Body.Moon, at).phase_fraction * 100),
    moonUp,
    moonRise,
    planets,
    venus: el.elongation > 15 ? (el.visibility as "evening" | "morning") : null,
  };
}
