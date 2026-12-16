import { useEffect, useMemo, useRef, useState } from "react";
import { History, Search, Star } from "lucide-react";
import { useLibrary } from "@/store/library";
import { CATALOG } from "@/data/catalog";
import { SCALE_BY_ID } from "@/data/scales";
import { useCosmos } from "@/store/cosmos";
import { useLang } from "@/i18n";
import { localizeScale } from "@/i18n/content";

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

/** Command-palette search across every object in every scale (English names). */
export function SearchPalette({ onClose }: { onClose: () => void }) {
  const flyTo = useCosmos((s) => s.flyTo);
  const { lang, t } = useLang();
  const [q, setQ] = useState("");
  const favorites = useLibrary((x) => x.favorites);
  const recent = useLibrary((x) => x.recent);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const index = useMemo(
    () =>
      CATALOG.map((o) => {
        return { o, shown: o, hay: norm(`${o.name} ${o.kind} ${o.id}`) };
      }),
    [lang],
  );

  const results = useMemo(() => {
    const n = norm(q.trim());
    if (!n) {
      // Nothing typed yet: favourites, then recently viewed, then a few highlights.
      const byId = new Map(index.map((x) => [x.o.id, x]));
      const pinned = [...favorites, ...recent.filter((id) => !favorites.includes(id))].map((id) => byId.get(id)).filter(Boolean) as typeof index;
      const rest = index.filter((x) => !x.o.id.startsWith("sky-") && !pinned.includes(x));
      return [...pinned, ...rest].slice(0, 14);
    }
    const words = n.split(/\s+/);
    return index
      .map((x) => {
        if (!words.every((w) => x.hay.includes(w))) return null;
        const name = norm(x.shown.name);
        const score = (name.startsWith(n) ? 0 : name.includes(n) ? 1 : 2) + (x.o.id.startsWith("sky-") ? 0.5 : 0);
        return { ...x, score };
      })
      .filter(Boolean)
      .sort((a, b) => a!.score - b!.score)
      .slice(0, 20) as typeof index;
  }, [q, index, favorites, recent]);

  useEffect(() => input.current?.focus(), []);
  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const choose = (i: number) => {
    const r = results[i];
    if (!r) return;
    flyTo(r.o.id);
    onClose();
  };

  return (
    <div className="absolute inset-0 z-50 flex items-start justify-center bg-void/55 px-3 pt-[12vh] backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal="true" aria-label={t("key.search")}>
      <div className="glass animate-fade-up w-full max-w-lg overflow-hidden rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-white/8 px-4">
          <Search size={16} className="shrink-0 text-dim" aria-hidden />
          <input
            ref={input}
            id="cosmos-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(results.length - 1, a + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(0, a - 1));
              } else if (e.key === "Enter") choose(active);
              else if (e.key === "Escape") onClose();
            }}
            placeholder={t("search.placeholder")}
            className="h-14 w-full bg-transparent font-display text-[15px] text-star outline-none placeholder:text-faint"
            autoComplete="off"
            spellCheck={false}
            role="combobox"
            aria-expanded="true"
            aria-controls="cosmos-search-results"
          />
        </div>
        <ul ref={list} id="cosmos-search-results" role="listbox" className="no-scrollbar max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-dim">{t("search.empty", undefined, { q })}</li>}
          {results.map((r, i) => (
            <li key={r.o.id} data-i={i} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(i)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition ${i === active ? "bg-white/8" : ""}`}
              >
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.o.accent, boxShadow: `0 0 8px ${r.o.accent}` }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] text-star">{r.shown.name}</span>
                  <span className="block truncate text-[11px] text-dim">{r.shown.kind}</span>
                </span>
                {!q && favorites.includes(r.o.id) && <Star size={13} className="shrink-0 fill-flare text-flare" aria-label={t("lib.favorite")} />}
                {!q && !favorites.includes(r.o.id) && recent.includes(r.o.id) && <History size={13} className="shrink-0 text-dim" aria-label={t("lib.recent")} />}
                <span className="shrink-0 rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-dim">
                  {localizeScale(SCALE_BY_ID[r.o.scale], lang).name}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="border-t border-white/8 px-4 py-2 text-[11px] text-faint">{t("search.hint")}</p>
      </div>
    </div>
  );
}
