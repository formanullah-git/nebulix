import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Camera, ChevronDown, ChevronsDown, Crosshair, Gauge, Home, Layers, Pause, Play, RotateCcw, RotateCw, SlidersHorizontal, Sparkles, X, ZoomIn, ZoomOut } from "lucide-react";
import { ActionButton, Row, Seg, Slider, Switch } from "@/components/ui/controls";
import { useLang } from "@/i18n";
import { dateToJD, jdToDate } from "@/lib/astro";
import { cameraApi } from "@/lib/cameraApi";
import { clock, resetClockToNow } from "@/lib/clock";
import { useCosmos, SPEEDS } from "@/store/cosmos";
import { DEFAULTS, useSettings } from "@/store/settings";
import { useUi, type ControlTab } from "@/store/ui";

const TABS: { id: ControlTab; icon: typeof Camera; key: string }[] = [
  { id: "camera", icon: Camera, key: "cc.camera" },
  { id: "visual", icon: Sparkles, key: "cc.visual" },
  { id: "simulation", icon: Gauge, key: "cc.simulation" },
  { id: "graphics", icon: Layers, key: "cc.graphics" },
  { id: "preferences", icon: SlidersHorizontal, key: "cc.preferences" },
];

const pct = (v: number) => `${Math.round(v * 100)}%`;

function CameraTab() {
  const { t } = useLang();
  const s = useSettings();
  const goHome = useCosmos((x) => x.goHome);
  const refocus = useCosmos((x) => x.refocus);
  const hasSelection = useCosmos((x) => !!(x.selectedId ?? x.followId));
  return (
    <>
      <Section id="cam.move" title={t("ccs.move")}>
        <div className="grid grid-cols-3 gap-1.5 py-1">
          <Tile label={t("cam.zoomIn")} icon={<ZoomIn size={17} />} onClick={() => cameraApi.zoom(0.7)} />
          <Tile label={t("cam.zoomOut")} icon={<ZoomOut size={17} />} onClick={() => cameraApi.zoom(1 / 0.7)} />
          <Tile label={t("cam.reset")} icon={<Home size={17} />} onClick={goHome} />
          <Tile label={t("cam.rotateLeft")} icon={<RotateCcw size={17} />} onClick={() => cameraApi.rotate(0.35)} />
          <Tile label={t("cam.rotateRight")} icon={<RotateCw size={17} />} onClick={() => cameraApi.rotate(-0.35)} />
          <Tile label={t("cam.focus")} icon={<Crosshair size={17} />} onClick={refocus} disabled={!hasSelection} />
        </div>
      </Section>
      <Section id="cam.behaviour" title={t("ccs.behaviour")}>
        <Slider label={t("cam.speed")} value={s.cameraSpeed} min={0.4} max={2} step={0.1} onChange={(v) => s.set("cameraSpeed", v)} format={(v) => `${v.toFixed(1)}×`} />
        <Switch label={t("cam.autoRotate")} hint={t("cam.autoRotateHint")} checked={s.autoRotate} onChange={(v) => s.set("autoRotate", v)} />
        <Switch label={t("cam.track")} hint={t("cam.trackHint")} checked={s.trackSelected} onChange={(v) => s.set("trackSelected", v)} />
      </Section>
    </>
  );
}

function VisualTab() {
  const { t } = useLang();
  const s = useSettings();
  const labelMode = useCosmos((x) => x.labelMode);
  const showOrbits = useCosmos((x) => x.showOrbits);
  const scale = useCosmos((x) => x.scale);
  const trueScale = useCosmos((x) => x.trueScale);
  const setTrueScale = useCosmos((x) => x.setTrueScale);
  const cinematic = useCosmos((x) => x.cinematic);
  return (
    <>
      <Section id="vis.scene" title={t("ccs.scene")}>
      <Slider label={t("vis.stars")} value={s.starDensity} min={0.1} max={1} onChange={(v) => s.set("starDensity", v)} format={pct} />
      <Slider label={t("vis.nebula")} value={s.nebula} min={0} max={1.5} onChange={(v) => s.set("nebula", v)} format={pct} />
      <Slider label={t("vis.background")} value={s.background} min={0.4} max={1.6} onChange={(v) => s.set("background", v)} format={pct} />
      <Slider label={t("vis.bloom")} value={cinematic && s.effects !== "minimal" ? s.bloom : 0} min={0} max={1.6} onChange={(v) => s.set("bloom", v)} format={pct} />
      </Section>
      <Section id="vis.overlays" title={t("ccs.overlays")}>
      <Seg
        label={t("view.labels")}
        value={labelMode}
        options={[
          { value: "all", label: t("labels.all") },
          { value: "main", label: t("labels.main") },
          { value: "off", label: t("labels.off") },
        ]}
        onChange={(v) => useCosmos.setState({ labelMode: v, showLabels: v !== "off" })}
      />
      <Switch label={t("view.orbits")} checked={showOrbits} onChange={(v) => useCosmos.setState({ showOrbits: v })} />
      <Switch label={t("vis.constellations")} checked={s.constellations} onChange={(v) => s.set("constellations", v)} />
      <Switch label={t("vis.atmosphere")} checked={s.atmosphere} onChange={(v) => s.set("atmosphere", v)} />
      {scale === "solar" && <Switch label={t("vis.trueScale")} hint={t("vis.trueScaleHint")} checked={trueScale} onChange={setTrueScale} />}
      </Section>
    </>
  );
}

function SimulationTab() {
  const { t } = useLang();
  const paused = useCosmos((x) => x.paused);
  const reverse = useCosmos((x) => x.reverse);
  const speedIndex = useCosmos((x) => x.speedIndex);
  const setSpeed = useCosmos((x) => x.setSpeed);
  const toggle = useCosmos((x) => x.toggle);
  const [date, setDate] = useState(() => jdToDate(clock.jd).toISOString().slice(0, 10));
  // Keep the date field in step with the running clock (a few times a second, while open).
  const editing = useRef(false);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!editing.current) setDate(jdToDate(clock.jd).toISOString().slice(0, 10));
    }, 500);
    return () => window.clearInterval(id);
  }, []);
  return (
    <>
      <Section id="sim.playback" title={t("ccs.playback")}>
      <Row>
        <ActionButton label={paused ? t("sim.play") : t("sim.pause")} icon={paused ? <Play size={16} /> : <Pause size={16} />} onClick={() => toggle("paused")} />
        <ActionButton label={t("sim.now")} icon={<ChevronsDown size={16} className="rotate-90" />} onClick={resetClockToNow} />
      </Row>
      <Slider label={t("sim.speed")} value={speedIndex} min={0} max={SPEEDS.length - 1} step={1} onChange={(v) => setSpeed(v)} format={(v) => t(`speed.${v}`, SPEEDS[v].label)} />
      <Switch label={t("sim.reverse")} checked={reverse} onChange={() => toggle("reverse")} />
      </Section>
      <Section id="sim.travel" title={t("ccs.travel")}>
      <div className="py-1.5">
        <label htmlFor="cc-date" className="text-[13.5px] text-soft">
          {t("sim.timeTravel")}
        </label>
        <input
          id="cc-date"
          type="date"
          value={date}
          min="1800-01-01"
          max="2050-12-31"
          onFocus={() => (editing.current = true)}
          onBlur={() => (editing.current = false)}
          onChange={(e) => {
            setDate(e.target.value);
            const d = new Date(`${e.target.value}T12:00:00Z`);
            if (!Number.isNaN(d.getTime()) && d.getUTCFullYear() >= 1800 && d.getUTCFullYear() <= 2050) clock.jd = dateToJD(d);
          }}
          className="mt-1.5 h-11 w-full rounded-xl border border-white/12 bg-white/[0.06] px-3 font-mono text-[13px] text-star [color-scheme:dark]"
        />
        <p className="mt-1 text-[11.5px] leading-snug text-faint">{t("sim.dateHint")}</p>
      </div>
      </Section>
    </>
  );
}

function GraphicsTab() {
  const { t } = useLang();
  const s = useSettings();
  const o = (...vals: string[]) => vals.map((v) => ({ value: v, label: t(`opt.${v}`) }));
  return (
    <>
      <Section id="gfx.perf" title={t("ccs.performance")}>
      <Seg label={t("gfx.quality")} value={s.quality} options={o("auto", "low", "medium", "high", "ultra") as { value: typeof s.quality; label: string }[]} onChange={(v) => s.set("quality", v)} hint={t("gfx.hint")} />
      <Seg label={t("gfx.rendering")} value={s.rendering} options={o("performance", "balanced", "quality") as { value: typeof s.rendering; label: string }[]} onChange={(v) => s.set("rendering", v)} />
      <Seg label={t("gfx.fps")} value={s.fps} options={[{ value: "auto", label: t("opt.auto") }, { value: "30", label: "30" }, { value: "60", label: "60" }]} onChange={(v) => s.set("fps", v)} />
      </Section>
      <Section id="gfx.image" title={t("ccs.image")}>
      <Seg label={t("gfx.effects")} value={s.effects} options={o("minimal", "standard", "cinematic") as { value: typeof s.effects; label: string }[]} onChange={(v) => s.set("effects", v)} />
      <Seg label={t("gfx.aa")} value={s.antialias} options={o("auto", "on", "off") as { value: typeof s.antialias; label: string }[]} onChange={(v) => s.set("antialias", v)} />
    </Section>
    </>
  );
}

function PreferencesTab() {
  const { t } = useLang();
  const s = useSettings();
  const [done, setDone] = useState(false);
  return (
    <>
      <Section id="pref.general" title={t("ccs.language")}>
      <Seg label={t("pref.intro")} value={s.intro} options={[{ value: "full", label: t("opt.full") }, { value: "short", label: t("opt.short") }, { value: "off", label: t("opt.off") }]} onChange={(v) => s.set("intro", v)} />
      </Section>
      <Section id="pref.a11y" title={t("ccs.accessibility")}>
      <Seg label={t("pref.motion")} value={s.motion} options={[{ value: "system", label: t("opt.system") }, { value: "reduced", label: t("opt.reduced") }, { value: "full", label: t("opt.full") }]} onChange={(v) => s.set("motion", v)} />
      <Switch label={t("pref.contrast")} hint={t("pref.contrastHint")} checked={s.highContrast} onChange={(v) => s.set("highContrast", v)} />
      </Section>
      <div className="border-t border-white/8 pb-1 pt-3">
        <ActionButton
          label={done ? t("pref.resetDone") : t("pref.reset")}
          icon={<RotateCcw size={15} />}
          onClick={() => {
            s.reset();
            useCosmos.setState({ labelMode: "main", showOrbits: true, cinematic: true });
            setDone(true);
            window.setTimeout(() => setDone(false), 2000);
          }}
        />
        <p className="mt-2 text-[11.5px] text-faint">{t("pref.saved")}</p>
      </div>
    </>
  );
}

/** A collapsible group of settings. Open/closed state is remembered for the session. */
function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const collapsed = useUi((s) => !!s.collapsed[id]);
  const toggle = useUi((s) => s.toggleSection);
  const bodyId = useId();
  return (
    <section className="border-t border-white/8 first:border-t-0">
      <h3>
        <button
          type="button"
          onClick={() => toggle(id)}
          aria-expanded={!collapsed}
          aria-controls={bodyId}
          className="flex min-h-10 w-full items-center justify-between gap-2 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-faint transition hover:text-soft"
        >
          {title}
          <ChevronDown size={14} className={`transition-transform duration-200 ${collapsed ? "-rotate-90" : ""}`} aria-hidden />
        </button>
      </h3>
      <div id={bodyId} hidden={collapsed} className="pb-2">
        {children}
      </div>
    </section>
  );
}

/** Square icon-over-label action (camera moves). */
function Tile({ label, icon, onClick, disabled }: { label: string; icon: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-xl bg-white/[0.07] px-1 text-[11.5px] font-medium leading-tight text-soft transition hover:bg-white/[0.13] hover:text-star active:scale-[0.97] disabled:opacity-40"
    >
      {icon}
      <span className="max-w-full text-center">{label}</span>
    </button>
  );
}

/**
 * Control Center. On larger screens it sits in the right-hand dock (see
 * CosmosShell), sized to its contents; on phones it is a bottom sheet.
 * Escape is handled centrally (closes the top-most surface).
 */
export function ControlCenter() {
  const open = useUi((s) => s.controlOpen);
  const tab = useUi((s) => s.tab);
  const setTab = useUi((s) => s.setTab);
  const close = useUi((s) => s.closeControl);
  const { t } = useLang();
  const panel = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (open) panel.current?.focus({ preventScroll: true });
  }, [open]);

  if (!open) return null;
  const body = { camera: <CameraTab />, visual: <VisualTab />, simulation: <SimulationTab />, graphics: <GraphicsTab />, preferences: <PreferencesTab /> }[tab];
  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = (i + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length;
    setTab(TABS[n].id);
    tabRefs.current[n]?.focus();
  };
  return (
    <>
      <div className="sheet-backdrop absolute inset-0 z-40 md:hidden" onPointerDown={close} aria-hidden />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-label={t("cc.title")}
        style={{ outline: "none" }}
        className="glass dock-pop pointer-events-auto absolute inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-40 flex max-h-[min(78dvh,calc(100dvh-var(--hud-top,64px)-8px))] flex-col overflow-hidden rounded-3xl outline-none md:relative md:inset-auto md:bottom-auto md:z-auto md:max-h-full md:w-full"
      >
        <span className="mx-auto mt-2 block h-1 w-10 shrink-0 rounded-full bg-white/25 md:hidden" aria-hidden />
        <div className="flex shrink-0 items-center justify-between gap-2 py-1 pl-4 pr-1.5 md:pt-1.5">
          <h2 className="text-[15px] font-semibold text-star">{t("cc.title")}</h2>
          <button type="button" onClick={close} aria-label={t("cc.close")} className="grid h-10 w-10 place-items-center rounded-full text-dim transition hover:bg-white/10 hover:text-star">
            <X size={17} />
          </button>
        </div>
        <div role="tablist" aria-label={t("cc.title")} className="mx-3 mb-2 grid shrink-0 grid-cols-5 gap-0.5 rounded-2xl bg-white/[0.06] p-1">
          {TABS.map(({ id, icon: Icon, key }, i) => (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`cc-tab-${id}`}
              aria-selected={tab === id}
              aria-controls="cc-panel"
              tabIndex={tab === id ? 0 : -1}
              onClick={() => setTab(id)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[10.5px] font-medium leading-tight transition ${
                tab === id ? "bg-white/[0.16] text-star shadow-[0_1px_0_rgb(255_255_255/0.12)_inset]" : "text-dim hover:text-star"
              }`}
            >
              <Icon size={15} aria-hidden />
              <span className="max-w-full truncate">{t(key)}</span>
            </button>
          ))}
        </div>
        <div id="cc-panel" role="tabpanel" aria-labelledby={`cc-tab-${tab}`} className="nb-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3">
          {body}
        </div>
      </div>
    </>
  );
}

export { DEFAULTS };
