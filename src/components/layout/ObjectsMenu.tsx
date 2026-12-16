import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, History, Orbit, Ruler, Scale3d, Search, Star, X } from "lucide-react";
import { CATALOG, type CosmicObject } from "@/data/catalog";
import { isSheetViewport, PopoverSurface, useOutsidePress, usePopoverPlacement } from "@/components/ui/Popover";
import { useLang } from "@/i18n";
import { useCosmos } from "@/store/cosmos";
import { useLibrary } from "@/store/library";
import { useUi } from "@/store/ui";

export const OBJECTS_MENU = "objects";

type GroupId = "planets" | "moons" | "stars" | "craft" | "deep";
const GROUPS: GroupId[] = ["planets", "moons", "stars", "craft", "deep"];

/** Copies of the Sun shown in other layers ("you are here" markers) are listed once, as the Sun. */
const SKIP = new Set(["sun-local", "sun-mw"]);

/** Sorts a catalogue entry into one of the menu's groups (null: not listed, e.g. My Sky duplicates). */
function groupOf(o: CosmicObject): GroupId | null {
  if (o.id.startsWith("sky-") || SKIP.has(o.id)) return null;
  const k = o.kind.toLowerCase();
  if (/\bmoon\b|satellite of/.test(k)) return "moons";
  if (/planet/.test(k)) return "planets";
  if (o.id === "sun" || o.scale === "neighborhood") return "stars";
  if (o.scale === "solar") return "craft";
  return "deep";
}

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

/** "Objects" in the command bar: search plus every object, grouped, with favourites and recent ones first. */
export function ObjectsMenu() {
  const { t, lang } = useLang();
  const open = useUi((s) => s.menu === OBJECTS_MENU);
  const setMenu = useUi((s) => s.setMenu);
  const openTools = useUi((s) => s.openTools);
  const flyTo = useCosmos((s) => s.flyTo);
  const selectedId = useCosmos((s) => s.selectedId);
  const favorites = useLibrary((s) => s.favorites);
  const recent = useLibrary((s) => s.recent);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const panelId = useId();
  const [q, setQ] = useState("");
  const { style, sheet } = usePopoverPlacement(open, trigger, panel, "left");

  const close = useCallback(
    (refocus = false) => {
      setMenu(null);
      if (refocus) trigger.current?.focus();
    },
    [setMenu],
  );
  const closeQuietly = useCallback(() => close(false), [close]);
  useOutsidePress(open, [trigger, panel], closeQuietly);

  // Fresh search each time; focus the field on desktop (on phones it would pop the keyboard over the list).
  useEffect(() => {
    if (!open) return;
    setQ("");
    if (!isSheetViewport()) requestAnimationFrame(() => input.current?.focus());
  }, [open]);

  const index = useMemo(
    () =>
      CATALOG.flatMap((o) => {
        const g = groupOf(o);
        if (!g) return [];
        return [{ o, g, name: o.name, kind: o.kind, hay: norm(`${o.name} ${o.kind}`) }];
      }),
    [lang],
  );
  const byId = useMemo(() => new Map(index.map((x) => [x.o.id, x])), [index]);
  type Item = (typeof index)[number];

  const sections = useMemo(() => {
    const n = norm(q.trim());
    const words = n ? n.split(/\s+/) : [];
    const match = (x: Item) => words.every((w) => x.hay.includes(w));
    const out: { id: string; title: string; icon?: "star" | "recent"; items: Item[] }[] = [];
    if (!n) {
      const fav = favorites.map((id) => byId.get(id)).filter(Boolean) as Item[];
      const rec = recent.filter((id) => !favorites.includes(id)).map((id) => byId.get(id)).filter(Boolean) as Item[];
      if (fav.length) out.push({ id: "fav", title: t("lib.favorites"), icon: "star", items: fav.slice(0, 6) });
      if (rec.length) out.push({ id: "recent", title: t("lib.recent"), icon: "recent", items: rec.slice(0, 5) });
    }
    for (const g of GROUPS) {
      const items = index.filter((x) => x.g === g && match(x));
      if (items.length) out.push({ id: g, title: t(`objgroup.${g}`), items });
    }
    return out;
  }, [q, index, byId, favorites, recent, t]);

  const choose = (id: string) => {
    flyTo(id);
    close(false);
  };

  const focusables = () => Array.from(panel.current?.querySelectorAll<HTMLElement>("[data-obj]") ?? []);
  const onPanelKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close(true);
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const list = focusables();
    if (!list.length) return;
    e.preventDefault();
    const i = list.indexOf(document.activeElement as HTMLElement);
    if (i === -1) return list[e.key === "ArrowDown" ? 0 : list.length - 1].focus();
    if (e.key === "ArrowUp" && i === 0) return input.current?.focus();
    list[Math.min(list.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)))].focus();
  };

  const empty = sections.length === 0;

  return (
    <div className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setMenu(open ? null : OBJECTS_MENU)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setMenu(OBJECTS_MENU);
          }
        }}
        aria-label={t("nav.objects")}
        className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium text-soft transition hover:bg-white/10 hover:text-star max-xl:w-10 max-xl:justify-center max-xl:px-0 ${
          open ? "bg-white/12 text-star" : ""
        }`}
      >
        <Orbit size={16} aria-hidden />
        <span className="max-xl:hidden">{t("nav.objects")}</span>
        <ChevronDown size={13} className={`text-dim transition-transform duration-200 max-xl:hidden ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>

      {open && (
        <PopoverSurface
          sheet={sheet}
          style={style}
          panelRef={panel}
          onBackdrop={closeQuietly}
          id={panelId}
          role="dialog"
          aria-label={t("nav.objects")}
          onKeyDown={onPanelKey}
          className="md:w-[340px]"
        >
          <div className="shrink-0 p-2 pb-1.5">
            <div className="flex h-11 items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 focus-within:border-flare/60">
              <Search size={15} className="shrink-0 text-dim" aria-hidden />
              <input
                ref={input}
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const first = sections[0]?.items[0];
                    if (first) choose(first.o.id);
                  }
                }}
                placeholder={t("obj.search")}
                aria-label={t("obj.search")}
                style={{ outline: "none" }}
                className="min-w-0 flex-1 bg-transparent text-[14px] text-star placeholder:text-faint [&::-webkit-search-cancel-button]:hidden"
              />
              {q && (
                <button type="button" onClick={() => (setQ(""), input.current?.focus())} aria-label={t("obj.clear")} className="grid h-7 w-7 place-items-center rounded-full text-dim hover:bg-white/10 hover:text-star">
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          <div className="nb-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-1.5 pb-1.5">
            {empty && <p className="px-3 py-6 text-center text-[13px] text-dim">{t("obj.none")}</p>}
            {sections.map((s) => (
              <section key={s.id} aria-label={s.title} className="pt-1">
                <h3 className="sticky top-0 z-[1] flex items-center gap-1.5 bg-[rgb(14_18_38/0.92)] px-3 pb-1 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-faint">
                  {s.icon === "star" && <Star size={11} aria-hidden />}
                  {s.icon === "recent" && <History size={11} aria-hidden />}
                  {s.title}
                  <span className="ml-auto font-normal tabular-nums">{s.items.length}</span>
                </h3>
                <ul>
                  {s.items.map((x) => {
                    const current = x.o.id === selectedId;
                    return (
                      <li key={x.o.id}>
                        <button
                          type="button"
                          data-obj
                          onClick={() => choose(x.o.id)}
                          aria-current={current || undefined}
                          className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left transition hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none ${current ? "bg-white/[0.08]" : ""}`}
                        >
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: x.o.accent, boxShadow: `0 0 8px ${x.o.accent}88` }} aria-hidden />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14px] text-star">{x.name}</span>
                            <span className="block truncate text-[11.5px] text-dim">{x.kind}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-1.5 border-t border-white/8 p-2">
            <button type="button" onClick={() => openTools("compare")} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-white/[0.06] text-[13px] font-medium text-soft transition hover:bg-white/[0.12] hover:text-star">
              <Scale3d size={15} aria-hidden /> {t("tools.compare")}
            </button>
            <button type="button" onClick={() => openTools("measure")} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-white/[0.06] text-[13px] font-medium text-soft transition hover:bg-white/[0.12] hover:text-star">
              <Ruler size={15} aria-hidden /> {t("tools.measure")}
            </button>
          </div>
        </PopoverSurface>
      )}
    </div>
  );
}
