import { useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

/** Phones and short landscape screens get bottom sheets instead of anchored dropdowns. */
export const isSheetViewport = () => window.innerWidth < 768 || window.innerHeight <= 500;

const GAP = 8;
const EDGE = 12;

/**
 * Places a floating panel next to its trigger and keeps it inside the window:
 * below the trigger, aligned to its left or right edge, shifted back in if it
 * would leave the screen, and never taller than the space below. On phones it
 * becomes a bottom sheet. Re-placed on resize and when its own size changes.
 */
export function usePopoverPlacement(open: boolean, trigger: RefObject<HTMLElement | null>, panel: RefObject<HTMLElement | null>, align: "left" | "right") {
  const [style, setStyle] = useState<CSSProperties>({ visibility: "hidden" });
  const [sheet, setSheet] = useState(false);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = trigger.current?.getBoundingClientRect();
      if (!r) return;
      if (isSheetViewport()) {
        setSheet(true);
        setStyle({ left: GAP, right: GAP, bottom: `max(${GAP}px, env(safe-area-inset-bottom))`, maxHeight: "min(78dvh, calc(100dvh - var(--hud-top, 64px) - 8px))" });
        return;
      }
      setSheet(false);
      const vw = window.innerWidth;
      const w = panel.current?.offsetWidth ?? 280;
      const top = r.bottom + GAP;
      let left = align === "right" ? r.right - w : r.left;
      left = Math.min(Math.max(EDGE, left), vw - w - EDGE);
      // Stop above the bottom stack (time bar, story cards) so the dropdown never hides it.
      const bottomStack = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hud-bottom")) || 0;
      const reserve = bottomStack > 0 ? bottomStack + 24 + 12 : 16;
      setStyle({ top, left, maxHeight: Math.max(220, window.innerHeight - top - reserve) });
    };
    place();
    const ro = new ResizeObserver(place);
    if (panel.current) ro.observe(panel.current);
    window.addEventListener("resize", place);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [open, align, trigger, panel]);

  return { style, sheet };
}

/** Closes on a press outside both the trigger and the panel. */
export function useOutsidePress(open: boolean, refs: RefObject<HTMLElement | null>[], onOutside: () => void) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!refs.some((r) => r.current?.contains(t))) onOutside();
    };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, [open, onOutside]); // eslint-disable-line react-hooks/exhaustive-deps
}

/**
 * The floating panel itself, rendered in a portal (a blurred ancestor would
 * otherwise become the containing block of `position: fixed`). Sheets get a
 * dimmed backdrop that closes them.
 */
export function PopoverSurface({
  sheet,
  style,
  panelRef,
  className = "",
  onBackdrop,
  children,
  ...rest
}: {
  sheet: boolean;
  style: CSSProperties;
  panelRef: RefObject<HTMLDivElement | null>;
  className?: string;
  onBackdrop: () => void;
  children: ReactNode;
} & React.HTMLAttributes<HTMLDivElement>) {
  return createPortal(
    <>
      {sheet && <div className="sheet-backdrop fixed inset-0 z-[59]" onPointerDown={onBackdrop} aria-hidden />}
      <div
        ref={panelRef}
        style={style}
        className={`glass fixed z-[60] flex flex-col overflow-hidden ${sheet ? "sheet-pop rounded-3xl" : "menu-pop rounded-2xl"} ${className}`}
        {...rest}
      >
        {sheet && <span className="mx-auto mt-2 block h-1 w-10 shrink-0 rounded-full bg-white/25" aria-hidden />}
        {children}
      </div>
    </>,
    document.body,
  );
}
