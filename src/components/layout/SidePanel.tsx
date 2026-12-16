import { BlackHoleExplorer, IssNow, LightTime, PlanetExplorer, ScaleModel } from "./ExtraFacts";
import { FavoriteButton } from "./FavoriteButton";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Crosshair, Link2, X } from "lucide-react";
import { buildShareUrl } from "@/lib/deeplink";
import { CATALOG_BY_ID, objectsForScale, type CosmicObject } from "@/data/catalog";
import { useCosmos } from "@/store/cosmos";
import { clock } from "@/lib/clock";
import { SKY_BODIES, bodyHorizon, compassPoint, riseSet } from "@/lib/sky";
import { nextLunarEclipse, nextSolarEclipse, type EclipseEvent } from "@/lib/eclipse";
import { jdToDate } from "@/lib/astro";
import { locale, useLang } from "@/i18n";
import { localizeObject } from "@/i18n/content";
import { MODELLED } from "@/data/modelled";
import { useIsPhone } from "@/hooks/useIsPhone";
import { useReportInset } from "@/lib/uiInsets";

function Dot({ color, active }: { color: string; active?: boolean }) {
  return (
    <span
      className="h-2 w-2 shrink-0 rounded-full"
      style={{ background: color, boxShadow: active ? `0 0 0 3px ${color}33, 0 0 12px ${color}` : `0 0 8px ${color}88` }}
    />
  );
}

function ExploreList() {
  const scale = useCosmos((s) => s.scale);
  const select = useCosmos((s) => s.select);
  const { lang, t } = useLang();
  const items = objectsForScale(scale).map((o) => localizeObject(o, lang));
  // Short lists start open; long ones (the Solar System has 22 entries) start folded so the scene stays the hero.
  const [open, setOpen] = useState(() => items.length <= 8 && window.innerHeight >= 700);

  return (
    <div className="glass animate-fade-up pointer-events-auto flex max-h-full flex-col overflow-hidden rounded-2xl" key={scale}>
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex items-center justify-between px-4 py-3 text-left" aria-expanded={open}>
        <span>
          <span className="block font-mono text-[10px] tracking-[0.22em] text-dim">{t("panel.inView")}</span>
          <span className="font-display text-sm text-star">{t("panel.objects", undefined, { n: items.length })}</span>
        </span>
        <ChevronDown size={16} className={`text-dim transition ${open ? "" : "-rotate-90"}`} />
      </button>
      {open && (
        <ul className="no-scrollbar -mt-1 overflow-y-auto px-2 pb-2">
          {items.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                onClick={() => select(o.id)}
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-white/6 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Dot color={o.accent} />
                <span className="min-w-0">
                  <span className="block truncate text-[13px] text-star">{o.name}</span>
                  <span className="block truncate text-[11px] text-dim">{o.kind}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Live altitude / direction / rise & set for "My Sky" bodies. */
function SkyNow({ id }: { id: string }) {
  const observer = useCosmos((s) => s.observer);
  const { lang, t, num } = useLang();
  const body = SKY_BODIES.find((b) => b.id === id)?.body;
  const [state, setState] = useState<{ alt: number; az: number; rise: Date | null; set: Date | null } | null>(null);

  useEffect(() => {
    if (body === undefined) return;
    let lastRS = { jd: -1, rise: null as Date | null, set: null as Date | null };
    const update = () => {
      const h = bodyHorizon(body, clock.jd, observer);
      if (Math.abs(clock.jd - lastRS.jd) > 0.25) {
        const rs = riseSet(body, clock.jd, observer);
        lastRS = { jd: clock.jd, ...rs };
      }
      setState({ alt: h.altitude, az: h.azimuth, rise: lastRS.rise, set: lastRS.set });
    };
    update();
    const iv = window.setInterval(update, 500);
    return () => window.clearInterval(iv);
  }, [body, observer]);

  if (!state) return null;
  const fmt = new Intl.DateTimeFormat(locale(lang), { hour: "2-digit", minute: "2-digit", timeZone: observer.tz });
  const up = state.alt > 0;
  return (
    <div className="mt-4 rounded-xl border border-white/8 bg-white/[0.03] p-3">
      <p className="flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-accent">
        {t("panel.skyNow")}
        <span className={`rounded-full px-2 py-0.5 text-[10px] tracking-normal ${up ? "bg-emerald-400/15 text-emerald-300" : "bg-white/8 text-dim"}`}>
          {up ? t("panel.above") : t("panel.below")}
        </span>
      </p>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
        <div>
          <dt className="text-[11px] text-dim">{t("panel.altitude")}</dt>
          <dd className="font-display tabular-nums text-star">{num(state.alt.toFixed(1))}°</dd>
        </div>
        <div>
          <dt className="text-[11px] text-dim">{t("panel.direction")}</dt>
          <dd className="font-display tabular-nums text-star">
            {num(state.az.toFixed(0))}° {compassPoint(state.az)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-dim">{t("panel.rises")}</dt>
          <dd className="font-display tabular-nums text-star">{state.rise ? fmt.format(state.rise) : t("panel.none")}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-dim">{t("panel.sets")}</dt>
          <dd className="font-display tabular-nums text-star">{state.set ? fmt.format(state.set) : t("panel.none")}</dd>
        </div>
      </dl>
    </div>
  );
}

/** Upcoming eclipses with a button that jumps simulated time to watch them. */
function EclipseFinder() {
  const { lang, t } = useLang();
  const [events, setEvents] = useState<EclipseEvent[] | null>(null);
  useEffect(() => {
    try {
      setEvents([nextSolarEclipse(clock.jd), nextLunarEclipse(clock.jd)]);
    } catch {
      setEvents([]);
    }
  }, []);
  if (!events?.length) return null;
  const fmt = new Intl.DateTimeFormat(locale(lang), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const watch = (e: EclipseEvent) => {
    const st = useCosmos.getState();
    // Start 20 minutes before maximum, at 1 simulated minute per second.
    clock.jd = e.jd - 20 / 1440;
    st.setSpeed(1);
    if (st.paused) st.toggle("paused");
    if (st.reverse) st.toggle("reverse");
    useCosmos.setState({ focusFrom: e.kind === "solar" ? "sun" : "earth" });
    st.select(e.kind === "solar" ? "earth" : "moon");
    st.refocus();
  };
  return (
    <div className="mt-4 rounded-xl border border-white/8 bg-white/[0.03] p-3">
      <p className="font-mono text-[10px] tracking-[0.2em] text-accent">{t("eclipse.title")}</p>
      <ul className="mt-2 flex flex-col gap-2">
        {events.map((e) => (
          <li key={e.kind} className="flex items-center justify-between gap-3 text-[13px]">
            <span className="min-w-0">
              <span className="block text-star">
                {t(`eclipse.${e.kind}`)} <span className="text-dim">· {t(`eclipse.${e.type}`, e.type)}</span>
              </span>
              <span className="block text-[11px] text-dim">{fmt.format(jdToDate(e.jd))}</span>
            </span>
            <button
              type="button"
              onClick={() => watch(e)}
              className="shrink-0 rounded-full border border-white/12 px-3 py-1 text-xs text-star transition hover:border-flare/60 hover:bg-white/8"
            >
              {t("eclipse.watch")}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] leading-relaxed text-faint">{t("eclipse.hint")}</p>
    </div>
  );
}

function SurfaceToggle() {
  const photo = useCosmos((s) => s.earthPhoto);
  const toggle = useCosmos((s) => s.toggle);
  const { t } = useLang();
  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-[13px]">
      <span className="text-dim">{t("earth.surface")}</span>
      <div className="flex rounded-full border border-white/10 p-0.5" role="radiogroup" aria-label={t("earth.surface")}>
        {[true, false].map((v) => (
          <button
            key={String(v)}
            type="button"
            role="radio"
            aria-checked={photo === v}
            onClick={() => photo !== v && toggle("earthPhoto")}
            className={`rounded-full px-3 py-1 text-xs transition ${photo === v ? "bg-white/12 text-star" : "text-dim hover:text-soft"}`}
          >
            {v ? t("earth.photo") : t("earth.generated")}
          </button>
        ))}
      </div>
    </div>
  );
}

function ShareButton({ id, compact = false }: { id: string; compact?: boolean }) {
  const { t } = useLang();
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const url = buildShareUrl(id);
  const copy = () => {
    navigator.clipboard
      ?.writeText(url)
      .then(() => {
        setState("copied");
        window.setTimeout(() => setState("idle"), 1800);
      })
      .catch(() => setState("manual"));
    if (!navigator.clipboard) setState("manual");
  };
  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={t("share.copy")}
        className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs text-soft transition hover:bg-white/8 hover:text-star"
      >
        <Link2 size={14} /> <span className={compact && state !== "copied" ? "sr-only" : ""}>{state === "copied" ? t("share.copied") : t("share.copy")}</span>
      </button>
      {state === "manual" && (
        <div className="absolute inset-x-3 bottom-14 rounded-xl border border-white/10 bg-deep p-3 text-xs text-soft">
          <label htmlFor="share-url">{t("share.manual")}</label>
          <input id="share-url" readOnly value={url} onFocus={(e) => e.currentTarget.select()} autoFocus className="mt-1 w-full rounded-md bg-white/5 px-2 py-1 font-mono text-[11px] text-star" />
        </div>
      )}
    </>
  );
}

function InfoBody({ obj }: { obj: CosmicObject }) {
  const { t } = useLang();
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        {obj.stats.map((s) => (
          <div key={s.label}>
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-dim">{s.label}</dt>
            <dd className="mt-0.5 font-display text-[14px] text-star">{s.value}</dd>
          </div>
        ))}
      </dl>
      {obj.id.startsWith("sky-") && <SkyNow id={obj.id} />}
      {obj.id === "earth" && <SurfaceToggle />}
      {obj.id === "earth" && <IssNow />}
      {(obj.id === "earth" || obj.id === "moon") && <EclipseFinder />}
      <p className="mt-5 text-[13px] leading-relaxed text-soft">{obj.description}</p>
      <LightTime id={obj.id} />
      {obj.id === "sun" && <ScaleModel />}
      {MODELLED[obj.id] && (
        <div className={`mt-4 rounded-xl border p-3 ${MODELLED[obj.id] === "realmap" ? "border-white/10" : "border-dashed border-white/15"}`}>
          <p className="font-mono text-[10px] tracking-[0.2em] text-dim">{t(MODELLED[obj.id] === "realmap" ? "model.realTitle" : "model.title")}</p>
          <p className="mt-1 text-[12px] leading-relaxed text-soft">{t(`model.${MODELLED[obj.id]}`)}</p>
        </div>
      )}
      {obj.fact && (
        <div className="mt-4 rounded-xl border border-white/8 bg-white/[0.03] p-3">
          <p className="font-mono text-[10px] tracking-[0.2em] text-flare">{t("panel.fact")}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-soft">{obj.fact}</p>
        </div>
      )}
    </>
  );
}

/** Where the info card sits after being dragged; kept between objects. */
const cardOffset = { x: 0, y: 0 };
const cardMode: { value: "compact" | "expanded" | "explorer" } = { value: "compact" };

/** Other objects on the same scale, one tap away. */
function Related({ id }: { id: string }) {
  const select = useCosmos((s) => s.select);
  const { lang, t } = useLang();
  const here = CATALOG_BY_ID[id];
  if (!here) return null;
  const items = objectsForScale(here.scale)
    .filter((o) => o.id !== id)
    .slice(0, 8)
    .map((o) => localizeObject(o, lang));
  if (!items.length) return null;
  return (
    <div className="mt-5 border-t border-white/8 pt-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-flare">{t("card.related")}</p>
      <ul className="mt-1.5">
        {items.map((o) => (
          <li key={o.id}>
            <button type="button" onClick={() => select(o.id)} className="flex min-h-10 w-full items-center gap-3 rounded-lg px-1 text-left transition hover:bg-white/[0.06]">
              <Dot color={o.accent} />
              <span className="min-w-0 flex-1 truncate text-[13.5px] text-star">{o.name}</span>
              <span className="truncate text-[11.5px] text-dim">{o.kind}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function InfoCard({ obj, phone }: { obj: CosmicObject; phone: boolean }) {
  const select = useCosmos((s) => s.select);
  const refocus = useCosmos((s) => s.refocus);
  const cycle = useCosmos((s) => s.cycleSelection);
  const { t } = useLang();
  // Phones start as a short card over the scene; tap or swipe up for everything.
  const [expanded, setExpanded] = useState(false);
  // Larger screens: Compact (name and two key figures), Details (everything) or Explorer (also related objects).
  const [mode, setModeState] = useState(cardMode.value);
  const setMode = (m: typeof mode) => {
    cardMode.value = m;
    setModeState(m);
  };
  const open = phone ? expanded : mode !== "compact";
  const showRelated = phone ? expanded : mode === "explorer";
  const drag = useRef<{ y: number } | null>(null);
  const card = useRef<HTMLElement>(null);
  const move = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [offset, setOffset] = useState(cardOffset);

  // A bigger mode must not push a moved card past the bottom of the window.
  useEffect(() => {
    if (phone) return;
    const id = requestAnimationFrame(() => {
      const el = card.current;
      if (!el) return;
      const over = el.getBoundingClientRect().bottom - (window.innerHeight - 16);
      if (over > 0 && offset.y > 0) {
        const y = Math.max(0, offset.y - over);
        setOffset((o) => ({ ...o, y }));
        cardOffset.y = y;
      }
    });
    return () => cancelAnimationFrame(id);
  }, [mode, open, phone]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Drag the card by its header (larger screens), kept inside the window. */
  const onMoveStart = (e: React.PointerEvent) => {
    if (phone || (e.target as HTMLElement).closest("button")) return;
    move.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMoveDrag = (e: React.PointerEvent) => {
    const m = move.current;
    const el = card.current;
    if (!m || !el) return;
    const r = el.getBoundingClientRect();
    const baseLeft = r.left - offset.x;
    const baseTop = r.top - offset.y;
    const nx = Math.min(window.innerWidth - 80 - baseLeft, Math.max(80 - r.width - baseLeft, m.ox + e.clientX - m.x));
    const ny = Math.min(window.innerHeight - 60 - baseTop, Math.max(-baseTop + 70, m.oy + e.clientY - m.y));
    setOffset({ x: nx, y: ny });
  };
  const onMoveEnd = () => {
    if (move.current) { cardOffset.x = offset.x; cardOffset.y = offset.y; }
    move.current = null;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (phone) drag.current = { y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dy = e.clientY - d.y;
    if (dy < -24) setExpanded(true);
    else if (dy > 24) {
      if (expanded) setExpanded(false);
      else select(null);
    }
  };

  return (
    <article
      ref={card}
      key={obj.id}
      className="glass animate-fade-up pointer-events-auto relative flex max-h-full flex-col overflow-hidden rounded-2xl"
      style={phone ? undefined : { translate: `${offset.x}px ${offset.y}px` }}
      aria-labelledby="info-title"
    >
      <div
        className={`relative ${phone ? "touch-none px-4 pb-3 pt-2" : "cursor-grab touch-none px-5 pb-4 pt-5 active:cursor-grabbing"}`}
        onPointerDown={(e) => {
          onPointerDown(e);
          onMoveStart(e);
        }}
        onPointerMove={onMoveDrag}
        onPointerUp={(e) => {
          onPointerUp(e);
          onMoveEnd();
        }}
        onPointerCancel={() => {
          drag.current = null;
          move.current = null;
        }}
        title={phone ? undefined : t("card.drag")}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-40"
          style={{ background: `radial-gradient(120% 100% at 0% 0%, ${obj.accent}55, transparent 70%)` }}
          aria-hidden
        />
        {phone && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="relative mx-auto mb-1.5 block h-4 w-14"
            aria-label={expanded ? t("panel.collapse") : t("panel.expand")}
          >
            <span className="mx-auto block h-1 w-10 rounded-full bg-white/25" />
          </button>
        )}
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-dim">
              <Dot color={obj.accent} active /> <span className="truncate">{obj.kind}</span>
            </p>
            <h2 id="info-title" className={`mt-1.5 font-display font-medium leading-tight text-star ${phone ? "text-[22px]" : "mt-2 text-[28px]"}`}>
              {obj.name}
            </h2>
          </div>
          <div className="flex shrink-0 items-center">
            <FavoriteButton id={obj.id} />
            <button
              type="button"
              onClick={() => select(null)}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-dim transition hover:bg-white/8 hover:text-star"
              aria-label={t("panel.close")}
            >
              <X size={16} />
            </button>
          </div>
        </div>
        <p className={`relative mt-1.5 leading-relaxed text-soft ${phone ? "text-[13px]" : "mt-2 text-sm"} ${phone && !expanded ? "line-clamp-2" : ""}`}>{obj.tagline}</p>
        {!phone && !open && obj.stats.length > 0 && (
          <dl className="relative mt-3 grid grid-cols-2 gap-x-4">
            {obj.stats.slice(0, 2).map((st) => (
              <div key={st.label}>
                <dt className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-dim">{st.label}</dt>
                <dd className="mt-0.5 text-[14px] font-medium text-star">{st.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {!phone && (
          <div role="radiogroup" aria-label={obj.name} className="relative mt-3 flex rounded-xl bg-white/[0.06] p-0.5">
            {(["compact", "expanded", "explorer"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => setMode(m)}
                className={`min-h-8 flex-1 rounded-[10px] px-1 text-[12px] font-medium transition ${mode === m ? "bg-white/[0.16] text-star" : "text-dim hover:text-star"}`}
              >
                {t(`card.${m}`)}
              </button>
            ))}
          </div>
        )}
      </div>
      {open && (
        <>
          <div className="hairline" />
          <div className={`no-scrollbar overflow-y-auto overscroll-contain ${phone ? "px-4 py-3" : "px-5 py-4"}`}>
            <InfoBody obj={obj} />
            {showRelated && <PlanetExplorer id={obj.id} />}
            {showRelated && obj.id === "sgr-a" && <BlackHoleExplorer />}
            {showRelated && <Related id={obj.id} />}
          </div>
        </>
      )}
      <div className="hairline" />
      <div className="flex items-center justify-between px-2 py-1.5 sm:px-3 sm:py-2.5">
        <button type="button" onClick={() => cycle(-1)} className="grid h-9 w-9 place-items-center rounded-full text-dim transition hover:bg-white/8 hover:text-star" aria-label={t("panel.prev")}>
          <ChevronLeft size={16} />
        </button>
        <div className="flex min-w-0 items-center">
          {phone && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs text-soft transition hover:bg-white/8 hover:text-star"
              aria-expanded={expanded}
            >
              <ChevronDown size={14} className={`transition ${expanded ? "" : "rotate-180"}`} /> {expanded ? t("panel.collapse") : t("panel.expand")}
            </button>
          )}
          <button type="button" onClick={refocus} className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs text-soft transition hover:bg-white/8 hover:text-star" aria-label={t("panel.recentre")}>
            <Crosshair size={14} /> <span className={phone ? "sr-only" : ""}>{t("panel.recentre")}</span>
          </button>
          <ShareButton id={obj.id} compact={phone} />
        </div>
        <button type="button" onClick={() => cycle(1)} className="grid h-9 w-9 place-items-center rounded-full text-dim transition hover:bg-white/8 hover:text-star" aria-label={t("panel.next")}>
          <ChevronRight size={16} />
        </button>
      </div>
    </article>
  );
}

/** Right column on desktop, bottom sheet on mobile. */
export function SidePanel() {
  const phone = useIsPhone();
  const report = useReportInset("info", "bottom");
  const selectedId = useCosmos((s) => s.selectedId);
  const phase = useCosmos((s) => s.phase);
  const tour = useCosmos((s) => s.tour.active);
  const { lang } = useLang();
  const raw = selectedId ? CATALOG_BY_ID[selectedId] : null;
  const obj = raw ? localizeObject(raw, lang) : null;
  const hidden = phase === "out" || (tour && !obj);

  return (
    <aside
      className={`pointer-events-none absolute z-20 transition-opacity duration-300 ${hidden ? "opacity-0 [&_*]:!pointer-events-none" : "opacity-100"}
        inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] mx-auto max-h-[68dvh] max-w-[560px]
        md:relative md:inset-auto md:bottom-auto md:mx-0 md:h-full md:max-h-full md:w-full md:max-w-none`}
    >
      <div ref={phone && obj ? report : undefined} className="flex h-full max-h-[inherit] flex-col justify-end md:justify-start">
        {obj ? <InfoCard key={obj.id} obj={obj} phone={phone} /> : <div className="hidden h-full md:block"><ExploreList /></div>}
      </div>
    </aside>
  );
}
