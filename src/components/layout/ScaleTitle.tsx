import { ChevronDown } from "lucide-react";
import { SCALE_BY_ID, SCALES } from "@/data/scales";
import { useCosmos } from "@/store/cosmos";
import { useUi } from "@/store/ui";
import { useLang } from "@/i18n";
import { localizeScale } from "@/i18n/content";

/** Whether the scale card has something to show (no object selected, no tour, not mid-transition). */
export function useScaleCardVisible() {
  const scale = useCosmos((s) => s.scale);
  const phase = useCosmos((s) => s.phase);
  const selected = useCosmos((s) => s.selectedId);
  const tour = useCosmos((s) => s.tour.active);
  return scale !== "journey" && phase !== "out" && !selected && !tour;
}

/**
 * Left column, bottom: the current layer's name and scale. Compact by default
 * (eyebrow, name, size); "More" adds the description, the how-to hint and the
 * note about what is real and what is drawn.
 */
export function ScaleTitle() {
  const scale = useCosmos((s) => s.scale);
  const expanded = useUi((s) => s.infoExpanded);
  const setExpanded = useUi((s) => s.setInfoExpanded);
  const { lang, t, num } = useLang();
  const visible = useScaleCardVisible();
  if (!visible) return null;
  const def = localizeScale(SCALE_BY_ID[scale], lang);

  return (
    <section key={scale} aria-live="polite" aria-labelledby="scale-title" className="glass animate-fade-up pointer-events-auto flex min-h-0 flex-col overflow-hidden rounded-2xl">
      <div className="shrink-0 px-4 pb-3 pt-3.5">
        <p className="truncate font-mono text-[10px] tracking-[0.2em] text-flare">
          {t("scale.label")} {num(String(def.index + 1).padStart(2, "0"))} / {num(String(SCALES.length).padStart(2, "0"))} · {def.spanLy.toUpperCase()}
        </p>
        <h1 id="scale-title" className="mt-1.5 font-display text-[24px] font-medium leading-[1.1] tracking-tight text-star [text-wrap:balance]">
          {def.name}
        </h1>
        <p className="mt-1 text-[13.5px] leading-snug text-soft">{def.span}</p>
      </div>
      {expanded && (
        <div className="nb-scroll min-h-0 overflow-y-auto border-t border-white/8 px-4 py-3 text-[13px] leading-[1.6] text-soft">
          <p>{def.description}</p>
          <p className="mt-2.5 text-[12px] leading-relaxed text-dim">{def.note}</p>
          <p className="mt-2.5 text-[11.5px] text-faint">{scale === "sky" ? t("scale.hintSky") : t("scale.hint")}</p>
        </div>
      )}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className="flex min-h-10 shrink-0 items-center justify-center gap-1.5 border-t border-white/8 text-[12px] font-medium text-dim transition hover:bg-white/[0.05] hover:text-star"
      >
        <ChevronDown size={14} className={`transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} aria-hidden />
        {expanded ? t("info.less") : t("info.more")}
      </button>
    </section>
  );
}
