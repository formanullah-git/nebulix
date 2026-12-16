import { useState } from "react";
import { Ruler, RotateCw, Scale3d, ZoomIn, ZoomOut } from "lucide-react";
import { Slider } from "@/components/ui/controls";
import { bhFx } from "@/components/cosmos/BlackHole";
import { CATALOG_BY_ID } from "@/data/catalog";
import { PLANETS } from "@/data/planets";
import { NEARBY_STARS } from "@/data/stars";
import { localizeObject } from "@/i18n/content";
import { cameraApi } from "@/lib/cameraApi";
import { useCosmos } from "@/store/cosmos";
import { useUi } from "@/store/ui";
import { useLang } from "@/i18n";
import { useIss } from "@/lib/iss";

/** Well-documented events, for "the light you see left around when…". */
const EVENTS: [number, string][] = [
  [1905, "Einstein published special relativity"],
  [1913, "Rabindranath Tagore won the Nobel Prize"],
  [1929, "Hubble showed that the universe is expanding"],
  [1930, "Pluto was discovered"],
  [1952, "the Language Movement took place"],
  [1957, "Sputnik, the first satellite, was launched"],
  [1961, "Yuri Gagarin became the first person in space"],
  [1969, "Apollo 11 landed on the Moon"],
  [1971, "Bangladesh became independent"],
  [1977, "the two Voyager probes were launched"],
  [1990, "the Hubble Space Telescope was launched"],
  [1998, "the first part of the International Space Station was launched"],
  [2004, "the rovers Spirit and Opportunity landed on Mars"],
  [2012, "the Curiosity rover landed on Mars"],
  [2015, "New Horizons flew past Pluto"],
  [2016, "gravitational waves were first announced"],
  [2018, "Bangabandhu-1, Bangladesh's first satellite, was launched"],
  [2019, "the first image of a black hole was released"],
  [2021, "the James Webb Space Telescope was launched"],
  [2022, "Webb's first images were released"],
];

/** For a nearby star: the year its light set off, and what was happening on Earth then. */
export function LightTime({ id }: { id: string }) {
  const star = NEARBY_STARS.find((s) => s.id === id);
  if (!star) return null;
  // Same rule as the card's "Light left it in" figure, so the two always agree.
  const year = Math.round(new Date().getFullYear() - star.ly);
  const event = EVENTS.filter(([y]) => Math.abs(y - year) <= 1).sort((a, b) => Math.abs(a[0] - year) - Math.abs(b[0] - year))[0];
  const text =
    `The light from this star that reaches you tonight set off in ${year}` + (event ? `, around when ${event[1]}.` : ".");
  return (
    <div className="mt-4 rounded-xl border border-accent/20 bg-accent/[0.05] p-3">
      <p className="font-mono text-[10px] tracking-[0.2em] text-accent">LIGHT TIME MACHINE</p>
      <p className="mt-1 text-[13px] leading-relaxed text-soft">{text}</p>
    </div>
  );
}

/** Football scale model: Sun 22 cm across. Sizes and distances scaled by the same factor. */
const MODEL: [string, string][] = [
  ["Earth", "a 2 mm peppercorn, 24 m away"],
  ["Moon", "a 0.5 mm grain, 6 cm from Earth"],
  ["Jupiter", "a 2.2 cm marble, 123 m away"],
  ["Neptune", "an 8 mm pea, 710 m away"],
  ["Nearest star", "another football, about 6,350 km away"],
];

export function ScaleModel() {
  return (
    <div className="mt-4 rounded-xl border border-flare/25 bg-flare/[0.05] p-3">
      <p className="font-mono text-[10px] tracking-[0.2em] text-flare">IF THE SUN WERE A FOOTBALL</p>
      <ul className="mt-2 space-y-1.5">
        {MODEL.map(([en, enText]) => (
          <li key={en} className="grid grid-cols-[88px_1fr] gap-2 text-[12.5px] leading-snug">
            <span className="text-star">{en}</span>
            <span className="text-soft">{enText}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-dim">All sizes and distances on the same scale (Sun = 22 cm).</p>
    </div>
  );
}

/** Live ISS position on Earth's card (hidden when the live feed isn't reachable). */
export function IssNow() {
  const fix = useIss();
  if (!fix) return null;
  const lat = `${Math.abs(fix.lat).toFixed(1)}°${fix.lat >= 0 ? "N" : "S"}`;
  const lon = `${Math.abs(fix.lon).toFixed(1)}°${fix.lon >= 0 ? "E" : "W"}`;
  const speed = Math.round(fix.speed).toLocaleString("en-US");
  return (
    <div className="mt-4 rounded-xl border border-white/10 p-3">
      <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-accent">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
        ISS · RIGHT NOW
      </p>
      <p className="mt-1 text-[13px] leading-relaxed text-soft">
        {`Over ${lat}, ${lon} · ${Math.round(fix.alt)} km up · ${speed} km/h`}
      </p>
      <p className="mt-1 text-[10.5px] text-dim">Live data: wheretheiss.at</p>
    </div>
  );
}


/** Explorer mode for a planet or moon: camera moves, its moons, and the comparison tools. */
export function PlanetExplorer({ id }: { id: string }) {
  const { t, lang } = useLang();
  const select = useCosmos((s) => s.select);
  const openTools = useUi((s) => s.openTools);
  const planet = PLANETS.find((p) => p.id === id);
  const isBody = id === "sun" || !!planet || PLANETS.some((p) => p.moons?.some((m) => m.id === id));
  if (!isBody) return null;
  const moons = (planet?.moons ?? []).filter((m) => CATALOG_BY_ID[m.id]);
  const chip = "inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-white/[0.07] px-3 text-[13px] font-medium text-soft transition hover:bg-white/[0.13] hover:text-star";
  return (
    <div className="mt-5 border-t border-white/8 pt-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={chip} onClick={() => cameraApi.zoom(0.6)}>
          <ZoomIn size={15} aria-hidden /> {t("exp.closer")}
        </button>
        <button type="button" className={chip} onClick={() => cameraApi.zoom(1.6)}>
          <ZoomOut size={15} aria-hidden /> {t("exp.wider")}
        </button>
        <button type="button" className={chip} onClick={() => cameraApi.rotate(Math.PI / 2)}>
          <RotateCw size={15} aria-hidden /> {t("exp.spin")}
        </button>
        {id !== "earth" && (
          <button type="button" className={chip} onClick={() => openTools("compare", id, "earth")}>
            <Scale3d size={15} aria-hidden /> {t("exp.compare")}
          </button>
        )}
        {id !== "earth" && ["sun", "moon", "pluto", ...PLANETS.map((p) => p.id)].includes(id) && (
          <button type="button" className={chip} onClick={() => openTools("measure", "earth", id)}>
            <Ruler size={15} aria-hidden /> {t("exp.measure")}
          </button>
        )}
      </div>
      {moons.length > 0 && (
        <>
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-flare">{t("exp.moons")}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {moons.map((m) => (
              <button key={m.id} type="button" onClick={() => select(m.id)} className="min-h-9 rounded-full border border-white/12 px-3 text-[13px] text-soft transition hover:border-flare/50 hover:text-star">
                {localizeObject(CATALOG_BY_ID[m.id], lang).name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Black hole explorer: disk viewing angle and brightness (clearly marked as illustrative). */
export function BlackHoleExplorer() {
  const { t } = useLang();
  const [tilt, setTilt] = useState(bhFx.tilt);
  const [glow, setGlow] = useState(bhFx.glow);
  return (
    <div className="mt-5 border-t border-white/8 pt-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-flare">{t("bh.title")}</p>
      <Slider label={t("bh.angle")} value={tilt} min={-80} max={80} step={1} onChange={(v) => { bhFx.tilt = v; setTilt(v); }} format={(v) => `${Math.round(v)}°`} />
      <Slider label={t("bh.glow")} value={glow} min={0.2} max={2} step={0.05} onChange={(v) => { bhFx.glow = v; setGlow(v); }} format={(v) => `${Math.round(v * 100)}%`} />
      <p className="mt-1 text-[11.5px] leading-snug text-faint">{t("bh.note")}</p>
    </div>
  );
}
