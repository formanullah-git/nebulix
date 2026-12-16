/**
 * Checks NEBULIX's astronomical data against reference values.
 *   1. Planet and moon radii, orbital periods and rotation against NASA planetary fact sheets.
 *   2. The app's own planet positions (JPL approximate Keplerian elements) against the
 *      astronomy-engine ephemeris (VSOP87), using Earth–planet distances, which do not
 *      depend on the coordinate frame.
 * Needs the dev server (npm run dev) and Playwright: node scripts/verify-data.cjs
 */
const { chromium } = require("playwright");

const NASA = {
  // mean radius km, sidereal orbit days, sidereal rotation hours (negative = retrograde)
  mercury: [2439.7, 87.969, 1407.6],
  venus: [6051.8, 224.701, -5832.5],
  earth: [6371.0, 365.256, 23.9345],
  mars: [3389.5, 686.98, 24.6229],
  jupiter: [69911, 4332.589, 9.925],
  saturn: [58232, 10759.22, 10.656],
  uranus: [25362, 30685.4, -17.24],
  neptune: [24622, 60189, 16.11],
};
const MOONS = { moon: [1737.4, 27.3217], io: [1821.6, 1.769], europa: [1560.8, 3.551], ganymede: [2634.1, 7.155], callisto: [2410.3, 16.689], titan: [2574.7, 15.945] };

(async () => {
  const url = process.env.NEBULIX_URL ?? "http://127.0.0.1:5173/";
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto(url);
  const r = await p.evaluate(async ([NASA, MOONS]) => {
    const { PLANETS } = await import("/src/data/planets.ts");
    const { heliocentric } = await import("/src/lib/astro.ts");
    const A = await import("/node_modules/.vite/deps/astronomy-engine.js").catch(() => import("astronomy-engine"));
    const { Vector3 } = await import("/node_modules/.vite/deps/three.js");
    const rows = [];
    const pct = (a, b) => (100 * Math.abs(a - b)) / Math.abs(b);
    for (const pl of PLANETS) {
      const ref = NASA[pl.id];
      if (!ref) continue;
      const periodDays = Math.pow(pl.elements.a ?? pl.elements[0], 1.5) * 365.25;
      rows.push({ what: `${pl.id} radius`, app: pl.radiusKm, ref: ref[0], errPct: pct(pl.radiusKm, ref[0]) });
      rows.push({ what: `${pl.id} orbit (from a, Kepler)`, app: +periodDays.toFixed(2), ref: ref[1], errPct: pct(periodDays, ref[1]) });
      rows.push({ what: `${pl.id} rotation h`, app: pl.rotationHours, ref: ref[2], errPct: pct(pl.rotationHours, ref[2]) });
      for (const m of pl.moons ?? []) {
        const mr = MOONS[m.id];
        if (!mr) continue;
        rows.push({ what: `${m.id} radius`, app: m.radiusKm, ref: mr[0], errPct: pct(m.radiusKm, mr[0]) });
        rows.push({ what: `${m.id} period d`, app: m.periodDays, ref: mr[1], errPct: pct(m.periodDays, mr[1]) });
      }
    }
    // Positions: Earth–planet distance from the app's elements vs astronomy-engine, across 1850–2049.
    const pos = [];
    const earth = PLANETS.find((x) => x.id === "earth");
    const BODY = { mercury: "Mercury", venus: "Venus", mars: "Mars", jupiter: "Jupiter", saturn: "Saturn", uranus: "Uranus", neptune: "Neptune" };
    for (const year of [1850, 1900, 1950, 2000, 2026, 2049]) {
      const date = new Date(Date.UTC(year, 5, 15));
      const jd = date.getTime() / 86400000 + 2440587.5;
      const e = heliocentric(earth.elements, jd, new Vector3());
      const E = A.HelioVector(A.Body.Earth, date);
      for (const pl of PLANETS) {
        if (!BODY[pl.id]) continue;
        const v = heliocentric(pl.elements, jd, new Vector3());
        const appD = v.distanceTo(e);
        const P = A.HelioVector(A.Body[BODY[pl.id]], date);
        const refD = Math.hypot(P.x - E.x, P.y - E.y, P.z - E.z);
        pos.push({ year, body: pl.id, appAU: +appD.toFixed(4), refAU: +refD.toFixed(4), errPct: +pct(appD, refD).toFixed(3) });
      }
    }
    return { rows, pos };
  }, [NASA, MOONS]);
  let worst = 0;
  console.log("Physical data vs NASA fact sheets");
  for (const x of r.rows) {
    worst = Math.max(worst, x.errPct);
    console.log(`  ${x.errPct < 0.5 ? "ok  " : "WARN"} ${x.what.padEnd(28)} app ${String(x.app).padStart(10)}  ref ${String(x.ref).padStart(10)}  ${x.errPct.toFixed(3)}%`);
  }
  const worstPos = r.pos.reduce((a, x) => (x.errPct > a.errPct ? x : a), r.pos[0]);
  const mean = r.pos.reduce((a, x) => a + x.errPct, 0) / r.pos.length;
  console.log(`\nPositions: Earth–planet distance, app (JPL approximate elements) vs astronomy-engine (VSOP87), ${r.pos.length} checks 1850–2049`);
  console.log(`  mean error ${mean.toFixed(3)}%, worst ${worstPos.errPct}% (${worstPos.body} ${worstPos.year}: ${worstPos.appAU} vs ${worstPos.refAU} AU)`);
  console.log(`\nWorst physical-data difference: ${worst.toFixed(3)}%`);
  await b.close();
})();
