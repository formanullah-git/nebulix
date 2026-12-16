import { useSettings } from "@/store/settings";
import { issDirection, useIss } from "@/lib/iss";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  BackSide,
  PerspectiveCamera,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Group,
} from "three";
import { clock } from "@/lib/clock";
import { EQUATORIAL_GAL_CENTER, EQUATORIAL_GAL_NORTH, equatorial } from "@/lib/coords";
import { SKY_BODIES, bodyRaDec, horizonQuaternion } from "@/lib/sky";
import { useRegisterBody } from "@/lib/registry";
import { PLANETS } from "@/data/planets";
import brightStars from "@/data/generated/brightstars.json";
import { useCosmos } from "@/store/cosmos";
import { useLang } from "@/i18n";
import { MilkyBand } from "../Sky";
import { CONSTELLATIONS, ConstellationLines, RealStars } from "../RealStars";
import { Glow } from "../Glow";
import { Label } from "../Label";
import { clickSelect, hoverCursor } from "../interaction";
import { createPlanetMaterial } from "../shaders/planet";
import { mapOptions, usePlanetMap } from "../solar/usePlanetMap";

const STAR_R = 1000;
const BODY_R = 900;
const GROUND_R = 800;
const DOME_R = 1500;

/** Shared, frame-updated sky state (sun altitude drives daylight). */
const skyState = { sunDir: new Vector3(0, -1, 0), day: 0 };

const DOME_VERTEX = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const DOME_FRAGMENT = /* glsl */ `
uniform vec3 uSunDir;
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  float alt = max(d.y, 0.0);
  float s = uSunDir.y;
  float day = smoothstep(-0.12, 0.12, s);
  float twilight = smoothstep(-0.32, -0.02, s) * (1.0 - smoothstep(0.0, 0.3, s));
  vec3 zenithDay = vec3(0.08, 0.26, 0.68);
  vec3 horizonDay = vec3(0.45, 0.66, 0.95);
  vec3 dayCol = mix(horizonDay, zenithDay, pow(alt, 0.45));
  vec3 night = mix(vec3(0.014, 0.02, 0.045), vec3(0.002, 0.004, 0.012), pow(alt, 0.35));
  vec3 col = mix(night, dayCol, day);
  float toward = max(dot(d, normalize(vec3(uSunDir.x, 0.0, uSunDir.z) + vec3(1e-5, 0.0, 0.0))), 0.0);
  col += vec3(1.0, 0.42, 0.12) * twilight * pow(toward, 3.0) * exp(-alt * 5.0) * 0.9;
  col += vec3(0.3, 0.18, 0.4) * twilight * exp(-alt * 3.0) * 0.25;
  float sunGlow = pow(max(dot(d, uSunDir), 0.0), 220.0) * 2.0 + pow(max(dot(d, uSunDir), 0.0), 12.0) * 0.25 * day;
  col += vec3(1.0, 0.92, 0.75) * sunGlow * step(0.0, s + 0.02);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const GROUND_FRAGMENT = /* glsl */ `
uniform float uDay;
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  float depth = clamp(-d.y, 0.0, 1.0);
  vec3 night = vec3(0.012, 0.014, 0.02);
  vec3 dayCol = vec3(0.07, 0.085, 0.06);
  vec3 col = mix(night, dayCol, uDay) * (1.0 - depth * 0.6);
  // A faint haze line just above the horizon.
  col += mix(vec3(0.05, 0.06, 0.1), vec3(0.3, 0.38, 0.5), uDay) * exp(-depth * 60.0) * 0.6;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function Dome() {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: DOME_VERTEX,
        fragmentShader: DOME_FRAGMENT,
        uniforms: { uSunDir: { value: skyState.sunDir } },
        side: BackSide,
        depthWrite: false,
      }),
    [],
  );
  return (
    <mesh material={material} renderOrder={-10} raycast={() => null}>
      <sphereGeometry args={[DOME_R, 64, 32]} />
    </mesh>
  );
}

function Ground() {
  const geometry = useMemo(() => new SphereGeometry(GROUND_R, 96, 24, 0, Math.PI * 2, Math.PI / 2 + 0.002, Math.PI / 2), []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: DOME_VERTEX,
        fragmentShader: GROUND_FRAGMENT,
        uniforms: { uDay: { value: 0 } },
        side: BackSide,
      }),
    [],
  );
  useFrame(() => (material.uniforms.uDay.value = skyState.day));
  return <mesh geometry={geometry} material={material} renderOrder={20} raycast={() => null} />;
}

const MOON_SCALE = 3;

function usePlanetMapIf(material: ShaderMaterial | null) {
  usePlanetMap(material ?? PLACEHOLDER_MATERIAL, material ? "moon" : "");
}
const PLACEHOLDER_MATERIAL = new ShaderMaterial();

function SkyBody({ id, name, radiusDeg, color, size }: { id: string; name: string; radiusDeg?: number; color: string; size: number }) {
  const ref = useRef<Group>(null);
  const select = useCosmos((s) => s.select);
  const isMoon = id === "sky-moon";
  const isSun = id === "sky-sun";
  const moonRadius = BODY_R * Math.tan(((radiusDeg ?? 0.26) * MOON_SCALE * Math.PI) / 180);
  const moonMat = useMemo(() => {
    if (!isMoon) return null;
    const m = createPlanetMaterial(
      { type: "rocky", colors: ["#77746f", "#b4b0a8", "#3e3c3a"], craters: 0.4, maria: 0.75, seed: 31 },
      moonRadius,
      undefined,
      // Own Sun vector: the sky Moon is lit from the Sun's direction at "infinity".
      { uniforms: { uSunPos: { value: new Vector3() } }, map: mapOptions("moon", "#a19d96") },
    );
    m.uniforms.uBump.value = 0;
    // The unlit side lets the sky show through (atmospheric light is in front of it).
    m.transparent = true;
    m.blending = AdditiveBlending;
    m.depthWrite = false;
    return m;
  }, [isMoon, moonRadius]);
  useRegisterBody(id, ref, isMoon ? moonRadius : size, 1);
  const moonMesh = useRef<Group>(null);
  usePlanetMapIf(moonMat);

  useFrame(() => {
    // The Sun is effectively at infinity in its direction, which gives the phase.
    if (moonMat) moonMat.uniforms.uSunPos.value.copy(skyState.sunDir).multiplyScalar(1e7);
    // Near side toward the observer at the centre.
    if (moonMesh.current && ref.current) moonMesh.current.lookAt(0, 0, 0);
  });

  return (
    <group ref={ref}>
      {isMoon && moonMat ? (
        <group ref={moonMesh}>
          <mesh material={moonMat} rotation={[0, -Math.PI / 2, 0]} onClick={(e) => clickSelect(e, () => select(id))} {...hoverCursor}>
            <sphereGeometry args={[moonRadius, 64, 48]} />
          </mesh>
        </group>
      ) : (
        <>
          <Glow color={color} size={size} intensity={isSun ? 3 : 1.6} spikes={isSun ? 0 : 0.35} />
          <mesh visible={false} onClick={(e) => clickSelect(e, () => select(id))} {...hoverCursor}>
            <sphereGeometry args={[Math.max(12, size * 0.4), 8, 8]} />
          </mesh>
        </>
      )}
      <Label id={id} name={name} position={[0, (isMoon ? moonRadius : size * 0.25) + 4, 0]} rank={1} />
    </group>
  );
}

const BODY_LOOK: Record<string, { color: string; size: number }> = {
  "sky-sun": { color: "#fff1c8", size: 120 },
  "sky-moon": { color: "#e8e6df", size: 40 },
  "sky-mercury": { color: "#d8cfc4", size: 18 },
  "sky-venus": { color: "#fff6dc", size: 34 },
  "sky-mars": { color: "#ff9a6a", size: 22 },
  "sky-jupiter": { color: "#ffe6c0", size: 30 },
  "sky-saturn": { color: "#f2dcae", size: 24 },
  "sky-uranus": { color: "#bff4f8", size: 12 },
  "sky-neptune": { color: "#a9bcff", size: 11 },
};

function useWheelFov() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    let push = 0;
    let timer = 0;
    const onWheel = (e: WheelEvent) => {
      const st = useCosmos.getState();
      if (st.phase !== "idle") return;
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      if (delta > 0 && camera.fov >= 99.5) {
        push += delta;
        const progress = Math.min(1, push / 420);
        st.setEdgePush({ dir: 1, progress });
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          push = 0;
          useCosmos.getState().setEdgePush(null);
        }, 900);
        if (progress >= 1) {
          push = 0;
          st.stepScale(1);
        }
        return;
      }
      push = 0;
      camera.fov = Math.max(15, Math.min(100, camera.fov * Math.exp(delta * 0.0012)));
      camera.updateProjectionMatrix();
    };
    gl.domElement.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      gl.domElement.removeEventListener("wheel", onWheel);
      window.clearTimeout(timer);
      camera.fov = 45;
      camera.updateProjectionMatrix();
    };
  }, [camera, gl]);
}

const GAL_N = EQUATORIAL_GAL_NORTH.clone().normalize();
const GAL_C = EQUATORIAL_GAL_CENTER.clone().normalize();

/** The live ISS, where it is right now above this place's horizon (only with live data). */
function IssMarker({ lat, lon, name }: { lat: number; lon: number; name: string }) {
  useIss();
  const ref = useRef<Group>(null);
  useFrame(() => {
    if (!ref.current) return;
    const dir = issDirection(lat, lon);
    ref.current.visible = !!dir;
    if (dir) ref.current.position.set(dir[0] * 590, dir[1] * 590, dir[2] * 590);
  });
  return (
    <group ref={ref} visible={false}>
      <mesh raycast={() => null}>
        <sphereGeometry args={[2.2, 12, 12]} />
        <meshBasicMaterial color="#eef1ff" />
      </mesh>
      <Label name={name} position={[0, 0, 0]} />
    </group>
  );
}

export function MySkyScene() {
  const sky = useRef<Group>(null);
  const bodies = useRef<Record<string, Group | null>>({});
  const observer = useCosmos((s) => s.observer);
  const showOrbits = useCosmos((s) => s.showOrbits);
  const showConstellations = useSettings((s) => s.constellations);
  const { t } = useLang();
  const q = useMemo(() => new Quaternion(), []);
  const tmp = useMemo(() => new Vector3(), []);
  const lastBodyUpdate = useRef(-1);
  useWheelFov();

  useFrame(() => {
    if (!sky.current) return;
    horizonQuaternion(clock.jd, observer.lat, observer.lon, q);
    sky.current.quaternion.copy(q);
    // Body ephemerides are relatively costly; refresh a few times per simulated minute.
    if (Math.abs(clock.jd - lastBodyUpdate.current) > 1 / 1440 / 4 || lastBodyUpdate.current < 0) {
      lastBodyUpdate.current = clock.jd;
      for (const b of SKY_BODIES) {
        const g = bodies.current[b.id];
        if (!g) continue;
        const { ra, dec } = bodyRaDec(b.body, clock.jd, observer);
        g.position.copy(equatorial(ra, dec, BODY_R));
      }
    }
    const sun = bodies.current["sky-sun"];
    if (sun) {
      sun.getWorldPosition(tmp);
      skyState.sunDir.copy(tmp).normalize();
      skyState.day = Math.min(1, Math.max(0, (skyState.sunDir.y + 0.12) / 0.24));
    }
  });

  const brightness = () => 1 - skyState.day * 0.97;
  const constellationLabels = CONSTELLATIONS.filter((c) => c.rank <= 2);
  const named = (brightStars as { en: string; ra: number; dec: number; mag: number; label?: number }[]).filter(
    // The brightest stars, plus every star with a traditional name (Big Dipper, nakshatras).
    (s) => s.mag < 1.6 || s.en === "Polaris" || s.label === 1,
  );

  return (
    <>
      <Dome />
      <group ref={sky}>
        <MilkyBand galNorth={GAL_N} galCenter={GAL_C} radius={STAR_R * 1.1} intensity={1.4} opacity={brightness} />
        <RealStars radius={STAR_R} brightness={brightness} scale={1.15} />
        {showOrbits && showConstellations && <ConstellationLines radius={STAR_R * 0.99} opacity={0.28} />}
        {showConstellations && constellationLabels.map((c) => (
          <Label key={c.id} name={c.en} position={equatorial(c.at[0], c.at[1], STAR_R * 0.98)} tone="grid" />
        ))}
        {named.map((s) => (
          <Label key={s.en} name={s.en} position={equatorial(s.ra, s.dec + 0.8, STAR_R * 0.98)} tone="muted" />
        ))}
        {SKY_BODIES.map((b) => {
          const planet = PLANETS.find((p) => `sky-${p.id}` === b.id);
          const look = BODY_LOOK[b.id];
          return (
            <group key={b.id} ref={(g) => void (bodies.current[b.id] = g)}>
              <SkyBody id={b.id} name={t(`body.${b.id.slice(4)}`, planet?.name ?? b.id)} color={look.color} size={look.size} radiusDeg={0.26} />
            </group>
          );
        })}
      </group>
      <Ground />
      {(["N", "E", "S", "W"] as const).map((k, i) => {
        const a = (i * Math.PI) / 2;
        return <Label key={k} name={t(`compass.${k}`, k)} position={[Math.sin(a) * 600, 6, -Math.cos(a) * 600]} persistent tone="muted" />;
      })}
      <Label name={t("sky.zenith", "Zenith")} position={[0, 600, 0]} tone="grid" />
      <IssMarker lat={observer.lat} lon={observer.lon} name="ISS · Space Station" />
    </>
  );
}

export const daylight = () => skyState.day;
