/** Camera-led story that plays when the "Solar System in Motion" layer opens. */
export type JourneyShot = "galaxy" | "centre" | "sun";

export interface JourneyBeat {
  shot: JourneyShot;
  seconds: number;
  title: { en: string };
  text: { en: string };
}

export const JOURNEY_STORY: JourneyBeat[] = [
  {
    shot: "galaxy",
    seconds: 9,
    title: { en: "You are moving right now" },
    text: {
      en: "The whole Solar System is flying around the Milky Way at about 230 km/s, which is 828,000 km/h.",
    },
  },
  {
    shot: "centre",
    seconds: 10,
    title: { en: "Around the centre, not just the black hole" },
    text: {
      en: "The Sun orbits the galaxy's centre, 26,000 light-years away. What holds it on this path is all the mass inside the orbit (stars, gas and dark matter), not the black hole Sgr A* alone.",
    },
  },
  {
    shot: "sun",
    seconds: 10,
    title: { en: "The Sun brings everything along" },
    text: {
      en: "Closer in: Earth, Jupiter, Saturn and every other planet travel with the Sun as one system.",
    },
  },
  {
    shot: "sun",
    seconds: 13,
    title: { en: "Two motions at once" },
    text: {
      en: "Each planet keeps circling the Sun while the Sun moves forward, so every planet draws a spiral through the galaxy.",
    },
  },
  {
    shot: "sun",
    seconds: 9,
    title: { en: "Even the Voyagers ride along" },
    text: {
      en: "Voyager 1 and 2 have left the planets far behind, yet they still travel with the Sun around the galaxy.",
    },
  },
  {
    shot: "galaxy",
    seconds: 13,
    title: { en: "One lap: about 230 million years" },
    text: {
      en: "Pull back and the galactic clock speeds up. One lap takes about 225–250 million years. The Sun has made around 20 laps since it formed.",
    },
  },
];
