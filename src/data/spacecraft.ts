import { dateToJD } from "@/lib/astro";

export interface Encounter {
  /** Planet id from data/planets, or "launch" (Earth). */
  body: string;
  date: string;
}

export interface Probe {
  id: string;
  name: string;
  color: string;
  encounters: Encounter[];
  /** Direction of travel today (J2000 RA/Dec, degrees) and distance at the anchor date. */
  heading: { ra: number; dec: number };
  anchor: { date: string; au: number; auPerYear: number };
}

export const PROBES: Probe[] = [
  {
    id: "voyager-1",
    name: "Voyager 1",
    color: "#ffd38a",
    encounters: [
      { body: "earth", date: "1977-09-05" },
      { body: "jupiter", date: "1979-03-05" },
      { body: "saturn", date: "1980-11-12" },
    ],
    heading: { ra: 258.25, dec: 12.1 },
    anchor: { date: "2025-01-01", au: 164.9, auPerYear: 3.58 },
  },
  {
    id: "voyager-2",
    name: "Voyager 2",
    color: "#9fd0ff",
    encounters: [
      { body: "earth", date: "1977-08-20" },
      { body: "jupiter", date: "1979-07-09" },
      { body: "saturn", date: "1981-08-25" },
      { body: "uranus", date: "1986-01-24" },
      { body: "neptune", date: "1989-08-25" },
    ],
    heading: { ra: 301.5, dec: -59.5 },
    anchor: { date: "2025-01-01", au: 137.2, auPerYear: 3.24 },
  },
];

export const jdOf = (iso: string) => dateToJD(new Date(`${iso}T00:00:00Z`));
