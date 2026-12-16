/**
 * Converts the d3-celestial catalogue (XHIP / IAU data, BSD-3) into compact
 * files for Nebulix:
 *   public/data/stars.json                        flat [ra°, dec°, mag, B−V, …] (mag ≤ 8)
 *   src/data/generated/constellations.json        lines + names
 *   src/data/generated/brightstars.json           named stars brighter than mag 2.5
 * Run: npm run build:sky
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = dirname(require.resolve("d3-celestial/package.json"));
const read = (f) => JSON.parse(readFileSync(join(root, "data", f), "utf8"));
const ra = (lon) => (lon < 0 ? lon + 360 : lon);
const r2 = (x) => Math.round(x * 100) / 100;

// Stars
const stars = read("stars.8.json").features;
const flat = [];
for (const s of stars) {
  const [lon, lat] = s.geometry.coordinates;
  flat.push(r2(ra(lon)), r2(lat), r2(s.properties.mag), r2(parseFloat(s.properties.bv) || 0.6));
}
mkdirSync("public/data", { recursive: true });
// JSON (not a raw binary) so every static host and sandbox serves it with a known type.
writeFileSync("public/data/stars.json", JSON.stringify(flat));

const names = Object.fromEntries(
  read("constellations.json").features.map((f) => [
    f.id,
    {
      en: f.properties.name,
      rank: Number(f.properties.rank),
      at: [r2(ra(f.geometry.coordinates[0])), r2(f.geometry.coordinates[1])],
    },
  ]),
);
const constellations = read("constellations.lines.json").features.map((f) => ({
  id: f.id,
  ...names[f.id],
  lines: f.geometry.coordinates.map((line) => line.map(([lon, lat]) => [r2(ra(lon)), r2(lat)])),
}));
mkdirSync("src/data/generated", { recursive: true });
writeFileSync("src/data/generated/constellations.json", JSON.stringify(constellations));

// Named bright stars
// Stars that get a label in My Sky besides the brightest: the Big Dipper and other traditionally named stars.
const LABELLED = new Set([
  "Sirius", "Canopus", "Arcturus", "Vega", "Capella", "Rigel", "Procyon", "Betelgeuse", "Aldebaran", "Antares",
  "Spica", "Pollux", "Regulus", "Altair", "Polaris", "Dubhe", "Merak", "Phecda", "Alioth", "Mizar", "Alkaid",
  "Shaula", "Kaus Australis", "Nunki", "Denebola", "Markab", "Alpheratz", "Dschubba",
]);
const starnames = read("starnames.json");
const bright = read("stars.6.json")
  .features.filter((s) => s.properties.mag < 2.5 || starnames[s.id]?.name === "Polaris")
  .map((s) => ({ s, n: starnames[s.id]?.name }))
  .filter(({ n }) => n)
  .map(({ s, n }) => ({
    en: n,
    ra: r2(ra(s.geometry.coordinates[0])),
    dec: r2(s.geometry.coordinates[1]),
    mag: s.properties.mag,
    ...(LABELLED.has(n) ? { label: 1 } : {}),
  }));
writeFileSync("src/data/generated/brightstars.json", JSON.stringify(bright));

console.log(`stars: ${stars.length}, constellations: ${constellations.length}, named bright stars: ${bright.length}`);
