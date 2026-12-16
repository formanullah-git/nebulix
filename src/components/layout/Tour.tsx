import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { narrationWanted, onVoices, setNarrationWanted, speak, stopSpeaking, voiceFor } from "@/lib/narrate";
import { TOUR } from "@/data/tour";
import { useCosmos } from "@/store/cosmos";
import { useReportInset } from "@/lib/uiInsets";
import { useLang } from "@/i18n";

/** Extra seconds a step needs for the scale transition and camera flight. */
const stepDuration = (i: number) => {
  const prev = TOUR[i - 1];
  return TOUR[i].seconds + 1.8 + (prev && prev.scale !== TOUR[i].scale ? 1.8 : 0);
};

/** Drives the camera through the tour steps. */
export function TourController() {
  const active = useCosmos((s) => s.tour.active);
  const step = useCosmos((s) => s.tour.step);
  const playing = useCosmos((s) => s.tour.playing);

  useEffect(() => {
    if (!active) return;
    const def = TOUR[step];
    let cancelled = false;
    const timers: number[] = [];
    let unsub: (() => void) | null = null;

    const focus = () => {
      if (cancelled) return;
      const s = useCosmos.getState();
      if (def.speed !== undefined) s.setSpeed(def.speed);
      if (def.focus) s.select(def.focus);
      else s.goHome();
    };
    const go = () => {
      if (cancelled) return;
      const s = useCosmos.getState();
      if (s.scale === def.scale && s.phase === "idle") return focus();
      if (s.phase !== "idle") return void timers.push(window.setTimeout(go, 200));
      s.goToScale(def.scale);
      unsub = useCosmos.subscribe((n) => {
        if (n.scale === def.scale && n.phase === "idle") {
          unsub?.();
          unsub = null;
          timers.push(window.setTimeout(focus, 250));
        }
      });
    };
    go();
    return () => {
      cancelled = true;
      unsub?.();
      timers.forEach(clearTimeout);
    };
  }, [active, step]);

  useEffect(() => {
    if (!active || !playing) return;
    const id = window.setTimeout(() => {
      const s = useCosmos.getState();
      if (step + 1 < TOUR.length) s.tourStep(step + 1);
      else s.tourPlaying(false);
    }, stepDuration(step) * 1000);
    return () => window.clearTimeout(id);
  }, [active, playing, step]);

  // Grabbing the view pauses the tour.
  useEffect(() => {
    if (!active) return;
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.tagName === "CANVAS") useCosmos.getState().tourPlaying(false);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [active]);

  return null;
}

export function TourCard() {
  const active = useCosmos((s) => s.tour.active);
  if (!active) return null;
  return <TourCardInner />;
}

function TourCardInner() {
  const tour = useCosmos((s) => s.tour);
  const observer = useCosmos((s) => s.observer);
  const tourStep = useCosmos((s) => s.tourStep);
  const tourPlaying = useCosmos((s) => s.tourPlaying);
  const endTour = useCosmos((s) => s.endTour);
  const { lang, t, num } = useLang();
  const report = useReportInset("tour", "bottom");
  const def = TOUR[tour.step];
  const city = observer.name;
  const last = tour.step === TOUR.length - 1;
  const text = def.text[lang].replaceAll("{city}", city);

  // Narration with the device's own voices (only offered when it has one for this language).
  const [narrate, setNarrate] = useState(narrationWanted);
  const [hasVoice, setHasVoice] = useState(false);
  useEffect(() => onVoices(() => setHasVoice(!!voiceFor())), [lang]);
  useEffect(() => {
    if (narrate && hasVoice && tour.playing) speak(`${def.title[lang]}. ${text}`);
    else stopSpeaking();
  }, [narrate, hasVoice, tour.playing, tour.step, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopSpeaking(), []);

  return (
    <div className="pointer-events-none flex w-full justify-center">
      <div ref={report} className="glass animate-fade-up pointer-events-auto w-full max-w-xl overflow-hidden rounded-2xl">
        <div className="h-0.5 w-full bg-white/8">
          <div
            key={tour.step}
            className="h-full origin-left bg-flare"
            style={{
              animation: `nb-progress ${stepDuration(tour.step)}s linear both`,
              animationPlayState: tour.playing ? "running" : "paused",
            }}
          />
        </div>
        <div key={tour.step} className="animate-fade-in px-4 pb-2.5 pt-3 md:px-5 md:pb-3 md:pt-4">
          <p className="font-mono text-[10px] tracking-[0.22em] text-flare">
            {t("bar.tour").toUpperCase()} · {num(tour.step + 1)} / {num(TOUR.length)}
          </p>
          <h2 className="mt-1 font-display text-[17px] leading-snug text-star md:text-xl">{def.title[lang]}</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-soft md:mt-1.5 md:text-[13px]">{text}</p>
        </div>
        <div className="flex items-center justify-between border-t border-white/8 px-2 py-1.5">
          <button
            type="button"
            onClick={() => tourStep(Math.max(0, tour.step - 1))}
            disabled={tour.step === 0}
            className="grid h-9 w-9 place-items-center rounded-full text-dim transition hover:bg-white/8 hover:text-star disabled:opacity-30"
            aria-label={t("panel.prev")}
          >
            <ChevronLeft size={16} />
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => tourPlaying(!tour.playing)}
              className="inline-flex h-9 items-center gap-2 rounded-full px-4 text-xs text-soft transition hover:bg-white/8 hover:text-star"
            >
              {tour.playing ? <Pause size={14} /> : <Play size={14} />}
              {tour.playing ? t("time.pause") : t("time.play")}
            </button>
            {hasVoice && (
              <button
                type="button"
                aria-pressed={narrate}
                aria-label={t(narrate ? "tour.voiceOff" : "tour.voiceOn")}
                title={t(narrate ? "tour.voiceOff" : "tour.voiceOn")}
                onClick={() => {
                  setNarrationWanted(!narrate);
                  setNarrate(!narrate);
                }}
                className={`grid h-9 w-9 place-items-center rounded-full transition hover:bg-white/8 ${narrate ? "text-flare" : "text-dim hover:text-star"}`}
              >
                {narrate ? <Volume2 size={15} /> : <VolumeX size={15} />}
              </button>
            )}
            <button
              type="button"
              onClick={endTour}
              className="inline-flex h-9 items-center gap-2 rounded-full px-4 text-xs text-dim transition hover:bg-white/8 hover:text-star"
            >
              <X size={14} /> {t("help.close")}
            </button>
          </div>
          <button
            type="button"
            onClick={() => (last ? endTour() : tourStep(tour.step + 1))}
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
