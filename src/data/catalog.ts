import type { ScaleId } from "./scales";
import { NEARBY_STARS, spectralColor } from "./stars";

export interface Stat {
  label: string;
  value: string;
}

export interface CosmicObject {
  id: string;
  scale: ScaleId;
  name: string;
  kind: string;
  tagline: string;
  stats: Stat[];
  description: string;
  fact?: string;
  accent: string;
}

const s = (label: string, value: string): Stat => ({ label, value });

const SOLAR: CosmicObject[] = [
  {
    id: "sun",
    scale: "solar",
    name: "The Sun",
    kind: "G-type main-sequence star · G2V",
    tagline: "The star that holds 99.86% of the Solar System's mass.",
    accent: "#ffb35c",
    stats: [
      s("Radius", "696,340 km"),
      s("Mass", "1.989 × 10³⁰ kg"),
      s("Surface", "5,772 K"),
      s("Core", "≈ 15.7 million K"),
      s("Rotation", "25.4 days (equator)"),
      s("Age", "4.6 billion years"),
    ],
    description:
      "In its core the Sun fuses about 600 million tonnes of hydrogen into helium every second. The energy takes up to 170,000 years to work its way out to the surface, and then about 8 minutes 20 seconds to reach Earth as sunlight.",
    fact: "About 1.3 million Earths would fit inside the Sun.",
  },
  {
    id: "mercury",
    scale: "solar",
    name: "Mercury",
    kind: "Terrestrial planet",
    tagline: "The smallest planet, and the closest to the Sun.",
    accent: "#b9b3ab",
    stats: [
      s("Radius", "2,439.7 km"),
      s("Mass", "0.055 Earths"),
      s("Year", "87.97 days"),
      s("Day (sidereal)", "58.65 days"),
      s("Temperature", "−173 to 427 °C"),
      s("Moons", "0"),
    ],
    description:
      "Mercury has almost no atmosphere to hold heat, so it has the widest temperature range of any planet. Its oversized iron core makes up about 85% of its radius. Ice survives in permanently shadowed craters at its poles.",
    fact: "Mercury spins three times for every two orbits, so one solar day there lasts 176 Earth days.",
  },
  {
    id: "venus",
    scale: "solar",
    name: "Venus",
    kind: "Terrestrial planet",
    tagline: "The hottest planet in the Solar System.",
    accent: "#e8c98f",
    stats: [
      s("Radius", "6,051.8 km"),
      s("Mass", "0.815 Earths"),
      s("Year", "224.7 days"),
      s("Day (sidereal)", "243 days, retrograde"),
      s("Surface", "464 °C · 92 bar"),
      s("Moons", "0"),
    ],
    description:
      "A runaway greenhouse effect under a thick carbon-dioxide atmosphere keeps Venus hotter than Mercury. Clouds of sulfuric acid hide its surface and race around the planet in about four days, far faster than the ground below rotates.",
    fact: "A day on Venus is longer than its year, and the Sun rises in the west.",
  },
  {
    id: "earth",
    scale: "solar",
    name: "Earth",
    kind: "Terrestrial planet · Home",
    tagline: "The only world known to harbour life.",
    accent: "#7fb2ff",
    stats: [
      s("Radius", "6,371 km"),
      s("Mass", "5.972 × 10²⁴ kg"),
      s("Year", "365.256 days"),
      s("Day (sidereal)", "23 h 56 m"),
      s("Mean temp.", "15 °C"),
      s("Moons", "1"),
    ],
    description:
      "Liquid water covers 71% of Earth's surface. A nitrogen–oxygen atmosphere and a magnetic field driven by the molten outer core shield the surface from solar wind and cosmic rays. Plate tectonics constantly recycle its crust.",
    fact: "Earth is the densest planet in the Solar System, at 5.51 g/cm³.",
  },
  {
    id: "moon",
    scale: "solar",
    name: "The Moon",
    kind: "Natural satellite of Earth",
    tagline: "Earth's companion for 4.5 billion years.",
    accent: "#c9c5bd",
    stats: [
      s("Radius", "1,737.4 km"),
      s("Distance", "384,400 km"),
      s("Orbit", "27.32 days"),
      s("Gravity", "1.62 m/s²"),
      s("Temperature", "−173 to 127 °C"),
      s("Visited", "12 people"),
    ],
    description:
      "The Moon probably formed from debris thrown out when a Mars-sized body hit the young Earth. It is tidally locked, so the same side always faces us. The dark plains, or maria, are ancient lava flows.",
    fact: "The Moon drifts 3.8 cm farther from Earth every year.",
  },
  {
    id: "mars",
    scale: "solar",
    name: "Mars",
    kind: "Terrestrial planet",
    tagline: "A cold desert world with the largest volcano in the Solar System.",
    accent: "#ff8a5c",
    stats: [
      s("Radius", "3,389.5 km"),
      s("Mass", "0.107 Earths"),
      s("Year", "686.98 days"),
      s("Day (sol)", "24 h 37 m"),
      s("Mean temp.", "−63 °C"),
      s("Moons", "2"),
    ],
    description:
      "Iron oxide dust gives Mars its red colour. Olympus Mons rises about 22 km and Valles Marineris stretches some 4,000 km. Dry river valleys and minerals that form in water show that Mars was once wetter. Today its water is locked in polar caps and buried ice.",
    fact: "Sunsets on Mars are blue, because fine dust scatters blue light forward.",
  },
  {
    id: "jupiter",
    scale: "solar",
    name: "Jupiter",
    kind: "Gas giant",
    tagline: "More than twice as massive as all the other planets combined.",
    accent: "#e0b98d",
    stats: [
      s("Radius", "69,911 km"),
      s("Mass", "317.8 Earths"),
      s("Year", "11.86 years"),
      s("Day", "9 h 56 m"),
      s("Cloud tops", "−110 °C"),
      s("Moons", "95+"),
    ],
    description:
      "Jupiter is mostly hydrogen and helium, striped by zonal winds into bands. The Great Red Spot is a storm wider than Earth that has raged for at least 190 years. Deep inside, hydrogen is squeezed into a metallic state that generates the strongest planetary magnetic field.",
    fact: "Jupiter spins so fast that it bulges: it is 7% wider at the equator than pole to pole.",
  },
  {
    id: "io",
    scale: "solar",
    name: "Io",
    kind: "Galilean moon of Jupiter",
    tagline: "The most volcanically active body known.",
    accent: "#f1e07a",
    stats: [s("Radius", "1,821.6 km"), s("Orbit", "1.77 days"), s("Volcanoes", "400+ active"), s("Discovered", "1610, Galileo")],
    description:
      "Tidal flexing from Jupiter and its sister moons heats Io's interior. The result is lava fountains and sulfur plumes that reach hundreds of kilometres high and paint its surface yellow, orange and red.",
  },
  {
    id: "europa",
    scale: "solar",
    name: "Europa",
    kind: "Galilean moon of Jupiter",
    tagline: "An ice shell over a global ocean.",
    accent: "#efe6d6",
    stats: [s("Radius", "1,560.8 km"), s("Orbit", "3.55 days"), s("Ocean", "≈ 2× Earth's water"), s("Discovered", "1610, Galileo")],
    description:
      "Beneath a cracked ice crust perhaps 15–25 km thick lies a salty liquid ocean. That makes Europa one of the most promising places to search for life beyond Earth. NASA's Europa Clipper is on its way there.",
  },
  {
    id: "ganymede",
    scale: "solar",
    name: "Ganymede",
    kind: "Galilean moon of Jupiter",
    tagline: "The largest moon in the Solar System.",
    accent: "#b2a796",
    stats: [s("Radius", "2,634.1 km"), s("Orbit", "7.15 days"), s("Magnetic field", "Yes, its own"), s("Discovered", "1610, Galileo")],
    description:
      "Ganymede is larger than Mercury, and it is the only moon known to generate its own magnetic field, which produces aurorae. A subsurface ocean may hold more water than all of Earth's oceans.",
  },
  {
    id: "callisto",
    scale: "solar",
    name: "Callisto",
    kind: "Galilean moon of Jupiter",
    tagline: "The most heavily cratered surface in the Solar System.",
    accent: "#6e665a",
    stats: [s("Radius", "2,410.3 km"), s("Orbit", "16.69 days"), s("Surface age", "≈ 4 billion years"), s("Discovered", "1610, Galileo")],
    description:
      "Callisto's ancient, dark surface has barely changed in four billion years. It is covered edge to edge with impact craters, including the 3,800 km Valhalla multi-ring basin.",
  },
  {
    id: "saturn",
    scale: "solar",
    name: "Saturn",
    kind: "Gas giant",
    tagline: "The jewel of the Solar System.",
    accent: "#e8d3a2",
    stats: [
      s("Radius", "58,232 km"),
      s("Mass", "95.2 Earths"),
      s("Year", "29.46 years"),
      s("Day", "10 h 34 m"),
      s("Rings", "≈ 282,000 km wide"),
      s("Moons", "274"),
    ],
    description:
      "Saturn's rings are mostly water ice, from dust grains up to boulders the size of houses. They span about 282,000 km yet are typically only about 10 m thick. Saturn is the least dense planet: on average, less dense than water.",
    fact: "Saturn has more known moons than any other planet: 274 as of 2025.",
  },
  {
    id: "titan",
    scale: "solar",
    name: "Titan",
    kind: "Moon of Saturn",
    tagline: "A moon with rain, rivers and seas, made of methane.",
    accent: "#d99a45",
    stats: [s("Radius", "2,574.7 km"), s("Orbit", "15.95 days"), s("Surface", "−179 °C · 1.5 bar"), s("Landed", "Huygens, 2005")],
    description:
      "Titan is the only moon with a thick atmosphere, mostly nitrogen and denser than Earth's. Liquid methane and ethane fill lakes and seas near its poles. NASA's Dragonfly rotorcraft is due to launch there in 2028.",
  },
  {
    id: "uranus",
    scale: "solar",
    name: "Uranus",
    kind: "Ice giant",
    tagline: "The planet that rolls around the Sun on its side.",
    accent: "#9fe3ea",
    stats: [
      s("Radius", "25,362 km"),
      s("Mass", "14.5 Earths"),
      s("Year", "84 years"),
      s("Day", "17 h 14 m, retrograde"),
      s("Axial tilt", "97.8°"),
      s("Moons", "28+"),
    ],
    description:
      "Uranus is tilted almost 98°, probably by an ancient collision, so each pole gets 42 years of continuous sunlight and then 42 years of darkness. Methane in its atmosphere absorbs red light and gives it its pale cyan colour.",
  },
  {
    id: "neptune",
    scale: "solar",
    name: "Neptune",
    kind: "Ice giant",
    tagline: "The windiest world: supersonic winds of 2,100 km/h.",
    accent: "#7d9fff",
    stats: [
      s("Radius", "24,622 km"),
      s("Mass", "17.1 Earths"),
      s("Year", "164.8 years"),
      s("Day", "16 h 6 m"),
      s("Cloud tops", "−200 °C"),
      s("Moons", "16"),
    ],
    description:
      "Neptune was found by mathematics before anyone saw it: its position was predicted from irregularities in Uranus's orbit in 1846. Its largest moon, Triton, orbits backwards and is probably a captured Kuiper Belt object.",
    fact: "Neptune has completed only one orbit since its discovery, in 2011.",
  },
  {
    id: "pluto",
    scale: "solar",
    name: "Pluto",
    kind: "Dwarf planet · Kuiper Belt",
    tagline: "A small world with a heart of nitrogen ice.",
    accent: "#b49c88",
    stats: [
      s("Radius", "1,188.3 km"),
      s("Year", "247.9 years"),
      s("Day", "6.39 days, retrograde"),
      s("Temperature", "−229 °C"),
      s("Moons", "5"),
      s("Visited", "New Horizons, 2015"),
    ],
    description:
      "New Horizons revealed nitrogen glaciers, water-ice mountains and a thin hazy atmosphere. Sputnik Planitia, the heart-shaped plain, is a 1,000 km basin of slowly churning nitrogen ice.",
  },
];

const NEW_SOLAR: CosmicObject[] = [
  {
    id: "halley",
    scale: "solar",
    name: "Halley's Comet",
    kind: "Periodic comet · 1P/Halley",
    tagline: "The only famous comet you can see twice in a lifetime.",
    accent: "#a8d8ff",
    stats: [s("Period", "75.3 years"), s("Last perihelion", "9 Feb 1986"), s("Next perihelion", "28 Jul 2061"), s("Nucleus", "15 × 8 km")],
    description:
      "Edmond Halley worked out in 1705 that comets seen in 1531, 1607 and 1682 were one object, and predicted its return in 1758. It came back on schedule. Its orbit is retrograde and very eccentric: it swings from inside Venus's orbit out beyond Neptune's.",
    fact: "Dust shed by Halley causes two meteor showers every year: the Eta Aquariids in May and the Orionids in October.",
  },
  {
    id: "encke",
    scale: "solar",
    name: "Comet Encke",
    kind: "Periodic comet · 2P/Encke",
    tagline: "The comet with the shortest known period among bright comets.",
    accent: "#b8ffe6",
    stats: [s("Period", "3.30 years"), s("Last perihelion", "22 Oct 2023"), s("Next perihelion", "Feb 2027"), s("Nucleus", "≈ 4.8 km")],
    description: "Encke never travels farther out than the asteroid belt, so it returns every 3.3 years. Its debris stream gives Earth the Taurid meteor showers. Fast-forward a few months to watch it brighten as it approaches the Sun.",
  },
  {
    id: "iss",
    scale: "solar",
    name: "International Space Station",
    kind: "Crewed space station",
    tagline: "People have lived on it continuously since November 2000.",
    accent: "#e6eeff",
    stats: [s("Altitude", "≈ 420 km"), s("Speed", "≈ 7.66 km/s"), s("Period", "≈ 92.7 minutes"), s("Crew", "Usually 7")],
    description: "The ISS circles Earth about 15.5 times a day on an orbit tilted 51.6° to the equator. It is shown much farther out than it really is: at true scale it would skim just above the clouds.",
  },
  {
    id: "jwst",
    scale: "solar",
    name: "James Webb Space Telescope",
    kind: "Infrared space telescope",
    tagline: "A 6.5-metre golden mirror, 1.5 million km from Earth.",
    accent: "#ffd27a",
    stats: [s("Launched", "25 Dec 2021"), s("Orbiting", "Sun–Earth L2"), s("Mirror", "6.5 m, 18 segments"), s("Sunshield", "Tennis-court size")],
    description: "JWST orbits the second Lagrange point, where it stays in line with Earth as both go around the Sun. Its sunshield keeps the instruments below −220 °C so they can see faint infrared light from the first galaxies.",
  },
  {
    id: "voyager-1",
    scale: "solar",
    name: "Voyager 1",
    kind: "Interstellar probe",
    tagline: "The most distant human-made object.",
    accent: "#ffd38a",
    stats: [s("Launched", "5 Sep 1977"), s("Distance", "≈ 170 AU (late 2026)"), s("Speed", "≈ 17 km/s"), s("Light time", "≈ 24 hours")],
    description: "Voyager 1 flew past Jupiter in 1979 and Saturn in 1980, then headed up out of the plane of the planets. In 2012 it crossed the heliopause into interstellar space. Its path here is drawn through its real flyby dates.",
    fact: "Voyager 1 took the 'Pale Blue Dot' photo of Earth in 1990, from about 6 billion km away.",
  },
  {
    id: "voyager-2",
    scale: "solar",
    name: "Voyager 2",
    kind: "Interstellar probe",
    tagline: "The only spacecraft to visit Uranus and Neptune.",
    accent: "#9fd0ff",
    stats: [s("Launched", "20 Aug 1977"), s("Distance", "≈ 143 AU (late 2026)"), s("Speed", "≈ 15 km/s"), s("Light time", "≈ 20 hours")],
    description: "Voyager 2 used a rare alignment of the outer planets to fly past Jupiter, Saturn, Uranus and Neptune between 1979 and 1989. It entered interstellar space in 2018, heading south of the plane of the planets.",
  },
];

const JOURNEY: CosmicObject[] = [
  {
    id: "journey-sun",
    scale: "journey",
    name: "The Solar System in motion",
    kind: "Our galactic orbit",
    tagline: "Every planet rides along with the Sun around the Milky Way.",
    accent: "#ffd27a",
    stats: [
      s("Speed", "≈ 230 km/s (828,000 km/h)"),
      s("Galactic year", "≈ 225–250 million years"),
      s("Distance from centre", "≈ 26,000 ly"),
      s("Laps so far", "≈ 20"),
      s("Tilt of the planets' plane", "≈ 60° to the galactic disk"),
      s("Heading", "Toward Cygnus"),
    ],
    description:
      "The Sun circles the Milky Way and carries the whole Solar System with it: planets, moons, comets and even the Voyager probes. Each planet keeps orbiting the Sun at the same time, so its true path through the galaxy is a stretched spiral. The Sun also bobs up and down through the galactic disk every few tens of millions of years.",
    fact: "In the time it takes to read this sentence, you have travelled about 1,000 km around the galaxy.",
  },
  {
    id: "galactic-center",
    scale: "journey",
    name: "Galactic Centre",
    kind: "Centre of the Milky Way · Sgr A*",
    tagline: "The hub the Sun orbits, though not because of the black hole alone.",
    accent: "#ffcf8a",
    stats: [s("Distance", "≈ 26,000 ly"), s("Sgr A* mass", "4.3 million M☉"), s("Mass inside the Sun's orbit", "≈ 100 billion M☉")],
    description:
      "The Sun's orbit is shaped by all the mass inside it: hundreds of billions of stars, gas, dust and dark matter. The central black hole, Sagittarius A*, is a tiny fraction of that, less than 0.01%. Its gravity dominates only the innermost few light-years.",
    fact: "Above and below the centre, NASA's Fermi telescope found two giant bubbles of hot gas, each about 25,000 light-years tall. They shine only in gamma rays and X-rays, invisible to the eye, so they are not drawn here.",
  },
];

const STAR_FACTS: Record<string, { kind: string; tagline: string; description: string }> = {
  "alpha-centauri": {
    kind: "Binary star system",
    tagline: "The nearest Sun-like stars.",
    description:
      "Alpha Centauri A and B orbit each other every 79.9 years. Together with Proxima they form a triple system. To the naked eye the pair is the third-brightest point in the night sky.",
  },
  proxima: {
    kind: "Red dwarf",
    tagline: "The closest star to the Sun.",
    description:
      "Proxima Centauri is a small, flaring red dwarf with at least two planets. One of them, Proxima b, orbits in the star's habitable zone. Its light takes 4.24 years to reach us.",
  },
  barnard: {
    kind: "Red dwarf",
    tagline: "The fastest-moving star in our sky.",
    description:
      "Barnard's Star moves across the sky by about a Moon's width every 180 years. Four small rocky planets were confirmed around it in 2025.",
  },
  sirius: {
    kind: "Main-sequence star + white dwarf",
    tagline: "The brightest star in the night sky.",
    description:
      "Sirius A is twice the Sun's mass and 25 times as luminous. Its faint companion, Sirius B, is a white dwarf about the size of Earth that packs in roughly the mass of the Sun.",
  },
  "epsilon-eridani": {
    kind: "Young orange dwarf",
    tagline: "A young Sun with debris belts.",
    description:
      "Epsilon Eridani is about 400–800 million years old. It has dusty debris rings, much like the young Solar System's, and at least one giant planet.",
  },
  "tau-ceti": {
    kind: "Yellow dwarf",
    tagline: "A nearby Sun-like star with candidate planets.",
    description: "Tau Ceti is a stable, metal-poor G-type star and a long-time favourite target in the search for habitable worlds.",
  },
  procyon: {
    kind: "Subgiant + white dwarf",
    tagline: "The 'Little Dog Star', bright and close.",
    description: "Procyon A is beginning to swell into a subgiant. Like Sirius, it is orbited by a white dwarf companion.",
  },
  "61-cygni": {
    kind: "Binary orange dwarfs",
    tagline: "The first star to have its distance measured.",
    description:
      "In 1838 Friedrich Bessel measured 61 Cygni's parallax. It was the first measurement of the distance to any star other than the Sun.",
  },
  vega: {
    kind: "White main-sequence star",
    tagline: "The zero point of the stellar magnitude scale.",
    description:
      "Vega spins so fast that its equator bulges, and it is ringed by a disk of dust. About 12,000 years ago it was Earth's pole star, and it will be again around the year 13,700.",
  },
  altair: {
    kind: "White main-sequence star",
    tagline: "A rapidly spinning, flattened star.",
    description: "Altair rotates once every 9 hours, which flattens it into an ellipsoid about 20% wider at the equator than pole to pole.",
  },
  arcturus: {
    kind: "Red giant",
    tagline: "The brightest star in the northern sky.",
    description:
      "Arcturus is an aging giant 25 times the Sun's diameter. It is passing through the galactic disk on an unusual, steep orbit.",
  },
  fomalhaut: {
    kind: "White main-sequence star",
    tagline: "The star with the 'Eye of Sauron' debris ring.",
    description: "Fomalhaut is surrounded by a sharply edged ring of dust and ice, imaged by both Hubble and JWST.",
  },
  "trappist-1": {
    kind: "Ultracool red dwarf",
    tagline: "Seven Earth-sized planets around one tiny star.",
    description:
      "TRAPPIST-1 is barely larger than Jupiter, yet seven rocky planets circle it, all closer than Mercury is to the Sun. Three of them sit in the star's habitable zone. JWST is now measuring their temperatures and searching for atmospheres.",
  },
  pollux: {
    kind: "Orange giant",
    tagline: "The brightest star in Gemini, with a giant planet.",
    description: "Pollux is an evolved giant about nine times the Sun's radius, orbited by the gas giant Thestias.",
  },
};

const fmtLum = (l: number) => (l >= 1 ? `${l.toLocaleString("en", { maximumFractionDigits: 1 })} L☉` : `${l.toPrecision(2)} L☉`);

const NEIGHBORHOOD: CosmicObject[] = [
  {
    id: "sun-local",
    scale: "neighborhood",
    name: "The Sun",
    kind: "G2V · You are here",
    tagline: "From here, our whole Solar System is a single point of light.",
    accent: "#ffb35c",
    stats: [s("Luminosity", "1 L☉"), s("Nearest star", "4.24 ly away"), s("Stars within 20 ly", "≈ 130"), s("Galactic orbit", "≈ 230 million years")],
    description:
      "At this scale even Neptune's orbit is far smaller than a pixel. Most of our closest neighbours are dim red dwarfs, none of them visible to the naked eye.",
  },
  ...NEARBY_STARS.map<CosmicObject>((st) => {
    const extra = STAR_FACTS[st.id];
    const kind = extra?.kind ?? (st.spectral.startsWith("M") ? "Red dwarf" : st.spectral.startsWith("K") ? "Orange dwarf" : "Star");
    return {
      id: st.id,
      scale: "neighborhood",
      name: st.name,
      kind: `${kind} · ${st.spectral}`,
      tagline: extra?.tagline ?? `${st.ly} light-years from the Sun.`,
      accent: spectralColor(st.spectral),
      stats: [
        s("Distance", `${st.ly} ly`),
        s("Spectral type", st.spectral),
        s("Luminosity", fmtLum(st.lum)),
        s("Light left it in", `${Math.round(new Date().getFullYear() - st.ly)} AD`),
        ...(st.planets ? [s("Known planets", `${st.planets.length}: ${st.planets.join(", ")}`)] : []),
      ],
      description:
        extra?.description ??
        "Red dwarfs like this one make up about three quarters of the stars in the Milky Way. They burn so slowly that they will outlive the Sun by trillions of years.",
    };
  }),
];

const MILKY_WAY: CosmicObject[] = [
  {
    id: "sgr-a",
    scale: "milkyway",
    name: "Sagittarius A*",
    kind: "Supermassive black hole",
    tagline: "The black hole at the heart of the Milky Way.",
    accent: "#ffcf8a",
    stats: [s("Mass", "4.3 million M☉"), s("Distance", "≈ 26,000 ly"), s("Shadow imaged", "EHT, 2022"), s("Event horizon", "≈ 24 million km")],
    description:
      "Stars orbit Sgr A* at thousands of kilometres per second. Tracking those orbits proved the black hole exists and earned the 2020 Nobel Prize in Physics. The Event Horizon Telescope imaged its shadow in 2022.",
  },
  {
    id: "sun-mw",
    scale: "milkyway",
    name: "The Sun",
    kind: "Orion Spur · You are here",
    tagline: "26,000 light-years from the centre, in a minor spiral spur.",
    accent: "#ffe7a8",
    stats: [s("Orbital speed", "≈ 230 km/s"), s("Galactic year", "≈ 230 Myr"), s("Orbits completed", "≈ 20"), s("Above plane", "≈ 65 ly")],
    description:
      "The Sun circles the galaxy once every 230 million years or so. The last time it was at this point in its orbit, the first dinosaurs were appearing.",
  },
  {
    id: "orion-nebula",
    scale: "milkyway",
    name: "Orion Nebula",
    kind: "Emission nebula · M42",
    tagline: "The nearest large stellar nursery.",
    accent: "#ff6f8e",
    stats: [s("Distance", "1,344 ly"), s("Size", "≈ 24 ly"), s("Young stars", "≈ 2,000+"), s("Naked eye", "Yes")],
    description: "Ultraviolet light from the hot young Trapezium stars makes the hydrogen gas glow. Protoplanetary disks, the seeds of new solar systems, are forming inside it right now.",
  },
  {
    id: "carina-nebula",
    scale: "milkyway",
    name: "Carina Nebula",
    kind: "Emission nebula",
    tagline: "Home of Eta Carinae, one of the most massive stars known.",
    accent: "#ff8a5c",
    stats: [s("Distance", "≈ 8,500 ly"), s("Size", "≈ 230 ly"), s("Famous for", "JWST 'Cosmic Cliffs'"), s("Eta Carinae", "≈ 100+ M☉")],
    description: "One of the largest and brightest nebulae in the sky. Its 'Cosmic Cliffs' were among the first images released from the James Webb Space Telescope.",
  },
  {
    id: "eagle-nebula",
    scale: "milkyway",
    name: "Eagle Nebula",
    kind: "Emission nebula · M16",
    tagline: "Home of the Pillars of Creation.",
    accent: "#7fe3c2",
    stats: [s("Distance", "≈ 5,700 ly"), s("Pillar height", "≈ 4 ly"), s("Age", "≈ 1–2 Myr"), s("Imaged by", "Hubble, JWST")],
    description: "Columns of cold gas and dust are being sculpted and eroded by radiation from nearby massive stars. New stars are forming inside them.",
  },
  {
    id: "crab-nebula",
    scale: "milkyway",
    name: "Crab Nebula",
    kind: "Supernova remnant · M1",
    tagline: "The wreckage of a star seen exploding in 1054 AD.",
    accent: "#9fc6ff",
    stats: [s("Distance", "≈ 6,500 ly"), s("Pulsar spin", "30 times a second"), s("Expanding at", "≈ 1,500 km/s"), s("Recorded", "1054, China")],
    description: "Chinese astronomers recorded the supernova as a 'guest star' bright enough to see in daylight. A spinning neutron star at the centre powers the nebula's glow.",
  },
  {
    id: "omega-centauri",
    scale: "milkyway",
    name: "Omega Centauri",
    kind: "Globular cluster",
    tagline: "The largest star cluster in the Milky Way.",
    accent: "#ffe2b0",
    stats: [s("Distance", "≈ 17,100 ly"), s("Stars", "≈ 10 million"), s("Age", "≈ 12 Gyr"), s("Central black hole", "≈ 8,200 M☉")],
    description: "Omega Centauri may be the stripped core of a dwarf galaxy swallowed by the Milky Way. In 2024 astronomers found an intermediate-mass black hole at its centre.",
  },
];

const LOCAL_GROUP: CosmicObject[] = [
  {
    id: "milky-way-lg",
    scale: "localgroup",
    name: "Milky Way",
    kind: "Barred spiral galaxy · SBbc",
    tagline: "Home.",
    accent: "#ffd9a0",
    stats: [s("Diameter", "≈ 100,000 ly"), s("Stars", "100–400 billion"), s("Mass", "≈ 1.5 trillion M☉"), s("Age", "≈ 13.6 Gyr")],
    description: "The second-largest member of the Local Group. Dozens of satellite dwarf galaxies orbit it, and it is slowly absorbing some of them.",
  },
  {
    id: "andromeda",
    scale: "localgroup",
    name: "Andromeda Galaxy",
    kind: "Spiral galaxy · M31",
    tagline: "The largest galaxy in the Local Group, on a collision course with us.",
    accent: "#ffdcae",
    stats: [s("Distance", "2.54 million ly"), s("Diameter", "≈ 220,000 ly"), s("Stars", "≈ 1 trillion"), s("Approaching at", "≈ 110 km/s")],
    description: "Andromeda is the most distant object visible to the naked eye. Some recent studies put the chance of it merging with the Milky Way within 10 billion years at about 50%.",
    fact: "The light you would see from Andromeda tonight left it before Homo sapiens existed.",
  },
  {
    id: "triangulum",
    scale: "localgroup",
    name: "Triangulum Galaxy",
    kind: "Spiral galaxy · M33",
    tagline: "The third-largest member of the Local Group.",
    accent: "#cfe0ff",
    stats: [s("Distance", "2.73 million ly"), s("Diameter", "≈ 60,000 ly"), s("Stars", "≈ 40 billion"), s("Arms", "Flocculent")],
    description: "A loose, star-forming spiral that may be a satellite of Andromeda. It contains NGC 604, one of the largest stellar nurseries known.",
  },
  {
    id: "lmc",
    scale: "localgroup",
    name: "Large Magellanic Cloud",
    kind: "Barred irregular galaxy",
    tagline: "The Milky Way's largest satellite.",
    accent: "#d7e2ff",
    stats: [s("Distance", "163,000 ly"), s("Diameter", "≈ 32,000 ly"), s("Stars", "≈ 30 billion"), s("Famous for", "SN 1987A, Tarantula")],
    description: "Visible to the naked eye from the Southern Hemisphere. It hosts the Tarantula Nebula, the most active star-forming region in the Local Group.",
  },
  {
    id: "smc",
    scale: "localgroup",
    name: "Small Magellanic Cloud",
    kind: "Dwarf irregular galaxy",
    tagline: "Being slowly torn apart by its larger neighbours.",
    accent: "#d7e2ff",
    stats: [s("Distance", "200,000 ly"), s("Diameter", "≈ 19,000 ly"), s("Stars", "≈ 7 billion")],
    description: "A stream of gas called the Magellanic Bridge links it to the LMC, evidence of the gravitational tug-of-war between the two Clouds and the Milky Way.",
  },
  { id: "m32", scale: "localgroup", name: "M32", kind: "Compact elliptical", tagline: "A dense satellite of Andromeda.", accent: "#ffe0b0", stats: [s("Distance", "2.49 million ly"), s("Diameter", "≈ 6,500 ly")], description: "M32 may be the stripped remains of a once-larger galaxy that passed through Andromeda's disk." },
  { id: "m110", scale: "localgroup", name: "M110", kind: "Dwarf elliptical", tagline: "Andromeda's other bright companion.", accent: "#ffe0b0", stats: [s("Distance", "2.69 million ly"), s("Diameter", "≈ 17,000 ly")], description: "An unusual dwarf elliptical with dust and signs of recent star formation in its core." },
  { id: "sagittarius-dsph", scale: "localgroup", name: "Sagittarius Dwarf", kind: "Dwarf spheroidal", tagline: "A galaxy being eaten by the Milky Way.", accent: "#ffe0b0", stats: [s("Distance", "≈ 70,000 ly")], description: "Its stars are being pulled into long streams that wrap around the Milky Way. Its passages through our disk may have triggered bursts of star formation." },
  { id: "fornax", scale: "localgroup", name: "Fornax Dwarf", kind: "Dwarf spheroidal", tagline: "Six globular clusters in a tiny galaxy.", accent: "#ffe0b0", stats: [s("Distance", "≈ 460,000 ly")], description: "An unusually cluster-rich dwarf satellite of the Milky Way." },
  { id: "sculptor", scale: "localgroup", name: "Sculptor Dwarf", kind: "Dwarf spheroidal", tagline: "Faint, old and dark-matter dominated.", accent: "#ffe0b0", stats: [s("Distance", "≈ 290,000 ly")], description: "One of the first dwarf satellites discovered, in 1937 by Harlow Shapley." },
  { id: "leo-i", scale: "localgroup", name: "Leo I", kind: "Dwarf spheroidal", tagline: "A distant satellite near the bright star Regulus.", accent: "#ffe0b0", stats: [s("Distance", "≈ 820,000 ly")], description: "Leo I may be on its first fall into the Milky Way's gravity." },
  { id: "ngc-6822", scale: "localgroup", name: "Barnard's Galaxy", kind: "Barred irregular · NGC 6822", tagline: "Discovered by E. E. Barnard in 1884.", accent: "#d7e2ff", stats: [s("Distance", "≈ 1.6 million ly")], description: "Edwin Hubble's 1925 study of it helped prove that galaxies lie far beyond the Milky Way." },
  { id: "ic-1613", scale: "localgroup", name: "IC 1613", kind: "Dwarf irregular", tagline: "Nearly free of dust, a clear view of its stars.", accent: "#d7e2ff", stats: [s("Distance", "≈ 2.4 million ly")], description: "Its low dust content makes it a calibrator for the cosmic distance ladder." },
  { id: "wlm", scale: "localgroup", name: "Wolf–Lundmark–Melotte", kind: "Dwarf irregular", tagline: "An isolated loner at the Local Group's edge.", accent: "#d7e2ff", stats: [s("Distance", "≈ 3.0 million ly")], description: "WLM has evolved largely undisturbed by bigger neighbours, which makes it a time capsule of early galaxy formation." },
];

const UNIVERSE: CosmicObject[] = [
  {
    id: "laniakea",
    scale: "universe",
    name: "Laniakea Supercluster",
    kind: "Supercluster · You are here",
    tagline: "'Immeasurable heaven' in Hawaiian: our cosmic home.",
    accent: "#ffe6b8",
    stats: [s("Diameter", "≈ 520 million ly"), s("Galaxies", "≈ 100,000"), s("Mass", "≈ 10¹⁷ M☉"), s("Defined", "2014")],
    description: "Laniakea was defined by mapping how galaxies flow. All of its galaxies, including ours, drift toward a gravitational low called the Great Attractor.",
  },
  { id: "perseus-pisces", scale: "universe", name: "Perseus–Pisces", kind: "Supercluster", tagline: "One of the largest structures nearby.", accent: "#bcd2ff", stats: [s("Distance", "≈ 250 million ly")], description: "A long chain of galaxy clusters across the northern sky, bordering the Local Void." },
  { id: "coma", scale: "universe", name: "Coma Supercluster", kind: "Supercluster", tagline: "Where dark matter was first suspected.", accent: "#bcd2ff", stats: [s("Distance", "≈ 320 million ly"), s("Galaxies", "≈ 3,000 in the Coma Cluster")], description: "In 1933 Fritz Zwicky noticed that galaxies in the Coma Cluster move too fast to be held together by visible matter alone. It was the first evidence for dark matter." },
  { id: "shapley", scale: "universe", name: "Shapley Supercluster", kind: "Supercluster", tagline: "The most massive structure in the local universe.", accent: "#ffd2a8", stats: [s("Distance", "≈ 650 million ly"), s("Mass", "≈ 10¹⁶–10¹⁷ M☉")], description: "Its gravity contributes to the motion of the Local Group through space." },
  { id: "bootes-void", scale: "universe", name: "Boötes Void", kind: "Supervoid", tagline: "A vast, nearly empty bubble.", accent: "#9aa7d6", stats: [s("Distance", "≈ 700 million ly"), s("Diameter", "≈ 330 million ly"), s("Galaxies found", "≈ 60")], description: "If the Milky Way sat at its centre, we would not have known other galaxies existed until the 1960s." },
  { id: "sloan-great-wall", scale: "universe", name: "Sloan Great Wall", kind: "Galaxy wall", tagline: "1.37 billion light-years of galaxies.", accent: "#bcd2ff", stats: [s("Distance", "≈ 1 billion ly"), s("Length", "≈ 1.37 billion ly")], description: "A sheet of galaxies found in 2003 by the Sloan Digital Sky Survey." },
  { id: "hercules-wall", scale: "universe", name: "Hercules–Corona Borealis Great Wall", kind: "Galaxy filament", tagline: "Possibly the largest known structure in the universe.", accent: "#ffb48a", stats: [s("Distance", "≈ 10 billion ly"), s("Length", "≈ 10 billion ly")], description: "It was found through a clustering of gamma-ray bursts. Its size challenges the assumption that the universe is smooth on large scales." },
  { id: "jades-z14", scale: "universe", name: "JADES-GS-z14-0", kind: "Early galaxy · z ≈ 14.3", tagline: "Light from 290 million years after the Big Bang.", accent: "#ff7a52", stats: [s("Redshift", "z ≈ 14.32"), s("Light travel time", "≈ 13.5 Gyr"), s("Distance today", "≈ 33.6 billion ly"), s("Found by", "JWST, 2024")], description: "A surprisingly bright, large galaxy from the cosmic dawn. Its existence has forced astronomers to rethink how quickly the first galaxies formed." },
  {
    id: "cmb",
    scale: "universe",
    name: "Cosmic Microwave Background",
    kind: "Edge of the observable universe",
    tagline: "The afterglow of the Big Bang, 380,000 years after it began.",
    accent: "#ffb36b",
    stats: [s("Temperature", "2.725 K"), s("Redshift", "z ≈ 1,100"), s("Distance today", "≈ 46.5 billion ly"), s("Fluctuations", "1 part in 100,000")],
    description: "When the universe cooled enough for atoms to form, light could travel freely for the first time. We see that light today stretched into microwaves. Its tiny ripples seeded every galaxy you have flown past.",
    fact: "The universe is 13.8 billion years old, but expansion has carried the CMB's source 46.5 billion light-years away.",
  },
];

const SKY_IDS = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune"];
/** "My Sky" reuses the Solar System entries, seen from the ground. */
const SKY: CosmicObject[] = SKY_IDS.map((id) => {
  const o = SOLAR.find((x) => x.id === id)!;
  return { ...o, id: `sky-${id}`, scale: "sky", kind: `${o.kind} · in your sky` };
});

export const CATALOG: CosmicObject[] = [...SKY, ...SOLAR, ...NEW_SOLAR, ...JOURNEY, ...NEIGHBORHOOD, ...MILKY_WAY, ...LOCAL_GROUP, ...UNIVERSE];
export const CATALOG_BY_ID: Record<string, CosmicObject> = Object.fromEntries(CATALOG.map((o) => [o.id, o]));
export const objectsForScale = (scale: ScaleId) => CATALOG.filter((o) => o.scale === scale);
