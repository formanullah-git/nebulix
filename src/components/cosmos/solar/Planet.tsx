import { useMemo, useRef } from "react";
import { useStaticOrbits } from "./staticPaths";
import { useFrame } from "@react-three/fiber";
import { Vector3, type Group, type Mesh } from "three";
import type { MoonDef, PlanetDef } from "@/data/planets";
import { moonRadius } from "@/data/planets";
import { heliocentric, moonDistance, toDisplay, J2000 } from "@/lib/astro";
import { clock } from "@/lib/clock";
import { SUN_WORLD } from "@/lib/solarFrame";
import { useRegisterBody } from "@/lib/registry";
import { useCosmos } from "@/store/cosmos";
import { createPlanetMaterial } from "../shaders/planet";
import { Label } from "../Label";
import { clickSelect, hoverCursor } from "../interaction";
import { Atmosphere } from "./Atmosphere";
import { Rings } from "./Rings";
import { useBlurredBody, useOrbitBlur } from "./orbitBlur";
import { mapOptions, usePlanetMap } from "./usePlanetMap";

const DEG = Math.PI / 180;
const SUN = SUN_WORLD;

/** Visual spin: true rate, but capped so fast-forward doesn't strobe. */
function spinStep(rotationHours: number, dtReal: number) {
  const rate = (2 * Math.PI * 24) / rotationHours; // rad per simulated day
  const step = rate * clock.deltaDays;
  const cap = 1.2 * dtReal;
  return Math.max(-cap, Math.min(cap, step));
}

export function Planet({ def }: { def: PlanetDef }) {
  const orbit = useRef<Group>(null);
  const body = useRef<Mesh>(null);
  const select = useCosmos((s) => s.select);
  const material = useMemo(
    () => createPlanetMaterial(def.surface, def.radius, def.atmosphere, { map: mapOptions(def.id, "colors" in def.surface ? def.surface.colors[1] : "#999999") }),
    [def],
  );
  usePlanetMap(material, def.id);
  const tmp = useMemo(() => new Vector3(), []);
  useRegisterBody(def.id, orbit, def.rings ? def.radius * def.rings.outer * 0.75 : def.radius);

  useFrame((_, dt) => {
    heliocentric(def.elements, clock.jd, tmp);
    orbit.current?.position.copy(toDisplay(tmp, tmp));
    if (body.current) body.current.rotation.y += spinStep(def.rotationHours, dt);
    material.uniforms.uTime.value = clock.elapsed;
  });

  return (
    <group ref={orbit}>
      <group rotation={[0, 0, def.tilt * DEG]}>
        <mesh
          ref={body}
          material={material}
          onClick={(e) => clickSelect(e, () => select(def.id))}
          {...hoverCursor}
        >
          <sphereGeometry args={[def.radius, 128, 96]} />
        </mesh>
        {def.atmosphere && (
          <Atmosphere radius={def.radius} sunPosition={SUN} {...def.atmosphere} />
        )}
        {def.rings && <Rings def={def.rings} planetRadius={def.radius} />}
      </group>
      {def.moons?.map((m) => <Moon key={m.id} def={m} />)}
      <Label id={def.id} name={def.name} position={[0, def.radius * 1.2 + 0.25, 0]} rank={def.id === "pluto" ? 2 : 1} />
    </group>
  );
}

function Moon({ def }: { def: MoonDef }) {
  const pivot = useRef<Group>(null);
  const body = useRef<Group>(null);
  const select = useCosmos((s) => s.select);
  const r = moonRadius(def.radiusKm);
  const dist = moonDistance(def.orbit, def.orbitKm);
  const material = useMemo(() => createPlanetMaterial(def.surface, r), [def, r]);
  const blur = useOrbitBlur(def.periodDays);
  const sphere = useRef<Group>(null);
  const tag = useRef<Group>(null);
  useBlurredBody(blur.state, sphere, tag);
  useRegisterBody(def.id, body, r, r * 6 + 0.6, blur.read);

  useFrame(() => {
    if (!pivot.current) return;
    const angle = def.phase + (2 * Math.PI * (clock.jd - J2000)) / def.periodDays;
    // The body rides the pivot, so it stays tidally locked to its planet.
    pivot.current.rotation.y = angle;
    material.uniforms.uTime.value = clock.elapsed;
  });

  return (
    <group rotation={[0, 0, def.inclination * DEG]}>
      <group ref={pivot}>
        <group ref={body} position={[dist, 0, 0]}>
          <group ref={sphere}>
            <mesh material={material} onClick={(e) => clickSelect(e, () => select(def.id))} {...hoverCursor}>
              <sphereGeometry args={[r, 64, 48]} />
            </mesh>
          </group>
          <group ref={tag}>
            <Label id={def.id} name={def.name} position={[0, r + 0.18, 0]} maxDistance={22} tone="muted" rank={3} />
          </group>
        </group>
      </group>
      <MoonOrbitRing radius={dist} />
    </group>
  );
}

function MoonOrbitRing({ radius }: { radius: number }) {
  const showOrbits = useStaticOrbits();
  if (!showOrbits) return null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
      <ringGeometry args={[radius * 0.996, radius * 1.004, 128]} />
      <meshBasicMaterial color="#8fb8ff" transparent opacity={0.14} depthWrite={false} />
    </mesh>
  );
}
