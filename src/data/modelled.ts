/**
 * Objects whose on-screen look is a generated model rather than real imagery
 * or mapped data. Their positions, sizes and motions are real; the info panel
 * says plainly which part is modelled.
 */
export type ModelKind = "surface" | "clouds" | "shape" | "layout" | "enlarged" | "pattern" | "realmap";

/** Bodies still drawn with a generated surface (no good global colour map is used). */
const GENERATED = ["pluto", "io", "europa", "ganymede", "callisto", "titan"];
/** Bodies drawn with real spacecraft maps (see lib/planetMaps). */
const MAPPED = ["mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "moon"];

export const MODELLED: Record<string, ModelKind> = {
  ...Object.fromEntries(GENERATED.flatMap((id) => [[id, "surface"], [`sky-${id}`, "surface"]])),
  ...Object.fromEntries(MAPPED.map((id) => [id, "realmap"])),
  "sky-moon": "realmap",
  earth: "clouds",
  "sky-sun": "surface",
  sun: "surface",
  "orion-nebula": "shape",
  "carina-nebula": "shape",
  "eagle-nebula": "shape",
  "crab-nebula": "shape",
  "sun-mw": "layout",
  "milky-way-lg": "layout",
  andromeda: "layout",
  triangulum: "layout",
  "sgr-a": "enlarged",
  laniakea: "layout",
  "perseus-pisces": "layout",
  coma: "layout",
  shapley: "layout",
  "sloan-great-wall": "layout",
  "hercules-wall": "layout",
  cmb: "pattern",
};
