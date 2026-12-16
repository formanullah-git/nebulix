import { useEffect, useRef } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { SCALES } from "@/data/scales";
import { useUi } from "@/store/ui";
import { useCosmos } from "@/store/cosmos";
import { useLang } from "@/i18n";
import { localizeScale } from "@/i18n/content";

/** Desktop: the seven layers as a vertical glass rail in the left column. */
export function ScaleRail() {
  const scale = useCosmos((s) => s.scale);
  const pending = useCosmos((s) => s.pendingScale);
  const goToScale = useCosmos((s) => s.goToScale);
  const { lang, num } = useLang();
  const current = pending ?? scale;
  const scales = SCALES.map((s) => localizeScale(s, lang));

  return (
    <nav aria-label="Scale" className="glass pointer-events-auto w-max max-w-full rounded-2xl p-1.5">
      <ol className="flex flex-col gap-0.5">
        {scales.map((s) => {
          const active = s.id === current;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => goToScale(s.id)}
                aria-current={active ? "step" : undefined}
                className={`group flex w-full items-center gap-3 rounded-xl py-1.5 pl-2.5 pr-4 text-left transition ${active ? "bg-white/[0.1]" : "hover:bg-white/[0.06]"}`}
              >
                <span className={`relative grid h-[13px] w-[13px] shrink-0 place-items-center rounded-full border transition ${active ? "border-flare bg-flare/20" : "border-white/25 group-hover:border-white/60"}`}>
                  <span className={`h-[5px] w-[5px] rounded-full transition ${active ? "bg-flare shadow-[0_0_10px_2px_rgba(214,180,106,.6)]" : "bg-white/30"}`} />
                </span>
                <span className="min-w-0 leading-tight">
                  <span className={`rail-sub block font-mono text-[10px] tracking-[0.1em] transition ${active ? "text-flare" : "text-faint group-hover:text-dim"}`}>
                    {num(String(s.index + 1).padStart(2, "0"))} · {s.span.replace("≈ ", "")}
                  </span>
                  <span className={`block truncate text-[13px] transition ${active ? "font-medium text-star" : "text-soft group-hover:text-star"}`}>{s.name}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

const SCALE_MENU = "scale";

/** Phones: one compact "‹ 3/7 Layer name ›" control with a drop-down of every layer. Sits in the top stack. */
export function MobileScaleNav() {
  const scale = useCosmos((s) => s.scale);
  const pending = useCosmos((s) => s.pendingScale);
  const goToScale = useCosmos((s) => s.goToScale);
  const tour = useCosmos((s) => s.tour.active);
  const { lang, t, num } = useLang();
  const open = useUi((s) => s.menu === SCALE_MENU);
  const setMenu = useUi((s) => s.setMenu);
  const setOpen = (v: boolean | ((o: boolean) => boolean)) => setMenu((typeof v === "function" ? v(open) : v) ? SCALE_MENU : null);
  const wrap = useRef<HTMLDivElement>(null);
  const current = pending ?? scale;
  const scales = SCALES.map((s) => localizeScale(s, lang));
  const cur = scales.find((s) => s.id === current)!;
  const prev = scales[cur.index - 1];
  const next = scales[cur.index + 1];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setMenu(null);
    };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, [open, setMenu]);

  const arrow = "glass grid h-9 w-9 shrink-0 place-items-center rounded-full text-soft transition active:scale-95 disabled:opacity-30";

  return (
    <nav
      aria-label="Scale"
      ref={wrap as React.RefObject<HTMLElement>}
      className={`pointer-events-auto relative w-full transition-opacity md:hidden ${open ? "z-10" : ""} ${tour ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      <div className="flex items-center justify-center gap-1.5">
        <button type="button" className={arrow} onClick={() => prev && goToScale(prev.id)} disabled={!prev} aria-label={t("scale.prev")}>
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="listbox"
          className="glass flex h-9 min-w-0 max-w-[290px] flex-1 items-center justify-center gap-2 rounded-full px-3.5"
        >
          <span className="shrink-0 font-mono text-[10px] tracking-wider text-flare">
            {num(cur.index + 1)}/{num(scales.length)}
          </span>
          <span className="min-w-0 truncate font-display text-[13px] text-star">{cur.name}</span>
          <ChevronDown size={14} className={`shrink-0 text-dim transition ${open ? "rotate-180" : ""}`} />
        </button>
        <button type="button" className={arrow} onClick={() => next && goToScale(next.id)} disabled={!next} aria-label={t("scale.next")}>
          <ChevronRight size={16} />
        </button>
      </div>

      {open && (
        <div
          className="glass no-scrollbar animate-fade-up absolute inset-x-0 top-11 mx-auto max-h-[calc(100dvh-120px)] max-w-[360px] overflow-y-auto overscroll-contain rounded-2xl p-1.5 shadow-2xl"
          role="listbox"
          aria-label={t("scale.all")}
        >
          {scales.map((s) => {
            const active = s.id === current;
            return (
              <button
                key={s.id}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  goToScale(s.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition ${active ? "bg-white/8" : "hover:bg-white/6"}`}
              >
                <span className={`w-5 shrink-0 font-mono text-[11px] ${active ? "text-flare" : "text-faint"}`}>{num(s.index + 1)}</span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate font-display text-[14px] ${active ? "text-star" : "text-soft"}`}>{s.name}</span>
                  <span className="block truncate font-mono text-[10px] text-dim">{s.span.replace("≈ ", "")}</span>
                </span>
                {active && <Check size={14} className="shrink-0 text-flare" />}
              </button>
            );
          })}
        </div>
      )}
    </nav>
  );
}
