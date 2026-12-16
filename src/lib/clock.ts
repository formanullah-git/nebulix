import { dateToJD } from "./astro";

/**
 * Simulation clock, mutated every frame by <ClockDriver/>.
 * Kept outside React state so 60 fps updates never trigger re-renders.
 */
export const clock = {
  /** Current simulated Julian Date. */
  jd: dateToJD(new Date()),
  /** Simulated days advanced during the last frame. */
  deltaDays: 0,
  /** Real seconds elapsed since start (for shader animation). */
  elapsed: 0,
};

export function resetClockToNow() {
  clock.jd = dateToJD(new Date());
}
