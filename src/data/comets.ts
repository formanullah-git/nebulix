import type { OrbitalElements } from "@/lib/astro";

export interface CometDef {
  id: string;
  name: string;
  elements: OrbitalElements;
  color: string;
}

/**
 * Osculating elements converted to the JPL L/ϖ form used by lib/astro
 * (rates: only mean longitude advances; planetary perturbations ignored).
 *   Halley: perihelion 1986-02-09, P = 75.32 yr
 *   Encke:  perihelion 2023-10-22, P = 3.30 yr
 */
export const COMETS: CometDef[] = [
  {
    id: "halley",
    name: "1P/Halley",
    color: "#a8d8ff",
    elements: { a: 17.834, e: 0.96714, i: 162.262, L: 236.16, peri: 169.75, node: 58.42, rates: { a: 0, e: 0, i: 0, L: 477.98, peri: 0, node: 0 } },
  },
  {
    id: "encke",
    name: "2P/Encke",
    color: "#b8ffe6",
    elements: { a: 2.2152, e: 0.8471, i: 11.35, L: 83.7, peri: 161.3, node: 334.2, rates: { a: 0, e: 0, i: 0, L: 10912.2, peri: 0, node: 0 } },
  },
];
