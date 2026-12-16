import { useSyncExternalStore } from "react";
import { labelStore } from "@/lib/labels";
import { useCosmos } from "@/store/cosmos";
import { useLang } from "@/i18n";
import { labelName, labelSub } from "@/i18n/content";

/** DOM overlay holding every scene label; positioned by <LabelProjector/>. */
export function LabelLayer() {
  const entries = useSyncExternalStore(labelStore.subscribe, labelStore.getSnapshot, labelStore.getSnapshot);
  const select = useCosmos((s) => s.select);
  const mode = useCosmos((s) => s.labelMode);
  // Hidden behind the entrance page (they would show through it), faded in on launch.
  const introDone = useCosmos((s) => s.introDone);
  const { lang } = useLang();

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-[5] overflow-hidden transition-opacity duration-1000 ${introDone ? "opacity-100" : "opacity-0"}`}
      data-label-mode={mode}
      aria-hidden
    >
      {entries.map((e) => {
        const name = labelName(lang, e.name, e.id);
        const sub = labelSub(lang, e.sub);
        return (
          <div
            key={e.key}
            ref={(el) => {
              if (e.el !== el) {
                e.last = undefined;
                e.box = undefined;
              }
              e.el = el;
            }}
            className="label-anchor"
            style={{ visibility: "hidden" }}
          >
            {e.tone === "grid" ? (
              <span className="grid-label">{name}</span>
            ) : (
              <div className="space-label" onClick={e.id ? () => select(e.id!) : undefined} style={{ pointerEvents: e.id ? "auto" : "none" }}>
                <span>{name}</span>
                {sub && <small>{sub}</small>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
