import { PLANETS } from "@/data/planets";
import { useStaticOrbits } from "./staticPaths";
import { ECLIPTIC_GAL_CENTER, ECLIPTIC_GAL_NORTH } from "@/lib/coords";
import { q } from "@/lib/quality";
import { EQUATORIAL_TO_ECLIPTIC, Sky } from "../Sky";
import { Sun } from "./Sun";
import { Planet } from "./Planet";
import { Earth } from "./Earth";
import { OrbitLine } from "./OrbitLine";
import { Belt } from "./Belt";
import { Comet } from "./Comet";
import { Spacecraft } from "./Spacecraft";
import { COMETS } from "@/data/comets";

export function SolarSystemScene() {
  return (
    <>
      <Sky variant="milky" galNorth={ECLIPTIC_GAL_NORTH} galCenter={ECLIPTIC_GAL_CENTER} starFrame={EQUATORIAL_TO_ECLIPTIC} />
      <SolarSystemContent />
    </>
  );
}

/**
 * Everything in the Solar System, with the Sun at the local origin. Used as-is
 * by the Solar System layer and carried around the galaxy by the
 * "Solar System in Motion" layer.
 */
export function SolarSystemContent() {
  const showOrbits = useStaticOrbits();
  return (
    <>
      <Sun />
      {PLANETS.map((p) => (p.id === "earth" ? <Earth key={p.id} def={p} /> : <Planet key={p.id} def={p} />))}
      {showOrbits && PLANETS.map((p) => <OrbitLine key={p.id} id={p.id} elements={p.elements} color={p.orbitColor} />)}
      {COMETS.map((c) => (
        <Comet key={c.id} def={c} />
      ))}
      <Spacecraft />
      <Belt innerAU={2.15} outerAU={3.3} count={q(6000)} color="#c8b8a0" thickness={0.35} seed={3} />
      <Belt innerAU={30} outerAU={50} count={q(9000)} color="#9fb0c8" thickness={2.2} seed={5} brightness={0.7} />
    </>
  );
}
