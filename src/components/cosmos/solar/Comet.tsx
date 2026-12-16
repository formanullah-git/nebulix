import { useMemo, useRef } from "react";
import { useStaticOrbits } from "./staticPaths";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, PerspectiveCamera, ShaderMaterial, Vector3, type Group } from "three";
import type { CometDef } from "@/data/comets";
import { heliocentric, toDisplay } from "@/lib/astro";
import { clock } from "@/lib/clock";
import { mulberry32 } from "@/lib/rng";
import { useRegisterBody } from "@/lib/registry";
import { useCosmos } from "@/store/cosmos";
import { Glow } from "../Glow";
import { Label } from "../Label";
import { clickSelect, hoverCursor } from "../interaction";
import { OrbitLine } from "./OrbitLine";

/** Tail particles are laid out in the shader from live uniforms. */
const TAIL_VERTEX = /* glsl */ `
attribute vec3 aSeed;   // x: position along tail (0–1), y/z: spread
attribute float aKind;  // 0 = ion tail, 1 = dust tail
uniform vec3 uAnti;     // unit vector away from the Sun
uniform vec3 uBack;     // unit vector opposite the direction of motion
uniform float uLength;
uniform float uScale;
uniform vec3 uIon;
uniform vec3 uDust;
varying vec3 vColor;
void main(){
  float t = aSeed.x;
  vec3 side1 = normalize(cross(uAnti, uBack + vec3(0.0, 0.001, 0.0)));
  vec3 side2 = normalize(cross(uAnti, side1));
  vec3 dir;
  float width;
  if (aKind < 0.5) {
    dir = uAnti;
    width = 0.04 + 0.08 * t;
  } else {
    // Dust lags behind the orbit and fans out.
    dir = normalize(uAnti + uBack * (0.25 + 0.6 * t));
    width = 0.08 + 0.35 * t;
  }
  float len = uLength * (aKind < 0.5 ? 1.0 : 0.7);
  vec3 p = dir * t * len + (side1 * aSeed.y + side2 * aSeed.z) * width * len * 0.25;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float s = (aKind < 0.5 ? 0.05 : 0.08) * uScale / max(-mv.z, 0.001);
  gl_PointSize = clamp(s, 1.0, 14.0);
  float fade = (1.0 - t) * (1.0 - t);
  vColor = (aKind < 0.5 ? uIon : uDust) * fade * 0.35 * clamp(s, 0.2, 1.0);
}
`;

const TAIL_FRAGMENT = /* glsl */ `
varying vec3 vColor;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d2 = dot(c, c) * 4.0;
  if (d2 > 1.0) discard;
  gl_FragColor = vec4(vColor * exp(-d2 * 3.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function Comet({ def }: { def: CometDef }) {
  const group = useRef<Group>(null);
  const select = useCosmos((s) => s.select);
  const showOrbits = useStaticOrbits();
  const gl = useThree((s) => s.gl);
  const glow = useMemo(() => ({ value: 0.6 }), []);
  const tmp = useMemo(() => ({ au: new Vector3(), next: new Vector3(), disp: new Vector3() }), []);
  useRegisterBody(def.id, group, 0.5, 6);

  const geometry = useMemo(() => {
    const rand = mulberry32(def.id.length * 97);
    const n = 1400;
    const seed = new Float32Array(n * 3);
    const kind = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const g = () => (rand() + rand() + rand() - 1.5) / 1.5;
      seed.set([Math.pow(rand(), 0.7), g(), g()], i * 3);
      kind[i] = i % 3 === 0 ? 0 : 1;
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute("aSeed", new BufferAttribute(seed, 3));
    geo.setAttribute("aKind", new BufferAttribute(kind, 1));
    return geo;
  }, [def.id]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: TAIL_VERTEX,
        fragmentShader: TAIL_FRAGMENT,
        uniforms: {
          uAnti: { value: new Vector3(1, 0, 0) },
          uBack: { value: new Vector3(0, 0, 1) },
          uLength: { value: 0 },
          uScale: { value: 500 },
          uIon: { value: new Color("#7fb6ff") },
          uDust: { value: new Color("#ffe7b8") },
        },
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );

  useFrame(({ camera, size }) => {
    const g = group.current;
    if (!g) return;
    heliocentric(def.elements, clock.jd, tmp.au);
    const rAU = tmp.au.length();
    g.position.copy(toDisplay(tmp.au, tmp.disp));
    heliocentric(def.elements, clock.jd + 1, tmp.next);
    toDisplay(tmp.next, tmp.next);
    const u = material.uniforms;
    u.uAnti.value.copy(g.position).normalize();
    u.uBack.value.copy(g.position).sub(tmp.next).normalize();
    // Activity rises steeply inside ~4 AU, as ices start to sublimate.
    const activity = Math.max(0, Math.min(1, (4 - rAU) / 3.4)) ** 1.5;
    u.uLength.value = 9 * activity;
    glow.value = 0.25 + 1.6 * activity;
    const fov = (camera as PerspectiveCamera).fov;
    u.uScale.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan((fov * Math.PI) / 360));
  });

  return (
    <>
      <group ref={group}>
        <Glow color={def.color} size={1.6} intensityRef={glow} />
        <points geometry={geometry} material={material} frustumCulled={false} raycast={() => null} />
        <mesh visible={false} onClick={(e) => clickSelect(e, () => select(def.id))} {...hoverCursor}>
          <sphereGeometry args={[0.6, 8, 8]} />
        </mesh>
        <Label id={def.id} name={def.name} position={[0, 0.5, 0]} tone="muted" />
      </group>
      {showOrbits && <OrbitLine id={def.id} elements={def.elements} color={def.color} />}
    </>
  );
}
