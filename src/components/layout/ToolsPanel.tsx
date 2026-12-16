import { useEffect, useId, useMemo, useState } from "react";
import * as Astronomy from "astronomy-engine";
import { Ruler, Scale3d, X } from "lucide-react";
import { CATALOG_BY_ID } from "@/data/catalog";
import { PLANETS } from "@/data/planets";
import { localizeObject } from "@/i18n/content";
import { useLang, locale } from "@/i18n";
import { jdToDate } from "@/lib/astro";
import { clock } from "@/lib/clock";
import { useUi } from "@/store/ui";

/** Bodies with a real equatorial radius (km) and, where it has one, an ephemeris body. */
interface Body {
  id: string;
  radiusKm: number;
  color: string;
  eph?: Astronomy.Body;
}

const EPH: Record<string, Astronomy.Body> = {
  sun: Astronomy.Body.Sun,
  mercury: Astronomy.Body.Mercury,
  venus: Astronomy.Body.Venus,
  earth: Astronomy.Body.Earth,
  moon: Astronomy.Body.Moon,
  mars: Astronomy.Body.Mars,
  jupiter: Astronomy.Body.Jupiter,
  saturn: Astronomy.Body.Saturn,
  uranus: Astronomy.Body.Uranus,
  neptune: Astronomy.Body.Neptune,
  pluto: Astronomy.Body.Pluto,
};

export const TOOL_BODIES: Body[] = (() => {
  const list: Body[] = [{ id: "sun", radiusKm: 695700, color: "#ffcf6a", eph: EPH.sun }];
  for (const p of PLANETS) {
    list.push({ id: p.id, radiusKm: p.radiusKm, color: p.orbitColor, eph: EPH[p.id] });
    for (const m of p.moons ?? []) list.push({ id: m.id, radiusKm: m.radiusKm, color: "#c9cbd6", eph: EPH[m.id] });
  }
  return list;
})();
const BY_ID = Object.fromEntries(TOOL_BODIES.map((b) => [b.id, b]));
const MEASURABLE = TOOL_BODIES.filter((b) => b.eph);

const AU_KM = 149_597_870.7;
const C_KMS = 299_792.458;

function useName() {
  const { t, lang } = useLang();
  return (id: string) => {
    const o = CATALOG_BY_ID[id];
    return o ? localizeObject(o, lang).name.replace(/^The /, "") : t(`body.${id}`, id.charAt(0).toUpperCase() + id.slice(1));
  };
}

function Picker({ label, value, options, onChange }: { label: string; value: string; options: Body[]; onChange: (id: string) => void }) {
  const name = useName();
  const id = useId();
  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className="text-[12px] text-dim">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 h-11 w-full rounded-xl border border-white/12 bg-deep px-3 text-[14px] text-star [color-scheme:dark]"
      >
        {options.map((b) => (
          <option key={b.id} value={b.id}>
            {name(b.id)}
          </option>
        ))}
      </select>
    </div>
  );
}

const fmt = (n: number, d = 0) => n.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });

function Compare() {
  const { t, num } = useLang();
  const name = useName();
  const a = useUi((s) => s.toolA);
  const b = useUi((s) => s.toolB);
  const setTool = useUi((s) => s.setTool);
  const A = BY_ID[a] ?? BY_ID.jupiter;
  const B = BY_ID[b] ?? BY_ID.earth;
  const big = Math.max(A.radiusKm, B.radiusKm);
  const px = (r: number) => Math.max(0.6, (r / big) * 70);
  const ratio = A.radiusKm / B.radiusKm;
  const [L, S] = ratio >= 1 ? [A, B] : [B, A];
  const wide = L.radiusKm / S.radiusKm;
  const vol = wide ** 3;
  return (
    <>
      <div className="flex gap-2">
        <Picker label={t("tools.from")} value={A.id} options={TOOL_BODIES} onChange={(id) => setTool("a", id)} />
        <Picker label={t("tools.to")} value={B.id} options={TOOL_BODIES} onChange={(id) => setTool("b", id)} />
      </div>
      <svg viewBox="0 0 320 160" className="mt-3 w-full" role="img" aria-label={`${name(A.id)} ${fmt(A.radiusKm)} km, ${name(B.id)} ${fmt(B.radiusKm)} km`}>
        <line x1="0" y1="150" x2="320" y2="150" stroke="rgb(255 255 255 / 0.12)" />
        <circle cx={90} cy={150 - px(A.radiusKm)} r={px(A.radiusKm)} fill={A.color} fillOpacity="0.9" />
        <circle cx={240} cy={150 - px(B.radiusKm)} r={px(B.radiusKm)} fill={B.color} fillOpacity="0.9" />
      </svg>
      <div className="mt-1 grid grid-cols-2 gap-2 text-center">
        {[A, B].map((x) => (
          <div key={x.id}>
            <p className="text-[14px] font-medium text-star">{name(x.id)}</p>
            <p className="font-mono text-[12px] text-dim">
              {t("tools.radius")} {num(fmt(x.radiusKm, x.radiusKm < 1000 ? 1 : 0))} km
            </p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[14px] leading-relaxed text-soft">
        {A.id === B.id
          ? t("tools.same")
          : `${t("tools.wider", undefined, { a: name(L.id), b: name(S.id), n: fmt(wide, wide < 10 ? 2 : 1) })} ${t("tools.fit", undefined, { a: name(L.id), b: name(S.id), n: fmt(vol, vol < 10 ? 1 : 0) })}`}
      </p>
      <p className="mt-2 text-[11.5px] leading-snug text-faint">{t("tools.sizeNote")}</p>
    </>
  );
}

function Measure() {
  const { t, num, lang } = useLang();
  const a = useUi((s) => s.toolA);
  const b = useUi((s) => s.toolB);
  const setTool = useUi((s) => s.setTool);
  const A = BY_ID[a]?.eph ? BY_ID[a] : BY_ID.earth;
  const B = BY_ID[b]?.eph ? BY_ID[b] : BY_ID.mars;
  const [jd, setJd] = useState(clock.jd);
  // Follow the simulation clock (time travel included), twice a second.
  useEffect(() => {
    const id = window.setInterval(() => setJd(clock.jd), 500);
    return () => window.clearInterval(id);
  }, []);
  const r = useMemo(() => {
    const date = jdToDate(jd);
    const va = Astronomy.HelioVector(A.eph!, date);
    const vb = Astronomy.HelioVector(B.eph!, date);
    const au = Math.hypot(va.x - vb.x, va.y - vb.y, va.z - vb.z);
    return { au, km: au * AU_KM, sec: (au * AU_KM) / C_KMS, date };
  }, [A, B, jd]);
  const light =
    r.sec < 120
      ? `${fmt(r.sec, 1)} s`
      : r.sec < 7200
        ? `${fmt(r.sec / 60, 1)} min`
        : `${fmt(r.sec / 3600, 1)} h`;
  const km = r.km >= 1e9 ? `${fmt(r.km / 1e9, 3)} billion km` : r.km >= 1e6 ? `${fmt(r.km / 1e6, 2)} million km` : `${fmt(r.km)} km`;
  return (
    <>
      <div className="flex gap-2">
        <Picker label={t("tools.from")} value={A.id} options={MEASURABLE} onChange={(id) => setTool("a", id)} />
        <Picker label={t("tools.to")} value={B.id} options={MEASURABLE} onChange={(id) => setTool("b", id)} />
      </div>
      {A.id === B.id ? (
        <p className="mt-4 text-[14px] text-soft">{t("tools.same")}</p>
      ) : (
        <>
          <p className="mt-4 text-[30px] font-semibold leading-tight tracking-tight text-star">{num(km)}</p>
          <p className="mt-1 font-mono text-[13px] text-dim">{num(fmt(r.au, 4))} AU</p>
          <p className="mt-2 text-[14px] text-soft">{t("tools.lightTime", undefined, { t: num(light) })}</p>
        </>
      )}
      <p className="mt-3 text-[12px] text-dim">{t("tools.date", undefined, { d: r.date.toLocaleDateString(locale(lang), { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }) })}</p>
      <p className="mt-1 text-[11.5px] leading-snug text-faint">{t("tools.distNote")}</p>
    </>
  );
}

/** Compare sizes and measure real distances between Solar System bodies. */
export function ToolsPanel() {
  const tab = useUi((s) => s.tools);
  const openTools = useUi((s) => s.openTools);
  const close = useUi((s) => s.closeTools);
  const { t } = useLang();
  if (!tab) return null;
  return (
    <>
    <div className="sheet-backdrop absolute inset-0 z-40 md:hidden" onPointerDown={close} aria-hidden />
    <div
      role="dialog"
      aria-label={t("tools.title")}
      className="glass dock-pop pointer-events-auto absolute inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-40 flex max-h-[min(78dvh,calc(100dvh-var(--hud-top,64px)-8px))] flex-col overflow-hidden rounded-3xl md:relative md:inset-auto md:bottom-auto md:z-auto md:max-h-full md:w-full"
    >
      <span className="mx-auto mt-2 block h-1 w-10 shrink-0 rounded-full bg-white/25 md:hidden" aria-hidden />
      <div className="flex items-center justify-between gap-2 px-4 pb-1 pt-3">
        <h2 className="text-[15px] font-semibold text-star">{t("tools.title")}</h2>
        <button type="button" onClick={close} aria-label={t("tools.close")} className="grid h-10 w-10 place-items-center rounded-full text-dim transition hover:bg-white/10 hover:text-star">
          <X size={17} />
        </button>
      </div>
      <div role="tablist" className="mx-4 grid grid-cols-2 gap-1 rounded-xl bg-white/[0.06] p-0.5">
        {(
          [
            ["compare", Scale3d, "tools.compare"],
            ["measure", Ruler, "tools.measure"],
          ] as const
        ).map(([id, Icon, key]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => openTools(id)}
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[10px] text-[13px] font-medium transition ${tab === id ? "bg-white/[0.16] text-star" : "text-dim hover:text-star"}`}
          >
            <Icon size={15} aria-hidden /> {t(key)}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="nb-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-3">
        {tab === "compare" ? <Compare /> : <Measure />}
      </div>
    </div>
    </>
  );
}
