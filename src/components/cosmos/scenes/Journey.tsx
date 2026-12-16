import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Line,
  LineBasicMaterial,
  LineLoop,
  ShaderMaterial,
  Vector3,
  type Group,
} from "three";
import { MILKY_WAY_PARAMS } from "@/data/deepsky";
import { PLANETS } from "@/data/planets";
import { PROBES } from "@/data/spacecraft";
import { clock } from "@/lib/clock";
import {
  ECLIPTIC_TO_GALACTIC,
  GALAXY_SCALE,
  SUN_ORBIT_RADIUS,
  journey,
  orbitPosition,
  orbitVelocityDir,
  travelRate,
  unitsToYears,
} from "@/lib/galacticOrbit";
import { markContainer, registry, useRegisterBody } from "@/lib/registry";
import { useCosmos } from "@/store/cosmos";
import { Sky } from "../Sky";
import { Galaxy } from "../Galaxy";
import { Glow } from "../Glow";
import { Label, LabelRange } from "../Label";
import { SolarSystemContent } from "../solar/SolarSystem";
import { StaticPaths } from "../solar/staticPaths";

// ── Galactic Centre ─────────────────────────────────────────────────────────
function GalacticCentre() {
  const ref = useRef<Group>(null);
  useRegisterBody("galactic-center", ref, 4000, 52000);
  // Only a label: at galaxy scale the black hole (24 million km across) is far too
  // small to see, so nothing is drawn for it here.
  return (
    <group ref={ref}>
      <Label id="galactic-center" name="Galactic Centre · Sgr A*" position={[0, 2500, 0]} minDistance={8000} rank={1} />
    </group>
  );
}

// ── The Sun's orbit around the galaxy ───────────────────────────────────────
function GalacticOrbitPath() {
  const showOrbits = useCosmos((s) => s.showOrbits);
  const line = useMemo(() => {
    const n = 1440;
    const pts = new Float32Array(n * 3);
    const v = new Vector3();
    for (let i = 0; i < n; i++) {
      orbitPosition(Math.PI + (i / n) * Math.PI * 2, v);
      pts.set([v.x, v.y, v.z], i * 3);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pts, 3));
    const l = new LineLoop(g, new LineBasicMaterial({ color: "#ffcf8a", transparent: true, opacity: 0.32, depthWrite: false, blending: AdditiveBlending }));
    l.raycast = () => {};
    l.frustumCulled = false;
    return l;
  }, []);
  if (!showOrbits) return null;
  return (
    <>
      <primitive object={line} />
      <Label name="Sun's path around the galaxy" position={orbitPosition(Math.PI * 1.5)} tone="muted" minDistance={20000} />
    </>
  );
}

// ── Helix trails: each body's real path through the galaxy ──────────────────
const TRAIL_VERTEX = /* glsl */ `
uniform float uCount;
varying float vT;
void main(){
  vT = float(gl_VertexID) / max(uCount - 1.0, 1.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const TRAIL_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vT;
void main(){
  float a = pow(vT, 1.6) * uOpacity;
  gl_FragColor = vec4(uColor * a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const TRAIL_POINTS = 1600;
const TRAILED: { id: string; color: string; opacity: number }[] = [
  { id: "sun", color: "#ffd27a", opacity: 0.9 },
  ...PLANETS.map((p) => ({ id: p.id, color: p.orbitColor, opacity: 0.85 })),
  ...PROBES.map((p) => ({ id: p.id, color: p.color, opacity: 0.7 })),
];

type Trail = { line: Line; positions: Float32Array; count: number; last: Vector3 };

function clearTrail(t: Trail) {
  t.count = 0;
  t.last.set(Infinity, 0, 0);
  t.line.geometry.setDrawRange(0, 0);
  (t.line.material as ShaderMaterial).uniforms.uCount.value = 0;
}

function HelixTrails() {
  const showOrbits = useCosmos((s) => s.showOrbits);
  const trails = useMemo(
    () =>
      TRAILED.map((t) => {
        const positions = new Float32Array(TRAIL_POINTS * 3);
        const g = new BufferGeometry();
        g.setAttribute("position", new BufferAttribute(positions, 3));
        g.setDrawRange(0, 0);
        const m = new ShaderMaterial({
          vertexShader: TRAIL_VERTEX,
          fragmentShader: TRAIL_FRAGMENT,
          uniforms: { uColor: { value: new Color(t.color) }, uOpacity: { value: t.opacity }, uCount: { value: 0 } },
          blending: AdditiveBlending,
          transparent: true,
          depthWrite: false,
        });
        const line = new Line(g, m);
        line.frustumCulled = false;
        line.raycast = () => {};
        return { ...t, line, positions, count: 0, last: new Vector3(Infinity, 0, 0) };
      }),
    [],
  );
  const tmp = useMemo(() => new Vector3(), []);
  const wasFar = useRef(true);

  useEffect(
    () => () => {
      for (const t of trails) {
        t.line.geometry.dispose();
        (t.line.material as ShaderMaterial).dispose();
      }
    },
    [trails],
  );

  useFrame(({ camera }) => {
    const camDist = camera.position.distanceTo(journey.position);
    // Far out, the galactic clock runs so fast that planet trails would be straight
    // streaks (and too small to see anyway). Clear them as the camera leaves, while
    // they are tiny on screen, and only record them again once it is back.
    const far = camDist > 3000;
    if (far && !wasFar.current) {
      for (const t of trails) if (t.id !== "sun") clearTrail(t);
    }
    wasFar.current = far;
    // Sample finely when close, coarsely when looking at the whole galaxy.
    const step = Math.max(0.25, camDist * 0.003);
    for (const t of trails) {
      if (far && t.id !== "sun") continue;
      const entry = registry.get(t.id);
      if (!entry || !entry.object.visible) continue;
      entry.object.getWorldPosition(tmp);
      if (tmp.distanceTo(t.last) < step) continue;
      t.last.copy(tmp);
      if (t.count === TRAIL_POINTS) {
        t.positions.copyWithin(0, 3);
        t.count--;
      }
      t.positions.set([tmp.x, tmp.y, tmp.z], t.count * 3);
      t.count++;
      const geo = t.line.geometry;
      geo.setDrawRange(0, t.count);
      (geo.attributes.position as BufferAttribute).needsUpdate = true;
      (t.line.material as ShaderMaterial).uniforms.uCount.value = t.count;
    }
  });

  if (!showOrbits) return null;
  return (
    <>
      {trails.map((t) => (
        <primitive key={t.id} object={t.line} />
      ))}
    </>
  );
}

// ── Markers that ride with the Solar System ─────────────────────────────────
const UP = new Vector3(0, 1, 0);

function DirectionArrow() {
  const ref = useRef<Group>(null);
  useFrame(() => ref.current?.quaternion.setFromUnitVectors(UP, journey.velocity));
  const length = 150;
  return (
    <group ref={ref}>
      <mesh position={[0, length / 2 + 12, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.35, 0.35, length, 8]} />
        <meshBasicMaterial color="#ffd27a" transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <mesh position={[0, length + 18, 0]} raycast={() => null}>
        <coneGeometry args={[3, 12, 16]} />
        <meshBasicMaterial color="#ffd27a" transparent opacity={0.8} depthWrite={false} />
      </mesh>
      <Label name="Direction of travel · 230 km/s" position={[0, length + 30, 0]} tone="muted" maxDistance={3000} />
    </group>
  );
}

/** Keeps the Solar System findable from far away: a glow that stays a constant size on screen. */
function SolarSystemMarker() {
  const ref = useRef<Group>(null);
  const intensity = useMemo(() => ({ value: 1 }), []);
  useFrame(({ camera }) => {
    if (!ref.current) return;
    const d = camera.position.distanceTo(journey.position);
    ref.current.scale.setScalar(Math.max(1, d * 0.035));
    intensity.value = Math.min(1.6, Math.max(0, (d - 1500) / 4000)) * 1.6;
  });
  return (
    <>
      <group ref={ref}>
        <Glow color="#ffe2a8" size={1} intensityRef={intensity} spikes={0.5} />
      </group>
      <Label id="journey-sun" name="Solar System (enlarged)" position={[0, 0, 0]} minDistance={2500} rank={0} />
    </>
  );
}

// ── Scene ───────────────────────────────────────────────────────────────────
export function JourneyScene() {
  const carrier = useRef<Group>(null);
  useRegisterBody("journey-sun", carrier, 60, 280);

  useEffect(() => {
    journey.reset(clock.jd);
    if (carrier.current) markContainer(carrier.current);
  }, []);

  // A. Galactic revolution: move the parent group of the whole Solar System.
  // Runs before other frame callbacks so everything inside reads this frame's position.
  useFrame(({ camera }, dt) => {
    const st = useCosmos.getState();
    const step = Math.min(dt, 0.1);
    const rate = st.paused ? 0 : travelRate(camera.position.distanceTo(journey.position)) * (st.reverse ? -1 : 1);
    journey.theta += (rate * step) / SUN_ORBIT_RADIUS;
    journey.galacticYears += unitsToYears(rate * step);
    journey.yearsPerSecond = unitsToYears(Math.abs(rate));
    orbitPosition(journey.theta, journey.position);
    orbitVelocityDir(journey.theta, journey.velocity);
    carrier.current?.position.copy(journey.position);
  }, -0.5);

  return (
    <>
      <Sky variant="deep" />
      <Galaxy params={MILKY_WAY_PARAMS} scale={GALAXY_SCALE} glowColor="#ffcf96" diskIntensity={0.85} maxPointSize={6} coreFade={16} />
      <GalacticCentre />
      <GalacticOrbitPath />
      <group ref={carrier}>
        <SolarSystemMarker />
        <DirectionArrow />
        {/* B. Planetary revolution: the unchanged Solar System, tilted ~60° to the galactic disk. */}
        <group quaternion={ECLIPTIC_TO_GALACTIC}>
          <LabelRange.Provider value={2500}>
            <StaticPaths.Provider value={false}>
              <SolarSystemContent />
            </StaticPaths.Provider>
          </LabelRange.Provider>
        </group>
      </group>
      <HelixTrails />
    </>
  );
}
