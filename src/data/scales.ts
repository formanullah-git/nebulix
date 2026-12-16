export type ScaleId = "sky" | "solar" | "journey" | "neighborhood" | "milkyway" | "localgroup" | "universe";

export interface ScaleDef {
  id: ScaleId;
  index: number;
  name: string;
  span: string;
  spanLy: string;
  /** Approximate width of the view in light-years. */
  sizeLy: number;
  description: string;
  note: string;
  camera: {
    position: [number, number, number];
    target: [number, number, number];
    min: number;
    max: number;
  };
  autoRotate: boolean;
}

export const SCALES: ScaleDef[] = [
  {
    id: "sky",
    index: 0,
    name: "My Sky",
    sizeLy: 1e-9,
    span: "Your sky, tonight",
    spanLy: "41,000 real stars",
    description: "The real sky above your city: stars, constellations, the Moon and the planets.",
    note: "Star positions come from the Hipparcos catalogue (J2000). The Sun, Moon and planets are computed for your city at the simulated time. The Moon is drawn about three times larger than it looks.",
    camera: { position: [0, 0, 0], target: [0, 0.35, -1], min: 1.06, max: 1.06 },
    autoRotate: false,
  },
  {
    id: "solar",
    index: 1,
    name: "Solar System",
    sizeLy: 0.0019,
    span: "≈ 0.002 light-years",
    spanLy: "120 AU",
    description: "One star, eight planets and their moons, live at today's positions.",
    note: "Planet positions come from real orbital elements. Sizes and distances are compressed so you can see everything at once.",
    camera: { position: [0, 62, 128], target: [0, 0, 0], min: 0.4, max: 340 },
    autoRotate: false,
  },
  {
    id: "journey",
    index: 2,
    name: "Solar System in Motion",
    sizeLy: 1,
    span: "230 km/s around the galaxy",
    spanLy: "1 lap ≈ 230 million years",
    description: "The whole Solar System travels around the Milky Way while every planet keeps orbiting the Sun.",
    note: "The Solar System is drawn about 160,000× larger than true scale so it is visible inside the galaxy. Two clocks run: the planet clock (top) and a much faster galactic clock that speeds up as you zoom out. Both are shown in the panel at the bottom left.",
    camera: { position: [-20000, 62000, 98000], target: [-8000, 0, 0], min: 0.4, max: 320000 },
    autoRotate: false,
  },
  {
    id: "neighborhood",
    index: 3,
    name: "Stellar Neighbourhood",
    sizeLy: 80,
    span: "≈ 80 light-years",
    spanLy: "40 ly radius",
    description: "The stars closest to the Sun, at their true positions on the sky.",
    note: "Positions come from catalogue right ascension, declination and distance. The grid lies in the celestial equator.",
    camera: { position: [70, 78, 150], target: [0, 0, 0], min: 2, max: 420 },
    autoRotate: true,
  },
  {
    id: "milkyway",
    index: 4,
    name: "Milky Way",
    sizeLy: 1e5,
    span: "≈ 100,000 light-years",
    spanLy: "100–400 billion stars",
    description: "Our barred spiral galaxy. The Sun is a speck in a minor arm.",
    note: "The arm layout is an artistic model of a barred spiral. Landmarks sit at their real galactic longitude and distance.",
    camera: { position: [0, 82, 92], target: [0, 0, 0], min: 4, max: 340 },
    autoRotate: true,
  },
  {
    id: "localgroup",
    index: 5,
    name: "Local Group",
    sizeLy: 1e7,
    span: "≈ 10 million light-years",
    spanLy: "80+ galaxies",
    description: "The Milky Way, Andromeda, Triangulum and their satellite galaxies.",
    note: "Galaxies sit at their real galactic coordinates and distances. Dwarf galaxies are shown slightly larger so you can see them.",
    camera: { position: [24, 36, 52], target: [-18, -12, -30], min: 2, max: 480 },
    autoRotate: true,
  },
  {
    id: "universe",
    index: 6,
    name: "Observable Universe",
    sizeLy: 9.3e10,
    span: "≈ 93 billion light-years",
    spanLy: "≈ 2 trillion galaxies",
    description: "The cosmic web of filaments and voids, wrapped in the afterglow of the Big Bang.",
    note: "Distances from us are square-root compressed so nearby superclusters and the cosmic microwave background both fit. Filaments are generated, not mapped.",
    camera: { position: [0, 140, 330], target: [0, 0, 0], min: 4, max: 760 },
    autoRotate: true,
  },
];

export const SCALE_BY_ID = Object.fromEntries(SCALES.map((s) => [s.id, s])) as Record<
  ScaleId,
  ScaleDef
>;
