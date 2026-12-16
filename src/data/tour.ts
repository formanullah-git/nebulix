import type { ScaleId } from "./scales";

export interface TourStep {
  scale: ScaleId;
  /** Object to fly to; null = the scale's home view. */
  focus: string | null;
  seconds: number;
  /** Simulation speed index while this step plays (optional). */
  speed?: number;
  title: { en: string };
  text: { en: string };
}

export const TOUR: TourStep[] = [
  {
    scale: "sky",
    focus: null,
    seconds: 10,
    title: { en: "Start where you stand" },
    text: {
      en: "This is the real sky above {city} right now. Every star is a real one, placed from the Hipparcos catalogue. The lines join the stars of the constellations.",
    },
  },
  {
    scale: "sky",
    focus: "sky-moon",
    seconds: 9,
    title: { en: "Our nearest neighbour" },
    text: {
      en: "The Moon's phase here is computed for this exact moment. Its light takes just 1.3 seconds to reach you.",
    },
  },
  {
    scale: "solar",
    focus: "earth",
    seconds: 10,
    title: { en: "Home, seen from space" },
    text: {
      en: "Leave the ground and Earth becomes a blue marble. City lights glow on its night side while clouds drift over the oceans.",
    },
  },
  {
    scale: "solar",
    focus: "sun",
    seconds: 9,
    title: { en: "The Sun" },
    text: {
      en: "A middle-aged star, 109 times wider than Earth. Every second it turns 600 million tonnes of hydrogen into helium.",
    },
  },
  {
    scale: "solar",
    focus: "jupiter",
    seconds: 9,
    title: { en: "The king of planets" },
    text: {
      en: "Jupiter's Great Red Spot is a storm wider than Earth. Its four big moons were the first ever seen orbiting another world.",
    },
  },
  {
    scale: "solar",
    focus: "saturn",
    seconds: 9,
    title: { en: "Rings of ice" },
    text: {
      en: "Saturn's rings are 282,000 km across but only about 10 metres thick. Notice the planet's shadow falling across them.",
    },
  },
  {
    scale: "solar",
    focus: null,
    seconds: 10,
    speed: 5,
    title: { en: "Clockwork of the planets" },
    text: {
      en: "Time now runs at a month per second. Every planet follows its real orbit, computed from NASA JPL orbital elements.",
    },
  },
  {
    scale: "journey",
    focus: "journey-sun",
    seconds: 14,
    title: { en: "We never stand still" },
    text: {
      en: "The whole Solar System travels around the Milky Way at 230 km/s. Every planet keeps orbiting the Sun on the way, so each one traces a spiral through the galaxy.",
    },
  },
  {
    scale: "neighborhood",
    focus: "proxima",
    seconds: 10,
    title: { en: "The nearest star" },
    text: {
      en: "Proxima Centauri is 4.24 light-years away. Even at the speed of our fastest spacecraft, the trip would take thousands of years.",
    },
  },
  {
    scale: "milkyway",
    focus: "sun-mw",
    seconds: 10,
    title: { en: "You are here" },
    text: {
      en: "Our Sun is one of perhaps 200 billion stars in the Milky Way, 26,000 light-years from its centre.",
    },
  },
  {
    scale: "milkyway",
    focus: "sgr-a",
    seconds: 11,
    title: { en: "The heart of the galaxy" },
    text: {
      en: "At the centre sits Sagittarius A*, a black hole of 4.3 million Suns. Close in, its gravity bends light into a glowing ring.",
    },
  },
  {
    scale: "localgroup",
    focus: "andromeda",
    seconds: 10,
    title: { en: "Our big neighbour" },
    text: {
      en: "Andromeda, 2.5 million light-years away, is heading our way. The two galaxies may merge in a few billion years.",
    },
  },
  {
    scale: "universe",
    focus: null,
    seconds: 11,
    title: { en: "The cosmic web" },
    text: {
      en: "Galaxies gather along vast filaments around empty voids. Every point of light here is an entire galaxy.",
    },
  },
  {
    scale: "universe",
    focus: "cmb",
    seconds: 12,
    title: { en: "The edge of what we can see" },
    text: {
      en: "The oldest light in the universe, released 380,000 years after the Big Bang, now 46.5 billion light-years away. The journey ends here.",
    },
  },
];
