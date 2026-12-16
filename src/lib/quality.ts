/** Rough device tier → scales particle counts so phones stay smooth. */
const isSmall =
  typeof window !== "undefined" && window.matchMedia("(max-width: 767px), (max-height: 500px)").matches;
const fewCores =
  typeof navigator !== "undefined" && (navigator.hardwareConcurrency ?? 8) <= 4;

export const QUALITY = isSmall || fewCores ? 0.5 : 1;
export const q = (n: number) => Math.round(n * QUALITY);
