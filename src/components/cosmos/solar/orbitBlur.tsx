import { useCallback, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { clock } from "@/lib/clock";

/**
 * Anti-strobe for fast satellites.
 *
 * At high time speeds a moon like Io would jump a large part of its orbit every
 * frame and appear to flash in random places. Past that point it can't be shown
 * truthfully frame by frame, so it fades out smoothly (and its label with it),
 * and fades back in once time slows down.
 */
export function useOrbitBlur(periodDays: number) {
  const state = useRef({ rate: 0, target: 0, blur: 0 });
  useFrame((_, dt) => {
    const s = state.current;
    // Angle travelled this frame, smoothed so one slow frame doesn't flip the state.
    const perFrame = Math.abs((2 * Math.PI * clock.deltaDays) / periodDays);
    s.rate += (perFrame - s.rate) * 0.15;
    if (s.rate > 0.3) s.target = 1;
    else if (s.rate < 0.18) s.target = 0;
    s.blur += (s.target - s.blur) * Math.min(1, dt * 6);
    if (Math.abs(s.blur - s.target) < 0.002) s.blur = s.target;
  }, -0.4);
  const read = useCallback(() => state.current.blur, []);
  return { state, read };
}

/**
 * Applies the blur to a moon: shrinks the body away and hides its label.
 * Put `body` around the mesh and `label` around its label.
 */
export function useBlurredBody(state: { current: { blur: number } }, body: React.RefObject<Group | null>, label: React.RefObject<Group | null>) {
  useFrame(() => {
    const b = state.current.blur;
    if (body.current) {
      body.current.visible = b < 0.97;
      body.current.scale.setScalar(Math.max(0.001, 1 - b));
    }
    if (label.current) label.current.visible = b < 0.3;
  });
}
