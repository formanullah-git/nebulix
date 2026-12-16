import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, ChevronDown, Moon, Share2 } from "lucide-react";
import { reducedMotion, useSettings } from "@/store/settings";
import { SCALE_BY_ID, type ScaleId } from "@/data/scales";
import { localizeScale } from "@/i18n/content";
import { drawShareCard, shareImage } from "@/lib/shareCard";
import { placeFromTimeZone, tonightSky } from "@/lib/tonight";
import { readLast } from "@/lib/visits";
import { introFx } from "@/lib/introFx";
import { useCosmos } from "@/store/cosmos";
import { useLang } from "@/i18n";
import { Logo } from "./Logo";

/** The Sun's speed around the galaxy (km/s): the live counter on the entrance. */
const SUN_KMS = 230;

/** The city of the device's time zone (no location permission needed). */
function timeZoneCity() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    const city = tz.split("/").pop() ?? "";
    if (!city || !tz.includes("/") || /^(Etc|UTC|GMT)/i.test(tz)) return null;
    return city.replace(/_/g, " ");
  } catch {
    return null;
  }
}


/** Rows of the cosmic address, from you outward. Each one opens its layer. */
const ADDRESS: { key: string; size?: string; scale: ScaleId; select?: string }[] = [
  { key: "sky", scale: "sky" },
  { key: "earth", size: "size.earth", scale: "solar", select: "earth" },
  { key: "solar", size: "size.solar", scale: "solar" },
  { key: "orion", size: "size.orion", scale: "neighborhood" },
  { key: "milkyway", size: "size.milkyway", scale: "milkyway" },
  { key: "localgroup", size: "size.localgroup", scale: "localgroup" },
  { key: "laniakea", size: "size.laniakea", scale: "universe" },
  { key: "universe", size: "size.universe", scale: "universe" },
];

export function Intro({ onCredits }: { onCredits?: () => void }) {
  const introDone = useCosmos((s) => s.introDone);
  const startTour = useCosmos((s) => s.startTour);
  const { t, num } = useLang();
  const [gone, setGone] = useState(false);
  const [launching, setLaunching] = useState(false);
  const trigger = useRef<(() => void) | null>(null);
  const city = useMemo(() => timeZoneCity(), []);
  // Returning visitors get a quicker entrance and a way back to where they were.
  const last = useMemo(readLast, []);
  const [note, setNote] = useState("");
  const [addrOpen, setAddrOpen] = useState(false);
  const [skipped, setSkipped] = useState(false);
  // Opening animation: the full sequence on a first visit, a short one on return, none if switched off or if the person prefers reduced motion.
  const introSetting = useSettings((x) => x.intro);
  const mode = useMemo<"full" | "short" | "none">(() => {
    if (introSetting === "off" || reducedMotion()) return "none";
    if (introSetting === "short" || last) return "short";
    return "full";
  }, [introSetting, last]);
  // "Off" skips the entrance completely.
  useEffect(() => {
    if (introSetting === "off" && !useCosmos.getState().introDone) useCosmos.getState().enter();
  }, [introSetting]);

  /** The address as an image (with the live number at this moment), shared or saved. */
  const share = async () => {
    try {
      const km = Math.floor((SUN_KMS * performance.now()) / 1000).toLocaleString("en-US");
      const rows = ADDRESS.map((r, i) => ({
        name: i === 0 && city ? `${t("addr.sky")} · ${city}` : t(`addr.${r.key}`),
        size: r.size ? t(r.size) : t("intro.here"),
        here: i === 0,
      }));
      const blob = await drawShareCard({ title: t("share.title"), rows, footer: t("share.footer", undefined, { km }), tagline: t("share.tagline") });
      if ((await shareImage(blob, t("share.title"))) === "downloaded") {
        setNote(t("share.saved"));
        window.setTimeout(() => setNote(""), 2600);
      }
    } catch {
      /* sharing unavailable */
    }
  };

  useEffect(() => {
    if (!introDone) return;
    const id = window.setTimeout(() => setGone(true), 1200);
    return () => window.clearTimeout(id);
  }, [introDone]);

  // Enter launches from anywhere on the page, the same way as the button.
  useEffect(() => {
    if (introDone) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) trigger.current?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [introDone]);

  /** Collapse the page into a flash, then hand over to the camera's flight. */
  const launch = (go: () => void) => {
    if (launching || useCosmos.getState().introDone) return;
    setLaunching(true);
    const fromFov = 45 - introFx.charge * 6;
    try {
      navigator.vibrate?.(24);
    } catch {
      /* not supported */
    }
    window.setTimeout(
      () => {
        introFx.charge = 0;
        if (!reducedMotion()) {
          introFx.kickFrom = fromFov;
          introFx.launchedAt = performance.now();
        }
        go();
      },
      reducedMotion() ? 0 : 380,
    );
  };

  const enterAt = (scale: ScaleId, select?: string) =>
    launch(() => {
      const st = useCosmos.getState();
      st.enterAt(scale);
      if (select) st.select(select);
    });

  if (gone) return null;

  const [movingPre, movingPost] = t("intro.moving").split("{km}");

  return (
    <div
      className={`intro-root absolute inset-0 z-50 overflow-y-auto transition-opacity duration-[1200ms] ${introDone ? "pointer-events-none opacity-0" : "opacity-100"} ${launching ? "intro-launching" : ""} ${skipped ? "intro-skipped" : ""}`}
      style={{ "--tm": mode === "full" ? 1 : mode === "short" ? 0.3 : 0 } as CSSProperties}
    >
      <div className="intro-scrim" aria-hidden="true" />
      <div className="intro-flash" aria-hidden="true" />

      {/* Cinematic opening: darkness, orbital ring and wordmark, a light sweep, then the universe appears. */}
      {mode !== "none" && (
        <div className="intro-cine" aria-hidden="true">
          <div className="intro-stars" />
          <div className="intro-mark">
            <svg viewBox="0 0 120 120" className="intro-ring">
              <ellipse cx="60" cy="60" rx="52" ry="19" transform="rotate(-24 60 60)" fill="none" stroke="url(#ringGrad)" strokeWidth="1.6" />
              <defs>
                <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#d6b46a" stopOpacity="0" />
                  <stop offset="0.5" stopColor="#f5e3b3" />
                  <stop offset="1" stopColor="#d6b46a" stopOpacity="0.1" />
                </linearGradient>
              </defs>
            </svg>
            <span className="intro-orb" />
            <span className="intro-word">NEBULIX</span>
          </div>
          <div className="intro-sweep" />
        </div>
      )}

      {mode === "full" && !skipped && (
        <button type="button" onClick={() => setSkipped(true)} className="intro-skip glass pointer-events-auto absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-[70] rounded-full px-4 py-2 text-[13px] font-medium text-soft transition hover:text-star">
          {t("intro.skip")}
        </button>
      )}

      <div className="intro-content relative flex min-h-full flex-col">
        <header className="intro-rise flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-7 sm:pt-6" style={{ "--d": 0 } as CSSProperties}>
          <div className="flex items-center gap-2.5">
            <Logo size={30} />
            <span className="brand-word text-[13px] font-semibold tracking-[0.42em] text-star">NEBULIX</span>
          </div>
        </header>

        <main className="mx-auto my-auto flex w-full max-w-[34rem] flex-col items-start px-5 py-8 sm:px-8 md:items-start lg:max-w-[40rem]">
          <p className="intro-rise text-[12px] font-semibold uppercase tracking-[0.28em] text-flare" style={{ "--d": 1 } as CSSProperties}>
            {t("intro.tagline")}
          </p>
          <h1 className="intro-rise mt-3 text-[38px] font-semibold leading-[1.06] tracking-[-0.02em] text-star sm:text-[56px]" style={{ "--d": 2 } as CSSProperties}>
            {t("intro.headline")}
          </h1>
          <p className="intro-rise mt-4 max-w-md text-[16px] leading-relaxed text-soft" style={{ "--d": 3 } as CSSProperties}>
            {t("intro.sub")}
          </p>

          <div className="intro-rise mt-9 w-full" style={{ "--d": 4 } as CSSProperties}>
            <LaunchButton label={t("intro.hold")} hint={t("intro.orTap")} trigger={trigger} onLaunch={() => launch(() => useCosmos.getState().enter())} />
          </div>

          {/* Progressive disclosure: the address, tonight's sky and the live counter stay one tap away. */}
          <div className="intro-rise mt-6 w-full" style={{ "--d": 5 } as CSSProperties}>
            <button
              type="button"
              onClick={() => setAddrOpen((v) => !v)}
              aria-expanded={addrOpen}
              aria-controls="intro-address"
              className="inline-flex min-h-11 items-center gap-2 rounded-full text-[14px] font-medium text-soft transition hover:text-star"
            >
              <ChevronDown size={16} className={`text-flare transition-transform ${addrOpen ? "rotate-180" : ""}`} aria-hidden />
              {t(addrOpen ? "intro.addressClose" : "intro.addressOpen")}
            </button>
            {addrOpen && (
              <section id="intro-address" className="addr-panel menu-pop mt-2 w-full" aria-label={t("intro.address")}>
                <p className="text-[13.5px] leading-relaxed text-soft">
                  {movingPre}
                  <LiveKm num={num} />
                  {movingPost}{" "}
                  <button type="button" onClick={() => enterAt("journey")} className="inline-flex items-center gap-1 whitespace-nowrap text-flare underline-offset-4 hover:underline">
                    {t("intro.seeIt")} <ArrowRight size={13} />
                  </button>
                </p>
                <TonightLine onOpen={() => enterAt("sky")} />
                <div className="mb-2 mt-4 flex items-end justify-between gap-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-flare">{t("intro.address")}</p>
                  <button
                    type="button"
                    onClick={share}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/14 px-3 text-[12.5px] text-soft transition hover:border-flare/50 hover:text-star"
                  >
                    <Share2 size={13} /> {note || t("share.address")}
                  </button>
                </div>
                <ol className="addr-list relative">
                  <span className="addr-line" aria-hidden="true" />
                  {ADDRESS.map((row, i) => (
                    <li key={row.key} className="addr-row" style={{ "--i": i } as CSSProperties}>
                      <button
                        type="button"
                        onClick={() => enterAt(row.scale, row.select)}
                        className="group grid min-h-10 w-full grid-cols-[22px_1fr_auto] items-center gap-2 rounded-lg py-1 pr-1.5 text-left transition hover:bg-white/[0.06] focus-visible:bg-white/[0.08] focus-visible:outline-none"
                      >
                        <span className="grid place-items-center">
                          <span className={`addr-node ${i === 0 ? "here" : ""}`} />
                        </span>
                        <span className="min-w-0 truncate text-[15px] text-star">
                          {t(`addr.${row.key}`)}
                          {i === 0 && city && <span className="text-dim"> · {city}</span>}
                        </span>
                        {row.size ? <span className="font-mono text-[11.5px] text-dim">{t(row.size)}</span> : <span className="text-[12px] font-medium text-flare">{t("intro.here")}</span>}
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>

          <div className="intro-rise mt-5 flex flex-wrap items-center gap-x-5 gap-y-1" style={{ "--d": 6 } as CSSProperties}>
            {last && (
              <button type="button" onClick={() => enterAt(last.scale)} className="inline-flex min-h-10 items-center gap-1 text-[14px] text-flare underline-offset-4 hover:underline">
                {t("intro.continue", undefined, { layer: localizeScale(SCALE_BY_ID[last.scale]).name })} <ArrowRight size={13} />
              </button>
            )}
            <button type="button" onClick={startTour} className="min-h-10 text-[14px] text-soft underline-offset-4 transition hover:text-star hover:underline">
              {t("intro.tour")}
            </button>
            {onCredits && (
              <button type="button" onClick={onCredits} className="min-h-10 text-[13px] text-dim underline-offset-4 hover:text-soft hover:underline">
                {t("credits.title")}
              </button>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

/** Tonight over the device's time-zone city: Moon, bright planets, Venus as morning or evening star. */
function TonightLine({ onOpen }: { onOpen: () => void }) {
  const { t, num } = useLang();
  const info = useMemo(() => {
    const place = placeFromTimeZone();
    if (!place) return null;
    try {
      return { place, sky: tonightSky(place) };
    } catch {
      return null;
    }
  }, []);
  if (!info) return null;
  const { place, sky } = info;
  const time = (d: Date) => num(d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: place.tz }));
  const names = sky.planets.filter((id) => !(id === "venus" && sky.venus)).map((id) => t(`body.${id}`));
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} ${t("tonight.and")} ${names[names.length - 1]}` : names[0];
  const parts = [
    t("tonight.moon", undefined, { p: sky.moonPercent }) + (sky.moonRise ? ` (${t("tonight.moonRise", undefined, { time: time(sky.moonRise) })})` : ""),
  ];
  if (list) parts.push(t("tonight.up", undefined, { list }));
  else if (!sky.venus) parts.push(t("tonight.none"));
  if (sky.venus) parts.push(t(`tonight.${sky.venus}`));
  if (sky.sunset) parts.push(t("tonight.sunset", undefined, { time: time(sky.sunset) }));
  return (
    <button
      type="button"
      onClick={onOpen}
      className="animate-fade-up mt-3 flex max-w-md items-start gap-2 text-left text-[12.5px] leading-snug text-dim transition hover:text-soft [animation-delay:340ms]"
    >
      <Moon size={14} className="mt-0.5 shrink-0 text-flare" />
      <span>
        <span className="text-soft">{t("tonight.title", undefined, { city: place.name })}:</span> {parts.join(" · ")}
      </span>
    </button>
  );
}

/** Kilometres the Sun has carried us around the galaxy since the page opened (live). */
function LiveKm({ num }: { num: (s: string | number) => string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    let raf = 0;
    let last = "";
    const tick = () => {
      const km = Math.floor((SUN_KMS * performance.now()) / 1000).toLocaleString("en-US");
      if (km !== last && ref.current) ref.current.textContent = num(km);
      last = km;
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [num]);
  return <b ref={ref} className="font-mono font-medium tabular-nums text-star" />;
}

/**
 * Press and hold to charge (the 3D view spins up behind the page), let go early
 * to cancel. A quick tap, Enter or Space charges it automatically.
 */
function LaunchButton({
  label,
  hint,
  onLaunch,
  trigger,
}: {
  label: string;
  hint: string;
  onLaunch: () => void;
  trigger: { current: (() => void) | null };
}) {
  const ring = useRef<SVGCircleElement>(null);
  const core = useRef<HTMLSpanElement>(null);
  const state = useRef({ p: 0, mode: "idle" as "idle" | "hold" | "auto" | "drain", downAt: 0, last: 0, raf: 0, done: false });
  const C = 2 * Math.PI * 26;

  const draw = (p: number) => {
    introFx.charge = p;
    if (ring.current) ring.current.style.strokeDashoffset = String(C * (1 - p));
    if (core.current) core.current.style.transform = `scale(${1 + p * 1.8})`;
  };

  const loop = (now: number) => {
    const s = state.current;
    const dt = Math.min(0.1, (now - s.last) / 1000);
    s.last = now;
    if (s.mode === "hold") s.p += dt / 1.1;
    else if (s.mode === "auto") s.p += dt / 0.42;
    else if (s.mode === "drain") s.p -= dt / 0.45;
    s.p = Math.max(0, Math.min(1, s.p));
    draw(s.p);
    if (s.p >= 1 && !s.done) {
      s.done = true;
      s.mode = "idle";
      onLaunch();
      return;
    }
    if (s.mode === "drain" && s.p <= 0) s.mode = "idle";
    if (s.mode === "idle") return;
    s.raf = requestAnimationFrame(loop);
  };

  const run = (mode: "hold" | "auto" | "drain") => {
    const s = state.current;
    if (s.done) return;
    if (reducedMotion() && mode !== "drain") {
      s.done = true;
      onLaunch();
      return;
    }
    const wasIdle = s.mode === "idle";
    s.mode = mode;
    if (wasIdle) {
      s.last = performance.now();
      s.raf = requestAnimationFrame(loop);
    }
  };

  useEffect(() => {
    trigger.current = () => run("auto");
  });
  useEffect(
    () => () => {
      trigger.current = null;
      cancelAnimationFrame(state.current.raf);
      introFx.charge = 0;
    },
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const release = () => {
    const s = state.current;
    if (s.mode !== "hold") return;
    // A quick tap, or letting go when nearly full, finishes the launch; otherwise it cancels.
    const quick = performance.now() - s.downAt < 280;
    run(quick || s.p > 0.85 ? "auto" : "drain");
  };

  return (
    <button
      type="button"
      className="launch-btn group inline-flex items-center gap-3.5 rounded-full border border-white/15 bg-white/[0.05] py-2 pl-2 pr-6 backdrop-blur transition hover:border-flare/50 hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-flare"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        state.current.downAt = performance.now();
        e.currentTarget.setPointerCapture(e.pointerId);
        run("hold");
      }}
      onPointerUp={release}
      onPointerCancel={() => state.current.mode === "hold" && run("drain")}
      onClick={(e) => {
        // Keyboard and assistive-tech activation (no pointer press) launches directly.
        if (e.detail === 0) run("auto");
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="relative grid h-14 w-14 shrink-0 place-items-center">
        <svg viewBox="0 0 60 60" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="30" cy="30" r="26" fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="2" />
          <circle
            ref={ring}
            cx="30"
            cy="30"
            r="26"
            fill="none"
            stroke="var(--color-flare)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C}
          />
        </svg>
        <span ref={core} className="launch-core h-2.5 w-2.5 rounded-full bg-flare" />
      </span>
      <span className="text-left">
        <span className="block font-display text-[14px] tracking-[0.16em] text-star">{label}</span>
        <span className="mt-0.5 block text-[11.5px] text-dim">{hint}</span>
      </span>
    </button>
  );
}
