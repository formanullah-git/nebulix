import { rememberScale } from "@/lib/visits";
import { useEffect, useState } from "react";
import { CosmosCanvas } from "@/components/cosmos/CosmosCanvas";
import { resetClockToNow } from "@/lib/clock";
import { SCALES } from "@/data/scales";
import { useCosmos } from "@/store/cosmos";
import { TopBar } from "./TopBar";
import { MobileScaleNav, ScaleRail } from "./ScaleNav";
import { ScaleTitle, useScaleCardVisible } from "./ScaleTitle";
import { SidePanel } from "./SidePanel";
import { ControlCenter } from "./ControlCenter";
import { ToolsPanel } from "./ToolsPanel";
import { LoadingPill } from "./LoadingPill";
import { SceneGuard } from "./SceneGuard";
import "@/store/library";
import { saveScreenshot } from "@/lib/saveScreenshot";
import { useApplySettings } from "@/lib/applySettings";
import { TimeControls } from "./TimeControls";
import { CreditsOverlay, EdgeHint, HelpOverlay, TransitionVeil } from "./Overlays";
import { Intro } from "./Intro";
import { LabelLayer } from "./LabelLayer";
import { ObserverPicker } from "./ObserverPicker";
import { TourCard, TourController } from "./Tour";
import { SearchPalette } from "./SearchPalette";
import { JourneyHud, JourneyStory } from "./JourneyPanel";
import { clock } from "@/lib/clock";
import { readDeepLink } from "@/lib/deeplink";
import { setAmbientScale, startAmbient, stopAmbient } from "@/lib/audio";
import { SCALE_BY_ID } from "@/data/scales";
import { X, ImageDown } from "lucide-react";
import { useReportInset } from "@/lib/uiInsets";
import { mergeRefs, useHudVar } from "@/lib/hudLayout";
import { useUi } from "@/store/ui";

interface KeyHandlers {
  toggleHelp: () => void;
  closeOverlays: () => void;
  openSearch: () => void;
}

function useKeyboard({ toggleHelp, closeOverlays, openSearch }: KeyHandlers) {
  // Remember the layer for "continue where you left off" on the next visit.
  useEffect(
    () =>
      useCosmos.subscribe((st, prev) => {
        if (st.introDone && (st.scale !== prev.scale || !prev.introDone)) rememberScale(st.scale);
      }),
    [],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Escape closes the top-most floating surface even while typing in one of its fields.
      if (e.key === "Escape" && useUi.getState().closeTop()) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      const st = useCosmos.getState();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!st.introDone) return;
      const k = e.key;
      if (st.photoMode) {
        if (k === "Escape" || k === "p" || k === "P") st.setPhotoMode(false);
        return;
      }
      if (k >= "1" && k <= String(SCALES.length)) st.goToScale(SCALES[Number(k) - 1].id);
      else if (k === "-" || k === "_") st.stepScale(1);
      else if (k === "=" || k === "+") st.stepScale(-1);
      else if (k === "]") st.cycleSelection(1);
      else if (k === "[") st.cycleSelection(-1);
      else if (k === "/") {
        e.preventDefault();
        openSearch();
      } else if (k === "Escape") {
        // One press closes one thing (surfaces were handled above): the tour, else the selection.
        closeOverlays();
        if (st.tour.active) st.endTour();
        else st.select(null);
      } else if (k === "h" || k === "H") st.goHome();
      else if (k === " ") {
        e.preventDefault();
        if (st.tour.active) st.tourPlaying(!st.tour.playing);
        else st.toggle("paused");
      } else if (k === "ArrowRight") st.setSpeed(st.speedIndex + 1);
      else if (k === "ArrowLeft") st.setSpeed(st.speedIndex - 1);
      else if (k === "r" || k === "R") st.toggle("reverse");
      else if (k === "n" || k === "N") resetClockToNow();
      else if (k === "l" || k === "L") st.cycleLabels();
      else if (k === "o" || k === "O") st.toggle("showOrbits");
      else if (k === "c" || k === "C") st.toggle("cinematic");
      else if (k === "p" || k === "P") st.setPhotoMode(true);
      else if ((k === "s" || k === "S") && st.scale === "solar") st.setTrueScale(!st.trueScale);
      else if (k === "m" || k === "M") st.toggle("sound");
      else if (k === "t" || k === "T") (st.tour.active ? st.endTour : st.startTour)();
      else if (k === "?") toggleHelp();
      else if (k === "f" || k === "F") {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen?.().catch(() => {});
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleHelp, closeOverlays, openSearch]);
}

function PhotoHint() {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const id = window.setTimeout(() => setShow(false), 2500);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <div className={`pointer-events-none absolute left-1/2 top-6 z-40 -translate-x-1/2 transition-opacity duration-700 ${show ? "opacity-100" : "opacity-0"}`}>
      <p className="glass rounded-full px-4 py-2 text-xs text-soft">
        Photo mode · tap ✕ or press Esc to exit
      </p>
    </div>
  );
}

/** Keeps the generative soundtrack in step with the sound toggle and current scale. */
function useAmbientSound() {
  const sound = useCosmos((s) => s.sound);
  const scale = useCosmos((s) => s.scale);
  useEffect(() => {
    if (sound) startAmbient(SCALE_BY_ID[useCosmos.getState().scale].index);
    else stopAmbient();
  }, [sound]);
  useEffect(() => {
    if (sound) setAmbientScale(SCALE_BY_ID[scale].index);
  }, [sound, scale]);
  useEffect(() => () => stopAmbient(), []);
}

/** Opens a shared link (?focus=…&t=…) straight at its object and time. */
function useDeepLink() {
  useEffect(() => {
    const dl = readDeepLink();
    if (dl.jd !== null) clock.jd = dl.jd;
    if (dl.focus) {
      const st = useCosmos.getState();
      st.enter();
      const id = dl.focus;
      window.setTimeout(() => useCosmos.getState().flyTo(id), 600);
    }
  }, []);
}

/** Which card sits at the bottom of the left column (desktop), if any. */
function useLeftCard(): "journey" | "scale" | null {
  const scale = useCosmos((s) => s.scale);
  const scaleCard = useScaleCardVisible();
  return scale === "journey" ? "journey" : scaleCard ? "scale" : null;
}

/**
 * Right-hand dock (desktop): holds exactly one panel, the Control Center,
 * Compare/Measure, or the object card / "In this view" list, between the
 * command bar and the bottom stack. On phones those are bottom sheets.
 */
function RightDock() {
  const controlOpen = useUi((s) => s.controlOpen);
  const tools = useUi((s) => s.tools);
  return (
    <div className="pointer-events-none absolute inset-0 md:inset-auto md:bottom-[calc(var(--hud-bottom,0px)+36px)] md:right-6 md:top-[calc(var(--hud-top,84px)+12px)] md:z-20 md:flex md:w-[340px] md:flex-col">
      {controlOpen ? <ControlCenter /> : tools ? <ToolsPanel /> : <SidePanel />}
    </div>
  );
}

export function CosmosShell() {
  useApplySettings();
  const introDone = useCosmos((s) => s.introDone);
  const photoMode = useCosmos((s) => s.photoMode);
  const overlay = useUi((s) => s.overlay);
  const openOverlay = useUi((s) => s.openOverlay);
  const closeOverlay = useUi((s) => s.closeOverlay);
  const [storyNonce, setStoryNonce] = useState(0);
  const storyActive = useCosmos((s) => s.storyActive);
  const selectedId = useCosmos((s) => s.selectedId);
  const leftCard = useLeftCard();
  const topVar = useHudVar("--hud-top", "bottom");
  const bottomVar = useHudVar("--hud-bottom", "height");
  const reportTop = useReportInset("hud-top", "top");

  useAmbientSound();
  useDeepLink();
  useKeyboard({
    toggleHelp: () => (useUi.getState().overlay === "help" ? closeOverlay() : openOverlay("help")),
    closeOverlays: closeOverlay,
    openSearch: () => openOverlay("search"),
  });

  const uiVisible = introDone && !photoMode;

  return (
    <main className="relative h-full w-full select-none overflow-hidden bg-void text-star">
      <SceneGuard>
        <CosmosCanvas />
      </SceneGuard>
      <div className={`transition-opacity duration-500 ${photoMode ? "opacity-0" : "opacity-100"}`}>
        <LabelLayer />
      </div>
      <TourController />

      <div data-hud-root className={`transition-opacity duration-700 ${uiVisible ? "opacity-100" : "pointer-events-none opacity-0"}`}>
        {/* Top stack: command bar, then on phones the layer switcher, place picker and time controls, in normal flow. */}
        <div
          ref={mergeRefs(topVar, reportTop)}
          className="pointer-events-none absolute inset-x-0 top-0 z-[35] flex flex-col items-center gap-2 px-3 pb-1 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5 md:pt-5"
        >
          <div className="w-full">
            <TopBar
              onHelp={() => openOverlay("help")}
              helpOpen={overlay === "help"}
              onSearch={() => openOverlay("search")}
              onCredits={() => openOverlay("credits")}
            />
          </div>
          <MobileScaleNav />
          <div className="pointer-events-auto flex flex-col items-center gap-2 md:hidden">
            <ObserverPicker />
            <TimeControls />
          </div>
        </div>

        {/* Left column (desktop): layer rail, then the layer or journey card. */}
        <div className="pointer-events-none absolute bottom-6 left-6 top-[calc(var(--hud-top,84px)+12px)] z-20 hidden w-[300px] flex-col gap-3 md:flex">
          <div className="flex min-h-0 flex-1 flex-col justify-center">
            <ScaleRail />
          </div>
          {leftCard === "journey" && <JourneyHud onStory={() => setStoryNonce((n) => n + 1)} hidden={storyActive || !!selectedId} />}
          {leftCard === "scale" && (
            <div className="hidden min-h-0 lg:flex lg:flex-col">
              <ScaleTitle />
            </div>
          )}
        </div>

        <RightDock />
        <LoadingPill />

        {/* Bottom stack: story / tour cards and the time bar, stacked so they never overlap; starts right of the left card. */}
        <div
          ref={bottomVar}
          className={`pointer-events-none absolute inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-center gap-2 md:bottom-6 md:right-6 ${
            leftCard === "journey" ? "md:left-[340px]" : leftCard === "scale" ? "md:left-6 lg:left-[340px]" : "md:left-6"
          }`}
        >
          <JourneyStory startNonce={storyNonce} />
          <TourCard />
          <div className="pointer-events-auto hidden md:block">
            <ObserverPicker />
          </div>
          <div className="pointer-events-auto hidden max-w-full md:block">
            <TimeControls />
          </div>
        </div>

        {/* Phones: the journey card sits at the bottom when nothing else is there. */}
        {leftCard === "journey" && !storyActive && !selectedId && (
          <div className="pointer-events-none absolute inset-x-2 bottom-2 z-20 flex justify-center md:hidden">
            <JourneyHud onStory={() => setStoryNonce((n) => n + 1)} hidden={false} />
          </div>
        )}
        <EdgeHint />
      </div>

      {photoMode && <PhotoHint />}
      {photoMode && (
        <button
          type="button"
          onClick={() => useCosmos.getState().setPhotoMode(false)}
          aria-label="Exit photo mode"
          className="absolute right-3 top-3 z-40 grid h-10 w-10 place-items-center rounded-full bg-black/30 text-white/60 backdrop-blur transition hover:text-white"
        >
          <X size={18} />
        </button>
      )}
      {photoMode && (
        <button
          type="button"
          onClick={() => void saveScreenshot("Screenshot")}
          aria-label="Save screenshot"
          className="absolute right-16 top-3 z-40 grid h-10 w-10 place-items-center rounded-full bg-black/30 text-white/60 backdrop-blur transition hover:text-white"
        >
          <ImageDown size={18} />
        </button>
      )}
      <TransitionVeil />
      {overlay === "help" && <HelpOverlay onClose={closeOverlay} onCredits={() => openOverlay("credits")} />}
      {overlay === "credits" && <CreditsOverlay onClose={closeOverlay} />}
      {overlay === "search" && <SearchPalette onClose={closeOverlay} />}
      <Intro onCredits={() => openOverlay("credits")} />
    </main>
  );
}
