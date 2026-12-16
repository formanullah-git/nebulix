import { useEffect, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Compass, Crosshair, Globe2, Pause, Play, X } from "lucide-react";
import { useIsPhone } from "@/hooks/useIsPhone";
import { useReportInset } from "@/lib/uiInsets";
import { useUi } from "@/store/ui";
import { JOURNEY_STORY, type JourneyShot } from "@/data/journeyStory";
import { SCALE_BY_ID, SCALES } from "@/data/scales";
import { clock } from "@/lib/clock";
import { AU_PER_YEAR, GALACTIC_YEAR_MYR, LY_PER_YEAR, journey, solarEnlargement } from "@/lib/galacticOrbit";
import { useCosmos } from "@/store/cosmos";
import { compressAU } from "@/lib/astro";
import { useLang } from "@/i18n";
import { localizeScale } from "@/i18n/content";

/** Points the camera for a story beat. */
function shoot(shot: JourneyShot) {
  // Camera moves only: the info card stays closed so the story card isn't covered.
  const st = useCosmos.getState();
  if (shot === "galaxy") st.goHome();
  else if (shot === "centre") st.follow("galactic-center");
  else if (st.followId !== "journey-sun" || st.selectedId) st.follow("journey-sun");
}

const fmt = (n: number, digits = 0) => n.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });

/** Live readout of the two clocks, real distances and the display scale. */
function Readout({ mini = false }: { mini?: boolean }) {
  const speedIndex = useCosmos((s) => s.speedIndex);
  const { t, num } = useLang();
  const [, tick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), 120);
    return () => window.clearInterval(id);
  }, []);

  const planetYears = (clock.jd - journey.startJd) / 365.25;
  const gy = journey.galacticYears;
  const ly = Math.abs(gy) * LY_PER_YEAR;
  const travelled = ly < 0.05 ? t("unit.au", undefined, { n: fmt(Math.abs(gy) * AU_PER_YEAR) }) : t("unit.ly", undefined, { n: fmt(ly, ly < 10 ? 2 : 0) });
  const galElapsed = Math.abs(gy) >= 1e6 ? t("unit.myr", undefined, { n: fmt(gy / 1e6, 1) }) : t("unit.yr", undefined, { n: fmt(gy) });
  const ypsVal = journey.yearsPerSecond;
  const yps = ypsVal >= 1e6 ? t("unit.myr", undefined, { n: fmt(ypsVal / 1e6, 2) }) : t("unit.yr", undefined, { n: fmt(ypsVal) });
  const lap = (gy / (GALACTIC_YEAR_MYR * 1e6)) * 100;
  const enlarged = Math.round(solarEnlargement(compressAU(30.07)) / 1000) * 1000;

  const Row = ({ k, v, accent }: { k: string; v: string; accent?: boolean }) => (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-dim">{k}</dt>
      <dd className={`font-mono tabular-nums ${accent ? "text-flare" : "text-star"}`}>{num(v)}</dd>
    </div>
  );

  if (mini) {
    return (
      <dl className="grid grid-cols-2 gap-x-3 text-[11px]">
        <div className="min-w-0">
          <dt className="truncate text-dim">{t("journey.galacticClock")}</dt>
          <dd className="truncate font-mono tabular-nums text-flare">{num(t("journey.perSecond", undefined, { n: yps }))}</dd>
        </div>
        <div className="min-w-0">
          <dt className="truncate text-dim">{t("journey.travelled")}</dt>
          <dd className="truncate font-mono tabular-nums text-star">{num(travelled)}</dd>
        </div>
      </dl>
    );
  }

  return (
    <div className="grid gap-3 text-[12px]">
      <div>
        <p className="font-mono text-[10px] tracking-[0.18em] text-accent">{t("journey.planetClock").toUpperCase()}</p>
        <dl className="mt-1 grid gap-0.5">
          <Row k={t("time.speed")} v={t(`speed.${speedIndex}`)} />
          <Row k={t("journey.elapsed")} v={t("unit.yr", undefined, { n: fmt(planetYears, 1) })} />
        </dl>
      </div>
      <div>
        <p className="font-mono text-[10px] tracking-[0.18em] text-flare">{t("journey.galacticClock").toUpperCase()}</p>
        <dl className="mt-1 grid gap-0.5">
          <Row k={t("time.speed")} v={t("journey.perSecond", undefined, { n: yps })} accent />
          <Row k={t("journey.elapsed")} v={galElapsed} />
          <Row k={t("journey.travelled")} v={travelled} />
          <Row k={t("journey.lap")} v={`${fmt(lap, lap < 1 ? 3 : 1)}%`} />
        </dl>
      </div>
      <dl className="grid gap-0.5 border-t border-white/8 pt-2">
        <Row k={t("journey.speed")} v="230 km/s · 828,000 km/h" />
      </dl>
      <p className="text-[11px] leading-relaxed text-faint">{t("journey.enlarged", undefined, { n: fmt(enlarged) })}</p>
    </div>
  );
}

/** Bottom-left panel for the "Solar System in Motion" layer (a compact card on phones). */
export function JourneyHud({ onStory, hidden = false }: { onStory: () => void; hidden?: boolean }) {
  const scale = useCosmos((s) => s.scale);
  const selected = useCosmos((s) => s.selectedId);
  const followId = useCosmos((s) => s.followId);
  const phone = useIsPhone();
  const [phoneOpen, setPhoneOpen] = useState(false);
  const deskOpen = useUi((s) => s.infoExpanded);
  const setDeskOpen = useUi((s) => s.setInfoExpanded);
  const open = phone ? phoneOpen : deskOpen;
  const setOpen = (v: boolean) => (phone ? setPhoneOpen(v) : setDeskOpen(v));
  const report = useReportInset("journey-hud", "bottom", phone && scale === "journey" && !hidden);
  const { lang, t, num } = useLang();
  if (scale !== "journey") return null;
  const def = localizeScale(SCALE_BY_ID.journey, lang);
  const following = followId === "journey-sun" || selected === "journey-sun";
  const chip = "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition";

  return (
    <section ref={report} className="glass animate-fade-up pointer-events-auto flex min-h-0 w-full max-w-[420px] flex-col rounded-2xl p-3 md:max-w-none md:p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-mono text-[10px] tracking-[0.22em] text-flare">
            {t("scale.label")} {num(String(def.index + 1).padStart(2, "0"))} / {num(String(SCALES.length).padStart(2, "0"))} · {t("journey.eyebrow")}
          </p>
          <h1 className="mt-1 font-display text-[18px] font-medium leading-tight text-star md:text-[22px]">{def.name}</h1>
        </div>
        {(
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={t("journey.details")}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-dim transition hover:bg-white/8 hover:text-star"
          >
            <ChevronDown size={16} className={`transition ${open ? "" : "rotate-180"}`} />
          </button>
        )}
      </div>
      <div className="nb-scroll mt-2.5 min-h-0 overflow-y-auto md:mt-3">{open ? <Readout /> : <Readout mini />}</div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => useCosmos.getState().follow("journey-sun")}
          aria-pressed={following}
          className={`${chip} ${following ? "border-flare/50 bg-flare/15 text-flare" : "border-white/12 text-soft hover:bg-white/8 hover:text-star"}`}
        >
          <Crosshair size={13} /> {t("journey.follow")}
        </button>
        <button type="button" onClick={() => useCosmos.getState().goHome()} className={`${chip} border-white/12 text-soft hover:bg-white/8 hover:text-star`}>
          <Globe2 size={13} /> {t("journey.wide")}
        </button>
        <button type="button" onClick={onStory} className={`${chip} border-white/12 text-soft hover:bg-white/8 hover:text-star`}>
          <Compass size={13} /> {t("journey.replay")}
        </button>
      </div>
    </section>
  );
}

/** Narrated camera story; starts automatically when the layer opens. */
export function JourneyStory({ startNonce }: { startNonce: number }) {
  const scale = useCosmos((s) => s.scale);
  const phase = useCosmos((s) => s.phase);
  const tourActive = useCosmos((s) => s.tour.active);
  const phone = useIsPhone();
  const [step, setStep] = useState(0);
  const [active, setActive] = useState(false);
  const [playing, setPlaying] = useState(true);

  // Start when the layer finishes opening (unless the main tour is driving), or on request.
  useEffect(() => {
    if (scale === "journey" && phase === "idle" && !useCosmos.getState().tour.active) {
      setStep(0);
      setPlaying(true);
      setActive(true);
    }
    if (scale !== "journey") setActive(false);
  }, [scale, phase === "idle", startNonce]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (tourActive) setActive(false);
  }, [tourActive]);

  useEffect(() => {
    useCosmos.setState({ storyActive: active });
  }, [active]);

  useEffect(() => {
    if (active) shoot(JOURNEY_STORY[step].shot);
  }, [active, step]);

  useEffect(() => {
    if (!active || !playing) return;
    const id = window.setTimeout(() => {
      if (step + 1 < JOURNEY_STORY.length) setStep(step + 1);
      else setActive(false);
    }, JOURNEY_STORY[step].seconds * 1000 + 1500);
    return () => window.clearTimeout(id);
  }, [active, playing, step]);

  // Grabbing the view pauses the story.
  useEffect(() => {
    if (!active) return;
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.tagName === "CANVAS") setPlaying(false);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [active]);

  if (!active || scale !== "journey") return null;
  return <StoryCard step={step} setStep={setStep} playing={playing} setPlaying={setPlaying} close={() => setActive(false)} phone={phone} />;
}

function StoryCard({
  step,
  setStep,
  playing,
  setPlaying,
  close,
  phone,
}: {
  step: number;
  setStep: (n: number) => void;
  playing: boolean;
  setPlaying: (v: boolean) => void;
  close: () => void;
  phone: boolean;
}) {
  const { lang, t, num } = useLang();
  const report = useReportInset("story", "bottom", phone);
  const setActive = (v: boolean) => !v && close();
  const beat = JOURNEY_STORY[step];
  const last = step === JOURNEY_STORY.length - 1;

  return (
    <div className="pointer-events-none flex w-full justify-center">
      <div ref={report} className="glass animate-fade-up pointer-events-auto w-full max-w-xl overflow-hidden rounded-2xl">
        {/* Only the contents change per beat: the card itself stays put, so the camera framing does not jump. */}
        <div key={step} className="animate-fade-in">
        <div className="h-0.5 w-full bg-white/8">
          <div
            className="h-full origin-left bg-flare"
            style={{ animation: `nb-progress ${beat.seconds + 1.5}s linear both`, animationPlayState: playing ? "running" : "paused" }}
          />
        </div>
        <div className="px-4 pb-2.5 pt-3 md:px-5 md:pb-3 md:pt-4">
          <p className="font-mono text-[10px] tracking-[0.22em] text-flare">
            {t("journey.story")} · {num(step + 1)} / {num(JOURNEY_STORY.length)}
          </p>
          <h2 className="mt-1 font-display text-[17px] leading-snug text-star md:text-xl">{beat.title[lang]}</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-soft md:mt-1.5 md:text-[13px]">{beat.text[lang]}</p>
        </div>
        </div>
        <div className="flex items-center justify-between border-t border-white/8 px-2 py-1.5">
          <button
            type="button"
            onClick={() => setStep(Math.max(0, step - 1))}
            disabled={step === 0}
            className="grid h-9 w-9 place-items-center rounded-full text-dim transition hover:bg-white/8 hover:text-star disabled:opacity-30"
            aria-label={t("panel.prev")}
          >
            <ChevronLeft size={16} />
          </button>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setPlaying(!playing)} className="inline-flex h-9 items-center gap-2 rounded-full px-4 text-xs text-soft transition hover:bg-white/8 hover:text-star">
              {playing ? <Pause size={14} /> : <Play size={14} />}
              {playing ? t("time.pause") : t("time.play")}
            </button>
            <button type="button" onClick={() => setActive(false)} className="inline-flex h-9 items-center gap-2 rounded-full px-4 text-xs text-dim transition hover:bg-white/8 hover:text-star">
              <X size={14} /> {t("help.close")}
            </button>
          </div>
          <button
            type="button"
            onClick={() => (last ? setActive(false) : setStep(step + 1))}
            className="grid h-9 w-9 place-items-center rounded-full text-dim transition hover:bg-white/8 hover:text-star"
            aria-label={t("panel.next")}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

