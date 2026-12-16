import { useMemo, useRef } from "react";
import { useStaticOrbits } from "./staticPaths";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Euler, LineBasicMaterial, Line, Vector3, type Group } from "three";
import { PLANETS } from "@/data/planets";
import { PROBES, jdOf, type Probe } from "@/data/spacecraft";
import { heliocentric, kmToUnitsTrue, moonDistance, toDisplay, viewMode } from "@/lib/astro";
import { clock } from "@/lib/clock";
import { SUN_WORLD } from "@/lib/solarFrame";
import { equatorial } from "@/lib/coords";
import { useRegisterBody } from "@/lib/registry";
import { SPEEDS, useCosmos } from "@/store/cosmos";
import { Glow } from "../Glow";
import { Label } from "../Label";
import { clickSelect, hoverCursor } from "../interaction";

const EQ_TO_ECL = new Euler((-23.4393 * Math.PI) / 180, 0, 0);
const planetById = (id: string) => PLANETS.find((p) => p.id === id)!;

/** Heliocentric AU position of a probe at a Julian date (piecewise between real encounters). */
function probeAU(p: Probe, jd: number, out: Vector3) {
  const pts = p.encounters.map((e) => ({ jd: jdOf(e.date), pos: heliocentric(planetById(e.body).elements, jdOf(e.date), new Vector3()) }));
  const heading = equatorial(p.heading.ra, p.heading.dec, 1).applyEuler(EQ_TO_ECL);
  const anchorJd = jdOf(p.anchor.date);
  const anchor = heading.clone().multiplyScalar(p.anchor.au);
  if (jd <= pts[0].jd) return null;
  for (let i = 0; i < pts.length - 1; i++) {
    if (jd <= pts[i + 1].jd) {
      const t = (jd - pts[i].jd) / (pts[i + 1].jd - pts[i].jd);
      return out.copy(pts[i].pos).lerp(pts[i + 1].pos, t);
    }
  }
  const last = pts[pts.length - 1];
  if (jd <= anchorJd) return out.copy(last.pos).lerp(anchor, (jd - last.jd) / (anchorJd - last.jd));
  return out.copy(anchor).addScaledVector(heading, (p.anchor.auPerYear * (jd - anchorJd)) / 365.25);
}

function ProbePath({ probe }: { probe: Probe }) {
  const showOrbits = useStaticOrbits();
  const line = useMemo(() => {
    const start = jdOf(probe.encounters[0].date) + 1;
    const end = jdOf("2032-01-01");
    const n = 900;
    const pts: number[] = [];
    const v = new Vector3();
    for (let i = 0; i <= n; i++) {
      // Denser sampling early on, where the planetary flybys are.
      const t = Math.pow(i / n, 1.6);
      if (probeAU(probe, start + (end - start) * t, v)) {
        toDisplay(v, v);
        pts.push(v.x, v.y, v.z);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
    const l = new Line(g, new LineBasicMaterial({ color: probe.color, transparent: true, opacity: 0.35, depthWrite: false, blending: AdditiveBlending }));
    l.raycast = () => {};
    l.frustumCulled = false;
    return l;
  }, [probe]);
  if (!showOrbits) return null;
  return <primitive object={line} />;
}

function ProbeModel({ color }: { color: string }) {
  // Dish antenna + boom, roughly Voyager-shaped; tiny, but visible up close.
  return (
    <group scale={0.05}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[1, 0.35, 32, 1, true]} />
        <meshBasicMaterial color="#e8e2d4" side={DoubleSide} />
      </mesh>
      <mesh position={[0, -0.5, 0]}>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshBasicMaterial color="#8a8478" />
      </mesh>
      <mesh position={[1.6, -0.5, 0]}>
        <boxGeometry args={[3, 0.05, 0.05]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

function Voyager({ probe }: { probe: Probe }) {
  const g = useRef<Group>(null);
  const select = useCosmos((s) => s.select);
  const v = useMemo(() => new Vector3(), []);
  useRegisterBody(probe.id, g, 0.3, 5);
  useFrame(() => {
    if (!g.current) return;
    const pos = probeAU(probe, clock.jd, v);
    g.current.visible = !!pos;
    if (pos) g.current.position.copy(toDisplay(pos, pos));
  });
  return (
    <>
      <group ref={g}>
        <Glow color={probe.color} size={1.4} intensity={1.6} spikes={0.4} />
        <ProbeModel color={probe.color} />
        <mesh visible={false} onClick={(e) => clickSelect(e, () => select(probe.id))} {...hoverCursor}>
          <sphereGeometry args={[1.2, 8, 8]} />
        </mesh>
        <Label id={probe.id} name={probe.name} position={[0, 0.6, 0]} rank={4} />
      </group>
      <ProbePath probe={probe} />
    </>
  );
}

const JWST_LAUNCH = jdOf("2021-12-25");

/** JWST at the Sun–Earth L2 point (drawn 2.4 units beyond Earth) on its halo orbit. */
function Jwst() {
  const g = useRef<Group>(null);
  const select = useCosmos((s) => s.select);
  const earth = PLANETS.find((p) => p.id === "earth")!;
  const tmp = useMemo(() => ({ e: new Vector3(), a: new Vector3(), s1: new Vector3(), s2: new Vector3() }), []);
  useRegisterBody("jwst", g, 0.1, 1.2);
  useFrame(() => {
    if (!g.current) return;
    g.current.visible = clock.jd > JWST_LAUNCH + 30;
    heliocentric(earth.elements, clock.jd, tmp.e);
    toDisplay(tmp.e, tmp.e);
    tmp.a.copy(tmp.e).normalize();
    tmp.s1.set(0, 1, 0).cross(tmp.a).normalize();
    tmp.s2.crossVectors(tmp.a, tmp.s1);
    const phase = ((clock.jd - JWST_LAUNCH) / 180) * Math.PI * 2;
    g.current.position
      .copy(tmp.e)
      .addScaledVector(tmp.a, moonDistance(2.4, 1.5e6))
      .addScaledVector(tmp.s1, Math.cos(phase) * moonDistance(0.28, 400000))
      .addScaledVector(tmp.s2, Math.sin(phase) * moonDistance(0.18, 250000));
    // Sunshield faces the Sun.
    g.current.lookAt(SUN_WORLD);
  });
  return (
    <group ref={g}>
      <Glow color="#ffd27a" size={0.5} intensity={1.4} />
      <group scale={0.035}>
        <mesh position={[0, 0, 0.6]}>
          <circleGeometry args={[1, 6]} />
          <meshBasicMaterial color="#d9a441" side={DoubleSide} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 4]}>
          <planeGeometry args={[3.2, 2.0]} />
          <meshBasicMaterial color="#b59adf" side={DoubleSide} transparent opacity={0.85} />
        </mesh>
      </group>
      <mesh visible={false} onClick={(e) => clickSelect(e, () => select("jwst"))} {...hoverCursor}>
        <sphereGeometry args={[0.25, 8, 8]} />
      </mesh>
      <Label id="jwst" name="JWST" position={[0, 0.15, 0]} maxDistance={30} tone="muted" />
    </group>
  );
}

/** The ISS on a 51.6° orbit, shown far above its true 420 km for visibility. */
export function Iss({ earthRadius }: { earthRadius: number }) {
  const pivot = useRef<Group>(null);
  const body = useRef<Group>(null);
  const select = useCosmos((s) => s.select);
  const angle = useRef(0);
  const r = viewMode.trueScale ? kmToUnitsTrue(6371 + 420) : earthRadius * 1.3;
  useRegisterBody("iss", body, 0.05, 0.7);
  useFrame((_, dt) => {
    if (!pivot.current) return;
    const speed = SPEEDS[useCosmos.getState().speedIndex].daysPerSecond;
    const rate = (2 * Math.PI * 1440) / 92.68; // rad per day
    if (speed <= 1 / 24) angle.current = ((clock.jd * rate) % (Math.PI * 2));
    else angle.current += Math.sign(clock.deltaDays) * Math.min(Math.abs(rate * clock.deltaDays), 2.5 * dt);
    pivot.current.rotation.y = angle.current;
  });
  return (
    <group rotation={[(51.6 * Math.PI) / 180, 0, 0]}>
      <group ref={pivot}>
        <group ref={body} position={[r, 0, 0]}>
          <Glow color="#e6eeff" size={0.12} intensity={1.6} />
          <group scale={0.012}>
            <mesh>
              <boxGeometry args={[4, 0.3, 0.3]} />
              <meshBasicMaterial color="#d8dce6" />
            </mesh>
            {[-1.6, -0.6, 0.6, 1.6].map((x) => (
              <mesh key={x} position={[x, 0, 0]}>
                <boxGeometry args={[0.5, 0.04, 2.2]} />
                <meshBasicMaterial color="#c99a3a" />
              </mesh>
            ))}
          </group>
          <mesh visible={false} onClick={(e) => clickSelect(e, () => select("iss"))} {...hoverCursor}>
            <sphereGeometry args={[0.1, 8, 8]} />
          </mesh>
          <Label id="iss" name="ISS" position={[0, 0.08, 0]} maxDistance={6} tone="muted" />
        </group>
      </group>
    </group>
  );
}

export function Spacecraft() {
  return (
    <>
      {PROBES.map((p) => (
        <Voyager key={p.id} probe={p} />
      ))}
      <Jwst />
    </>
  );
}
