import { useCallback, useEffect, useId, useRef, type ReactNode } from "react";
import { PopoverSurface, useOutsidePress, usePopoverPlacement } from "./Popover";
import { Check, ChevronDown } from "lucide-react";
import { useUi } from "@/store/ui";

export interface MenuEntry {
  label: string;
  icon?: ReactNode;
  hint?: string;
  /** Radio or checkbox state; leave undefined for a plain action. */
  checked?: boolean;
  kind?: "radio" | "check";
  onSelect: () => void;
  /** Keep the menu open after choosing (toggles). */
  stay?: boolean;
}
export type MenuGroup = { title?: string; entries: MenuEntry[] };

/**
 * A floating Liquid Glass dropdown. One menu is open at a time (shared store).
 * Keyboard: Enter/Space/ArrowDown open; arrows, Home and End move; Escape closes
 * and returns focus to the trigger; Tab closes. Outside taps close it.
 */
export function Menu({
  id,
  label,
  icon,
  groups,
  iconOnly = false,
  align = "left",
  collapse = false,
  className = "",
}: {
  id: string;
  label: string;
  icon?: ReactNode;
  groups: MenuGroup[];
  iconOnly?: boolean;
  align?: "left" | "right";
  /** Show only the icon below the xl breakpoint (keeps the bar compact on tablets). */
  collapse?: boolean;
  className?: string;
}) {
  const open = useUi((s) => s.menu === id);
  const setMenu = useUi((s) => s.setMenu);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const { style, sheet } = usePopoverPlacement(open, trigger, panel, align);

  const items = () => Array.from(panel.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []);
  const close = (refocus = true) => {
    setMenu(null);
    if (refocus) trigger.current?.focus();
  };

  const closeQuietly = useCallback(() => setMenu(null), [setMenu]);
  useOutsidePress(open, [root, panel], closeQuietly);

  // Move focus into the menu when it opens by keyboard.
  const focusFirst = useRef(false);
  useEffect(() => {
    if (open && focusFirst.current) items()[0]?.focus();
    focusFirst.current = false;
  }, [open]);

  const onTriggerKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      focusFirst.current = true;
      setMenu(id);
    } else if (e.key === "Escape" && open) {
      e.stopPropagation();
      close();
    }
  };

  const onMenuKey = (e: React.KeyboardEvent) => {
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLElement);
    const go = (n: number) => {
      e.preventDefault();
      list[(n + list.length) % list.length]?.focus();
    };
    if (e.key === "ArrowDown") go(i + 1);
    else if (e.key === "ArrowUp") go(i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(list.length - 1);
    else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === "Tab") setMenu(null);
  };

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        title={iconOnly ? label : undefined}
        onClick={() => setMenu(open ? null : id)}
        onKeyDown={onTriggerKey}
        className={`inline-flex h-10 items-center gap-1.5 rounded-full text-[13px] font-medium text-soft transition hover:bg-white/10 hover:text-star ${
          open ? "bg-white/12 text-star" : ""
        } ${iconOnly ? "w-10 justify-center" : collapse ? "px-3.5 max-xl:w-10 max-xl:justify-center max-xl:px-0" : "px-3.5"}`}
        aria-label={iconOnly || collapse ? label : undefined}
      >
        {icon}
        {!iconOnly && <span className={collapse ? "max-xl:hidden" : ""}>{label}</span>}
        {!iconOnly && <ChevronDown size={13} className={`text-dim transition-transform duration-200 ${collapse ? "max-xl:hidden" : ""} ${open ? "rotate-180" : ""}`} aria-hidden />}
      </button>
      {open && (
        <PopoverSurface
          sheet={sheet}
          style={style}
          panelRef={panel}
          onBackdrop={closeQuietly}
          id={panelId}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKey}
          className="md:w-max md:min-w-[230px] md:max-w-[320px]"
        >
          <div className="min-h-0 overflow-y-auto overscroll-contain p-1.5">
          {groups.map((g, gi) => (
            <div key={gi} role="group" aria-label={g.title} className={gi > 0 ? "mt-1 border-t border-white/8 pt-1" : ""}>
              {g.title && <p className="px-3 pb-1 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-faint">{g.title}</p>}
              {g.entries.map((e) => (
                <button
                  key={e.label}
                  type="button"
                  role={e.kind === "radio" ? "menuitemradio" : e.kind === "check" ? "menuitemcheckbox" : "menuitem"}
                  aria-checked={e.checked}
                  tabIndex={-1}
                  onClick={() => {
                    e.onSelect();
                    if (!e.stay) setMenu(null);
                  }}
                  className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[14px] text-soft transition hover:bg-white/10 hover:text-star focus-visible:bg-white/10 focus-visible:text-star focus-visible:outline-none md:min-h-10"
                >
                  <span className="grid h-5 w-5 shrink-0 place-items-center text-dim">{e.icon}</span>
                  <span className="min-w-0 flex-1 truncate">{e.label}</span>
                  {e.hint && <span className="font-mono text-[11px] text-faint">{e.hint}</span>}
                  {e.checked && <Check size={14} className="shrink-0 text-flare" aria-hidden />}
                </button>
              ))}
            </div>
          ))}
          </div>
        </PopoverSurface>
      )}
    </div>
  );
}
