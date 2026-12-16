import type { ThreeEvent } from "@react-three/fiber";

/** Select on click, but ignore clicks that were really orbit drags. */
export function clickSelect(e: ThreeEvent<MouseEvent>, fn: () => void) {
  if (e.delta > 6) return;
  e.stopPropagation();
  fn();
}

export const hoverCursor = {
  onPointerOver: (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = "pointer";
  },
  onPointerOut: () => {
    document.body.style.cursor = "";
  },
};
