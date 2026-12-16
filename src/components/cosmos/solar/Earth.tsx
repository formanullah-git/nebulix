import { useEffect, useMemo, useRef, useState } from "react";
import { useStaticOrbits } from "./staticPaths";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  LineBasicMaterial,
  LineLoop,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Quaternion,
  Vector3,
  type Group,
  type Mesh,
} from "three";
import type { PlanetDef } from "@/data/planets";
import { moonRadius } from "@/data/planets";
import { heliocentric, moonDistance, toDisplay } from "@/lib/astro";
import { clock } from "@/lib/clock";
import { SUN_WORLD } from "@/lib/solarFrame";
import { earthRotationAngle, moonGeocentricKm } from "@/lib/eclipse";
import { useRegisterBody } from "@/lib/registry";
import { SPEEDS, useCosmos } from "@/store/cosmos";
import { createCloudMaterial, createEarthMaterial, createEclipseUniforms } from "../shaders/earth";
import { createPlanetMaterial } from "../shaders/planet";
import { Label } from "../Label";
import { clickSelect, hoverCursor } from "../interaction";
import { Atmosphere } from "./Atmosphere";
import { Iss } from "./Spacecraft";
import { useBlurredBody, useOrbitBlur } from "./orbitBlur";
import { mapOptions, usePlanetMap } from "./usePlanetMap";

const OBLIQUITY = (23.4393 * Math.PI) / 180;
const moonDisplayDistance = () => moonDistance(1.55, 384400);
const SUN = SUN_WORLD;

let texturePromise: Promise<{ day: Texture; night: Texture }> | null = null;
function loadEarthTextures(maxAniso: number) {
  if (!texturePromise) {
    const loader = new TextureLoader();
    const load = (f: string) =>
      loader.loadAsync(`${import.meta.env.BASE_URL}textures/${f}`).then((t) => {
        t.colorSpace = SRGBColorSpace;
        t.anisotropy = Math.min(8, maxAniso);
        return t;
      });
    texturePromise = Promise.all([load("earth-day.jpg"), load("earth-night.jpg")]).then(([day, night]) => ({ day, night }));
    texturePromise.catch(() => (texturePromise = null));
  }
  return texturePromise;
}

function useEarthTextures(enabled: boolean) {
  const gl = useThree((s) => s.gl);
  const [maps, setMaps] = useState<{ day: Texture; night: Texture } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadEarthTextures(gl.capabilities.getMaxAnisotropy())
      .then((m) => alive && setMaps(m))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [enabled, gl]);
  return enabled ? maps : null;
}

function spinStep(rotationHours: number, dtReal: number) {
  const step = ((2 * Math.PI * 24) / rotationHours) * clock.deltaDays;
  const cap = 1.2 * dtReal;
  return Math.max(-cap, Math.min(cap, step));
}

/** Earth with its real axial orientation, rotation, clouds and Moon. */
export function Earth({ def }: { def: PlanetDef }) {
  const orbit = useRef<Group>(null);
  const spin = useRef<Mesh>(null);
  const moonRef = useRef<Group>(null);
  const select = useCosmos((s) => s.select);
  const photo = useCosmos((s) => s.earthPhoto);
  const maps = useEarthTextures(photo);
  const eclipse = useMemo(createEclipseUniforms, []);
  const material = useMemo(() => createEarthMaterial(def.radius, maps, eclipse), [def.radius, maps, eclipse]);
  const clouds = useMemo(() => createCloudMaterial(eclipse), [eclipse]);
  const tmp = useMemo(() => ({ a: new Vector3(), b: new Vector3(), w: new Vector3(), moon: new Vector3(), q: new Quaternion() }), []);
  const moonBlur = useOrbitBlur(27.3217);
  useRegisterBody(def.id, orbit, def.radius);

  useFrame((_, dt) => {
    const g = orbit.current;
    if (!g) return;
    heliocentric(def.elements, clock.jd, tmp.a);
    g.position.copy(toDisplay(tmp.a, tmp.a));
    if (spin.current) {
      // True rotation angle (sidereal time) unless time runs so fast it would strobe.
      const fast = SPEEDS[useCosmos.getState().speedIndex].daysPerSecond > 1.01;
      if (fast) spin.current.rotation.y += spinStep(def.rotationHours, dt);
      else spin.current.rotation.y = earthRotationAngle(clock.jd);
      spin.current.updateWorldMatrix(true, false);
      material.uniforms.uSunObj.value.copy(spin.current.worldToLocal(tmp.b.copy(SUN))).normalize();
    }
    material.uniforms.uTime.value = clock.elapsed;
    clouds.uniforms.uTime.value = clock.elapsed;
    // Shared eclipse geometry (real-scale shadows), all in world space so it
    // stays right when the whole system is moved or tilted.
    g.getWorldPosition(tmp.w);
    g.getWorldQuaternion(tmp.q);
    eclipse.uEarthCenter.value.copy(tmp.w);
    eclipse.uSunDirW.value.copy(SUN_WORLD).sub(tmp.w).normalize();
    moonGeocentricKm(clock.jd, tmp.moon); // ecliptic (Solar System) axes
    eclipse.uMoonKm.value.copy(tmp.moon).applyQuaternion(tmp.q);
    eclipse.uKmPerUnit.value = 6371 / def.radius;
    moonRef.current?.position.copy(tmp.moon).normalize().multiplyScalar(moonDisplayDistance());
  });

  return (
    <group ref={orbit}>
      {/* Earth's pole tilts toward ecliptic longitude 90°: a rotation about X. */}
      <group rotation={[-OBLIQUITY, 0, 0]}>
        <mesh ref={spin} material={material} onClick={(e) => clickSelect(e, () => select(def.id))} {...hoverCursor}>
          <sphereGeometry args={[def.radius, 160, 120]} />
          <mesh material={clouds} scale={1.012} raycast={() => null} renderOrder={1}>
            <sphereGeometry args={[def.radius, 128, 96]} />
          </mesh>
        </mesh>
        {def.atmosphere && <Atmosphere radius={def.radius} sunPosition={SUN} {...def.atmosphere} />}
        <Iss earthRadius={def.radius} />
      </group>
      <group ref={moonRef}>
        <EarthMoon earthRadius={def.radius} eclipse={eclipse} blur={moonBlur} />
      </group>
      <MoonPath />
      <Label id={def.id} name={def.name} position={[0, def.radius * 1.2 + 0.25, 0]} rank={1} />
    </group>
  );
}

function EarthMoon({ eclipse, blur }: { earthRadius: number; eclipse: ReturnType<typeof createEclipseUniforms>; blur: ReturnType<typeof useOrbitBlur> }) {
  const group = useRef<Group>(null);
  const sphere = useRef<Group>(null);
  const tag = useRef<Group>(null);
  useBlurredBody(blur.state, sphere, tag);
  const select = useCosmos((s) => s.select);
  const r = moonRadius(1737.4);
  const center = useMemo(() => ({ value: new Vector3() }), []);
  const kmPerUnit = useMemo(() => ({ value: 1737.4 / r }), [r]);
  const material = useMemo(
    () =>
      createPlanetMaterial({ type: "rocky", colors: ["#77746f", "#b4b0a8", "#3e3c3a"], craters: 0.45, maria: 0.75, seed: 31 }, r, undefined, {
        map: mapOptions("moon", "#a19d96"),
        defines: { LUNAR_ECLIPSE: "" },
        uniforms: { uSunDirW: eclipse.uSunDirW, uMoonKm: eclipse.uMoonKm, uMoonCenter: center, uKmPerUnit: kmPerUnit },
      }),
    [r, eclipse, center, kmPerUnit],
  );
  const earthPos = useMemo(() => new Vector3(), []);
  usePlanetMap(material, "moon");
  useRegisterBody("moon", group, r, r * 6 + 0.6, blur.read);

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    g.getWorldPosition(center.value);
    // Tidally locked: the near side always faces Earth.
    g.parent?.parent?.getWorldPosition(earthPos);
    g.lookAt(earthPos);
    material.uniforms.uTime.value = clock.elapsed;
  });

  return (
    <>
      <group ref={group}>
        <group ref={sphere}>
          {/* The map's centre (longitude 0, the near side) is on +X; the group's +Z faces Earth. */}
          <mesh material={material} rotation={[0, -Math.PI / 2, 0]} onClick={(e) => clickSelect(e, () => select("moon"))} {...hoverCursor}>
            <sphereGeometry args={[r, 96, 64]} />
          </mesh>
        </group>
      </group>
      <group ref={tag}>
        <Label id="moon" name="Moon" position={[0, r + 0.18, 0]} maxDistance={22} tone="muted" rank={3} />
      </group>
    </>
  );
}

/** The Moon's real path over the next sidereal month, at display distance. */
function MoonPath() {
  const showOrbits = useStaticOrbits();
  const [startJd, setStartJd] = useState(() => Math.floor(clock.jd));
  const line = useMemo(() => {
    const n = 160;
    const pts = new Float32Array(n * 3);
    const v = new Vector3();
    for (let i = 0; i < n; i++) {
      moonGeocentricKm(startJd + (i / n) * 27.3217, v).normalize().multiplyScalar(moonDisplayDistance());
      pts.set([v.x, v.y, v.z], i * 3);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pts, 3));
    const l = new LineLoop(g, new LineBasicMaterial({ color: "#8fb8ff", transparent: true, opacity: 0.22, depthWrite: false, blending: AdditiveBlending }));
    l.raycast = () => {};
    return l;
  }, [startJd]);
  useEffect(() => () => line.geometry.dispose(), [line]);
  useFrame(() => {
    if (Math.abs(clock.jd - startJd) > 6) setStartJd(Math.floor(clock.jd));
  });
  if (!showOrbits) return null;
  return <primitive object={line} />;
}
