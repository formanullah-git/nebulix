import { Color } from "three";

/** [ra°, dec°, mag, B−V] × N, from public/data/stars.json (see scripts/build-sky-data.mjs). */
let promise: Promise<Float32Array> | null = null;

export function loadStarCatalog() {
  if (!promise) {
    const url = `${import.meta.env.BASE_URL}data/stars.json`;
    promise = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`Star catalogue failed to load (${r.status})`);
        return r.json() as Promise<number[]>;
      })
      .then((a) => new Float32Array(a))
      .catch((e) => {
        promise = null;
        throw e;
      });
  }
  return promise;
}

/** B−V colour index → approximate RGB of the star (Ballesteros 2012 + blackbody fit). */
export function bvToColor(bv: number, out = new Color()) {
  const b = Math.max(-0.4, Math.min(2.0, bv));
  const t = 4600 * (1 / (0.92 * b + 1.7) + 1 / (0.92 * b + 0.62));
  const k = t / 100;
  let r: number, g: number, bl: number;
  if (k <= 66) {
    r = 255;
    g = 99.47 * Math.log(k) - 161.12;
    bl = k <= 19 ? 0 : 138.52 * Math.log(k - 10) - 305.04;
  } else {
    r = 329.7 * Math.pow(k - 60, -0.1332);
    g = 288.12 * Math.pow(k - 60, -0.0755);
    bl = 255;
  }
  const c = (v: number) => Math.max(0, Math.min(255, v)) / 255;
  return out.setRGB(c(r), c(g), c(bl));
}
