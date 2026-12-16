import { useEffect, useMemo, useState } from "react";
import { ImageDown, Orbit, Ruler, Scale3d, Camera, Compass, Eye, Globe2, Info, Keyboard, Maximize2, Menu as MenuIcon, Minimize2, MoreHorizontal, Search, Settings, SlidersHorizontal, Telescope, Volume2, VolumeX } from "lucide-react";
import { Menu, type MenuGroup } from "@/components/ui/Menu";
import { SCALES } from "@/data/scales";
import { saveScreenshot } from "@/lib/saveScreenshot";
import { useLang } from "@/i18n";
import { localizeScale } from "@/i18n/content";
import { useCosmos } from "@/store/cosmos";
import { useSettings } from "@/store/settings";
import { useUi } from "@/store/ui";
import { Logo } from "./Logo";
import { OBJECTS_MENU, ObjectsMenu } from "./ObjectsMenu";

interface Props {
  onHelp: () => void;
  helpOpen: boolean;
  onSearch: () => void;
  onCredits: () => void;
}

function useFullscreen() {
  const [fullscreen, setFullscreen] = useState(false);
  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  const toggle = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  };
  return { fullscreen, toggle, supported: typeof document !== "undefined" && !!document.documentElement.requestFullscreen };
}

/** The three view presets, each a combination of real settings. */
function usePresets() {
  const labelMode = useCosmos((s) => s.labelMode);
  const showOrbits = useCosmos((s) => s.showOrbits);
  const cinematic = useCosmos((s) => s.cinematic);
  const effects = useSettings((s) => s.effects);
  const setSetting = useSettings((s) => s.set);
  const current: "cinematic" | "scientific" | "minimal" | null =
    cinematic && effects === "cinematic" && labelMode === "main" && showOrbits
      ? "cinematic"
      : cinematic && effects === "standard" && labelMode === "all" && showOrbits
        ? "scientific"
        : (!cinematic || effects === "minimal") && labelMode === "off" && !showOrbits
          ? "minimal"
          : null;
  const apply = (p: "cinematic" | "scientific" | "minimal") => {
    if (p === "cinematic") {
      setSetting("effects", "cinematic");
      useCosmos.setState({ cinematic: true, labelMode: "main", showLabels: true, showOrbits: true });
    } else if (p === "scientific") {
      setSetting("effects", "standard");
      useCosmos.setState({ cinematic: true, labelMode: "all", showLabels: true, showOrbits: true });
    } else {
      setSetting("effects", "minimal");
      useCosmos.setState({ labelMode: "off", showLabels: false, showOrbits: false });
    }
  };
  return { current, apply };
}

function useMenuGroups({ onHelp, onCredits }: Props) {
  const { lang, t } = useLang();
  const scale = useCosmos((s) => s.scale);
  const goToScale = useCosmos((s) => s.goToScale);
  const tourActive = useCosmos((s) => s.tour.active);
  const startTour = useCosmos((s) => s.startTour);
  const endTour = useCosmos((s) => s.endTour);
  const sound = useCosmos((s) => s.sound);
  const toggle = useCosmos((s) => s.toggle);
  const setPhotoMode = useCosmos((s) => s.setPhotoMode);
  const openControl = useUi((s) => s.openControl);
  const presets = usePresets();
  const fs = useFullscreen();

  return useMemo(() => {
    const explore: MenuGroup[] = [
      {
        entries: SCALES.map((sc, i) => ({
          label: localizeScale(sc, lang).name,
          hint: String(i + 1),
          kind: "radio" as const,
          checked: scale === sc.id,
          onSelect: () => goToScale(sc.id),
        })),
      },
      { entries: [{ label: tourActive ? t("tour.stop", "Stop guided tour") : t("bar.tour"), icon: <Compass size={16} />, hint: "T", onSelect: tourActive ? endTour : startTour }] },
    ];
    const view: MenuGroup[] = [
      {
        entries: (["cinematic", "scientific", "minimal"] as const).map((p) => ({
          label: t(`view.${p}`),
          kind: "radio" as const,
          checked: presets.current === p,
          onSelect: () => presets.apply(p),
        })),
      },
    ];
    const settings: MenuGroup[] = [
      {
        entries: [
          { label: t("set.graphics"), onSelect: () => openControl("graphics") },
          { label: t("set.animation"), onSelect: () => openControl("preferences") },
          { label: t("set.accessibility"), onSelect: () => openControl("preferences") },
          { label: t("set.preferences"), onSelect: () => openControl("preferences") },
        ],
      },
    ];
    const more: MenuGroup[] = [
      {
        entries: [
          { label: t("key.photo"), icon: <Camera size={16} />, hint: "P", onSelect: () => setPhotoMode(true) },
          { label: t("shot.save"), icon: <ImageDown size={16} />, onSelect: () => void saveScreenshot(t("shot.save")) },
          { label: t("bar.sound"), icon: sound ? <Volume2 size={16} /> : <VolumeX size={16} />, hint: "M", kind: "check" as const, checked: sound, stay: true, onSelect: () => toggle("sound") },
          ...(fs.supported
            ? [{ label: fs.fullscreen ? t("bar.exitFullscreen") : t("bar.fullscreen"), icon: fs.fullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />, hint: "F", onSelect: fs.toggle }]
            : []),
          { label: t("bar.help"), icon: <Keyboard size={16} />, hint: "?", onSelect: onHelp },
          { label: t("credits.title"), icon: <Info size={16} />, onSelect: onCredits },
        ],
      },
    ];
    return { explore, view, settings, more };
  }, [lang, scale, tourActive, sound, presets.current, fs.fullscreen, fs.supported]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** A floating Liquid Glass command bar. On phones it collapses to Search, Controls and one Menu. */
export function TopBar(props: Props) {
  const { t, lang } = useLang();
  const goHome = useCosmos((s) => s.goHome);
  const g = useMenuGroups(props);
  const controlOpen = useUi((s) => s.controlOpen);
  const openControl = useUi((s) => s.openControl);
  const closeControl = useUi((s) => s.closeControl);
  const toggleControl = () => (controlOpen ? closeControl() : openControl());
  const setMenu = useUi((s) => s.setMenu);
  const openTools = useUi((s) => s.openTools);

  const controlsButton = (
    <button
      type="button"
      onClick={toggleControl}
      aria-pressed={controlOpen}
      aria-label={t("nav.controls")}
      title={t("nav.controls")}
      className={`inline-flex h-10 items-center gap-1.5 rounded-full px-0 text-[13px] font-medium transition hover:bg-white/10 hover:text-star max-xl:w-10 max-xl:justify-center xl:px-3.5 ${controlOpen ? "bg-flare/15 text-flare" : "text-soft"}`}
    >
      <SlidersHorizontal size={16} aria-hidden />
      <span className="max-xl:hidden">{t("nav.controls")}</span>
    </button>
  );
  const searchButton = (
    <button
      type="button"
      onClick={props.onSearch}
      aria-label={t("key.search")}
      title={`${t("key.search")} (/)`}
      className="grid h-10 w-10 place-items-center rounded-full text-soft transition hover:bg-white/10 hover:text-star"
    >
      <Search size={17} aria-hidden />
    </button>
  );
  const sep = <span className="mx-0.5 h-5 w-px shrink-0 bg-white/12" aria-hidden />;

  return (
    <header className="pointer-events-none relative flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={goHome}
        className="pointer-events-auto flex min-w-0 shrink-0 items-center gap-2.5 rounded-full py-1 pr-2 text-left"
        aria-label={t("bar.reset")}
      >
        <Logo />
        <span className="leading-tight max-[374px]:hidden">
          <span className="block text-[14px] font-semibold tracking-[0.3em] text-star sm:text-[15px]">NEBULIX</span>
          <span className="hidden text-[10px] font-medium uppercase tracking-[0.2em] text-dim md:block">{t("nav.live")}</span>
        </span>
      </button>

      {/* Desktop and tablet */}
      <nav aria-label="Main" className="glass pointer-events-auto hidden items-center gap-0.5 rounded-full p-1 md:flex">
        {searchButton}
        {sep}
        <Menu id="explore" label={t("nav.explore")} icon={<Telescope size={16} aria-hidden />} groups={g.explore} collapse />
        <ObjectsMenu />
        <Menu id="view" label={t("nav.view")} icon={<Eye size={16} aria-hidden />} groups={g.view} collapse />
        {sep}
        <Menu id="settings" label={t("nav.settings")} icon={<Settings size={16} aria-hidden />} groups={g.settings} iconOnly align="right" />
        {controlsButton}
        <Menu id="more" label={t("nav.more")} icon={<MoreHorizontal size={17} aria-hidden />} groups={g.more} iconOnly align="right" />
      </nav>

      {/* Phones */}
      <nav aria-label="Main" className="glass pointer-events-auto flex items-center gap-0.5 rounded-full p-1 md:hidden">
        {searchButton}
        {controlsButton}
        <Menu
          id="phone"
          label={t("nav.menu")}
          icon={<MenuIcon size={17} aria-hidden />}
          iconOnly
          align="right"
          groups={[
            { title: t("nav.explore"), entries: g.explore[0].entries },
            {
              title: t("nav.objects"),
              entries: [
                { label: t("obj.browse"), icon: <Orbit size={16} />, stay: true, onSelect: () => setMenu(OBJECTS_MENU) },
                { label: t("tools.compare"), icon: <Scale3d size={16} />, onSelect: () => openTools("compare") },
                { label: t("tools.measure"), icon: <Ruler size={16} />, onSelect: () => openTools("measure") },
              ],
            },
            { title: t("nav.view"), entries: g.view[0].entries },
            { title: t("nav.settings"), entries: g.settings[0].entries },
            { title: t("nav.more"), entries: [...g.explore[1].entries, ...g.more[0].entries] },
          ]}
        />
      </nav>
      <span className="sr-only" lang={lang}>
        <Globe2 aria-hidden />
      </span>
    </header>
  );
}
