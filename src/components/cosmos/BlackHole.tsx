import { useMemo, useRef } from "react";
import { Billboard } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { CustomBlending, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector3, type Group } from "three";
import { NOISE } from "./shaders/noise";

const VERTEX = /* glsl */ `
varying vec3 vPosW;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPosW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

/**
 * Ray-traced Schwarzschild black hole. Each pixel's ray is integrated
 * backwards through the hole's gravity (photon geodesic: a = −1.5·h²·x / r⁵,
 * units of the Schwarzschild radius) and picks up light where it crosses a
 * thin accretion disk. Doppler beaming brightens the approaching side.
 */
const FRAGMENT = /* glsl */ `
uniform vec3 uCenter;
uniform float uRs;
uniform float uTime;
uniform vec3 uDiskN;
uniform float uIntensity;
varying vec3 vPosW;
${NOISE}

vec3 diskColor(float r){
  float t = clamp((r - 3.0) / 9.0, 0.0, 1.0);
  vec3 inner = vec3(1.0, 0.93, 0.8) * 3.2;
  vec3 mid = vec3(1.0, 0.56, 0.2) * 1.5;
  vec3 outer = vec3(0.75, 0.22, 0.06) * 0.55;
  return t < 0.35 ? mix(inner, mid, t / 0.35) : mix(mid, outer, (t - 0.35) / 0.65);
}

void main(){
  vec3 ro = (cameraPosition - uCenter) / uRs;
  vec3 rd = normalize(vPosW - cameraPosition);
  vec3 n = normalize(uDiskN);
  vec3 b1 = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0)));
  vec3 b2 = cross(n, b1);

  float tca = dot(-ro, rd);
  vec3 pos = ro + rd * max(0.0, tca - 30.0);
  vec3 vel = rd;
  vec3 hv = cross(pos, vel);
  float h2 = dot(hv, hv);

  vec3 col = vec3(0.0);
  float alpha = 0.0;
  float prevSide = dot(pos, n);
  float minR = 1e9;

  for (int i = 0; i < 280; i++){
    float r = length(pos);
    minR = min(minR, r);
    if (r < 1.0) { alpha = 1.0; break; }
    // Smaller steps near the disk plane keep the crossing point precise.
    float dt = clamp(0.07 * r, 0.015, 0.9) * mix(0.35, 1.0, smoothstep(0.0, 1.5, abs(prevSide)));
    vec3 prevPos = pos;
    vel += -1.5 * h2 * pos / pow(r, 5.0) * dt;
    pos += vel * dt;
    float side = dot(pos, n);
    if (side * prevSide < 0.0) {
      // Interpolate to the exact plane crossing between the two steps.
      vec3 hit = mix(prevPos, pos, prevSide / (prevSide - side));
      vec3 pc = hit - n * dot(hit, n);
      float rc = length(pc);
      if (rc > 2.6 && rc < 12.5) {
        float ang = atan(dot(pc, b2), dot(pc, b1)) - uTime * 0.6 / pow(rc, 1.5);
        vec2 q = vec2(cos(ang), sin(ang)) * rc;
        float swirl = fbm3(vec3(q * 0.7, rc * 0.4));
        float dens = (0.55 + 0.45 * swirl) * (0.75 + 0.25 * sin(rc * 5.0 + swirl * 3.0));
        float edge = smoothstep(2.6, 3.4, rc) * smoothstep(12.5, 8.0, rc);
        vec3 vdir = normalize(cross(n, pc));
        float beta = min(0.7, sqrt(0.5 / rc));
        float cosA = dot(vdir, -normalize(vel));
        float D = sqrt(1.0 - beta * beta) / (1.0 - beta * cosA);
        float beam = pow(D, 3.0);
        vec3 c = diskColor(rc) * mix(vec3(1.0, 0.85, 0.7), vec3(0.85, 0.92, 1.0), clamp(D - 0.8, 0.0, 1.0));
        float a = clamp(edge * dens * 0.95, 0.0, 1.0);
        col += (1.0 - alpha) * c * a * beam;
        alpha += (1.0 - alpha) * a;
        if (alpha > 0.985) break;
      }
    }
    prevSide = side;
    if (r > 45.0 && dot(pos, vel) > 0.0) break;
  }
  // Thin photon ring from rays that skimmed the photon sphere (r ≈ 1.5).
  if (alpha < 1.0) {
    float rr = (minR - 1.52) * 7.0;   // pow() of a negative number is NaN on some GPUs
    float ring = exp(-rr * rr);
    col += (1.0 - alpha) * vec3(1.0, 0.8, 0.55) * ring * 1.4;
    alpha += (1.0 - alpha) * ring * 0.4;
  }
  gl_FragColor = vec4(col * uIntensity, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** Black hole explorer settings (viewing angle in degrees, disk brightness). */
export const bhFx = { tilt: 0, glow: 1 };

const DEFAULT_NORMAL: [number, number, number] = [0.18, 1, 0.12];

interface Props {
  /** Schwarzschild radius in world units. */
  rs: number;
  diskNormal?: [number, number, number];
  intensity?: number;
}

/** A gravitationally lensed black hole with an accretion disk. */
export function BlackHole({ rs, diskNormal = DEFAULT_NORMAL, intensity = 1 }: Props) {
  const group = useRef<Group>(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: {
          uCenter: { value: new Vector3() },
          uRs: { value: rs },
          uTime: { value: 0 },
          uDiskN: { value: new Vector3(...diskNormal) },
          uIntensity: { value: intensity },
        },
        transparent: true,
        depthWrite: false,
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: OneMinusSrcAlphaFactor,
      }),
    [rs, diskNormal, intensity],
  );
  const base = useMemo(() => new Vector3(...diskNormal).normalize(), [diskNormal]);
  const axis = useMemo(() => new Vector3(1, 0, 0), []);
  useFrame(({ clock }) => {
    group.current?.getWorldPosition(material.uniforms.uCenter.value);
    material.uniforms.uTime.value = clock.elapsedTime;
    // Black hole explorer: tilt the disk and change its brightness live.
    (material.uniforms.uDiskN.value as Vector3).copy(base).applyAxisAngle(axis, (bhFx.tilt * Math.PI) / 180);
    material.uniforms.uIntensity.value = intensity * bhFx.glow;
  });
  const size = rs * 30;
  return (
    <group ref={group}>
      <Billboard>
        <mesh material={material} renderOrder={12} raycast={() => null}>
          <planeGeometry args={[size, size]} />
        </mesh>
      </Billboard>
    </group>
  );
}
