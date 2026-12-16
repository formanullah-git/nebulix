import { NOISE } from "./noise";

const OUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

export const UV_VERTEX = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/** Soft star / core glow with optional diffraction spikes. */
export const GLOW_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;
uniform float uSpikes;
varying vec2 vUv;
void main(){
  vec2 c = vUv - 0.5;
  float d = length(c) * 2.0;
  float g = exp(-d * d * 18.0) * 1.4 + exp(-d * 5.0) * 0.35 + exp(-d * 2.0) * 0.07;
  // atan(0, 0) is undefined: on iPhones it returns NaN at the exact centre pixel,
  // and bloom then smears that one pixel over the whole screen (black frame).
  float spikes = 0.0;
  if (uSpikes > 0.0 && d > 1e-4) {
    float a = atan(c.y, c.x);
    spikes = (pow(abs(cos(a)), 500.0) + pow(abs(sin(a)), 500.0)) * exp(-d * 2.6) * uSpikes;
  }
  float fade = smoothstep(1.0, 0.6, d);
  vec3 col = uColor * (g + spikes) * uIntensity * fade;
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}
`;

/** Nebula billboard: wispy fbm cloud. */
export const NEBULA_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uColor2;
uniform float uIntensity;
uniform float uSeed;
uniform float uTime;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 c = (vUv - 0.5) * 2.0;
  float d = length(c);
  vec3 q = vec3(c * 1.6, uSeed);
  float w = fbm3(q + vec3(0.0, 0.0, uTime * 0.01));
  float n = fbm(q * 1.3 + w * 1.2);
  float shape = smoothstep(1.0, 0.1, d + n * 0.45);
  float wisps = pow(max(0.0, 0.55 + n), 2.0);
  vec3 col = mix(uColor2, uColor, smoothstep(-0.2, 0.5, n)) * shape * wisps;
  col += uColor * exp(-d * d * 16.0) * 0.6;
  gl_FragColor = vec4(col * uIntensity, 1.0);
  ${OUT}
}
`;

export const SPHERE_VERTEX = /* glsl */ `
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vPosW;
void main(){
  vObj = normalize(position);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPosW = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const SUN_FRAGMENT = /* glsl */ `
uniform float uTime;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vPosW;
${NOISE}
void main(){
  vec3 p = normalize(vObj);
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vPosW);
  float t = uTime;
  vec3 warp = vec3(fbm3(p * 3.0 + t * 0.03), fbm3(p * 3.0 + 7.1 - t * 0.02), 0.0);
  float large = fbm(p * 3.5 + warp * 0.8 + vec3(0.0, t * 0.015, 0.0));
  float gran = snoise(p * 42.0 + vec3(t * 0.12)) * 0.5 + 0.5;
  float gran2 = snoise(p * 90.0 - vec3(t * 0.2)) * 0.5 + 0.5;
  float heat = 0.55 + 0.45 * large + 0.18 * (gran - 0.5) + 0.08 * (gran2 - 0.5);
  float spots = smoothstep(0.52, 0.62, fbm3(p * 2.2 + 40.0)) * smoothstep(0.55, 0.2, abs(p.y));
  heat -= spots * 0.55;
  vec3 deep = vec3(0.85, 0.22, 0.02);
  vec3 mid = vec3(1.0, 0.55, 0.12);
  vec3 hot = vec3(1.0, 0.9, 0.62);
  vec3 col = mix(deep, mid, smoothstep(0.15, 0.6, heat));
  col = mix(col, hot, smoothstep(0.6, 1.0, heat));
  float mu = max(dot(N, V), 0.0);
  col *= 0.42 + 0.58 * pow(mu, 0.45);
  col = mix(col * vec3(1.0, 0.6, 0.3), col, smoothstep(0.0, 0.35, mu));
  gl_FragColor = vec4(col * 3.2, 1.0);
  ${OUT}
}
`;

export const CORONA_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
uniform float uIntensity;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 c = vUv - 0.5;
  float d = length(c) * 2.0;           // 0 centre → 1 edge of quad
  float r = d / 0.2;                  // 1.0 ≈ photosphere edge (quad is 5× sun radius ×2)
  float a = d > 1e-4 ? atan(c.y, c.x) : 0.0;   // atan(0, 0) is NaN on some GPUs
  float streams = fbm3(vec3(cos(a) * 2.2, sin(a) * 2.2, uTime * 0.03 + r * 0.25)) * 0.5 + 0.5;
  float rays = pow(streams, 2.6) * exp(-max(r - 1.0, 0.0) * 1.7);
  float halo = exp(-max(r - 1.0, 0.0) * 3.2) * 0.85 + exp(-max(r - 1.0, 0.0) * 1.1) * 0.07;
  float glow = (halo + rays * 0.8) * smoothstep(1.0, 0.75, d);
  vec3 col = mix(uColor, vec3(1.0, 0.92, 0.78), exp(-max(r - 1.0, 0.0) * 3.0));
  gl_FragColor = vec4(col * glow * uIntensity, 1.0);
  ${OUT}
}
`;

export const ATMOSPHERE_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uSunPos;
uniform float uIntensity;
uniform float uEdge;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vPosW;
void main(){
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vPosW);
  vec3 L = normalize(uSunPos - vPosW);
  float k = -dot(N, V);
  float rim = pow(smoothstep(0.0, uEdge, k), 1.6);
  float lit = smoothstep(-0.35, 0.55, dot(N, L));
  float forward = pow(max(dot(-V, L), 0.0), 6.0) * 0.8;
  gl_FragColor = vec4(uColor * rim * (lit + forward) * uIntensity, 1.0);
  ${OUT}
}
`;

export const RING_VERTEX = /* glsl */ `
varying vec2 vLocal;
varying vec3 vPosW;
varying vec3 vNormalW;
void main(){
  vLocal = position.xy;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPosW = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0));
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const RING_FRAGMENT = /* glsl */ `
uniform float uInner;
uniform float uOuter;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uSunPos;
uniform vec3 uPlanetPos;
uniform float uPlanetR;
#ifdef RING_MAP
uniform sampler2D uRingMap;
#endif
varying vec2 vLocal;
varying vec3 vPosW;
varying vec3 vNormalW;
${NOISE}
float band(float t, float a, float b, float soft){ return smoothstep(a - soft, a, t) * (1.0 - smoothstep(b, b + soft, t)); }
void main(){
  float r = length(vLocal);
  float t = (r - uInner) / (uOuter - uInner);
  if (t < 0.0 || t > 1.0) discard;
  float fine = 0.6 + 0.4 * snoise(vec3(t * 90.0, 0.0, 0.0)) * 0.5 + 0.2 * snoise(vec3(t * 340.0, 1.0, 0.0));
  float density;
  vec3 col;
#if defined(RING_MAP)
  vec4 rm = texture2D(uRingMap, vec2(t, 0.5));
  density = rm.a;
  col = rm.rgb;
#elif defined(RING_SATURN)
  density = band(t, 0.0, 0.17, 0.01) * 0.22
          + band(t, 0.17, 0.52, 0.01) * 0.95
          + band(t, 0.575, 0.875, 0.006) * 0.68
          + band(t, 0.888, 0.93, 0.004) * 0.6
          + band(t, 0.972, 0.982, 0.002) * 0.5;
  density *= fine;
  col = mix(uC1, uC2, smoothstep(0.15, 0.5, t) * (1.0 - smoothstep(0.55, 0.95, t) * 0.4));
#else
  density = 0.0;
  density += band(t, 0.10, 0.11, 0.003);
  density += band(t, 0.24, 0.25, 0.003);
  density += band(t, 0.41, 0.418, 0.003);
  density += band(t, 0.55, 0.56, 0.003);
  density += band(t, 0.66, 0.672, 0.003);
  density += band(t, 0.93, 0.97, 0.004) * 1.2;
  density *= 0.5;
  col = mix(uC1, uC2, fine);
#endif
  // Planet shadow on the rings.
  vec3 L = normalize(uSunPos - vPosW);
  vec3 oc = vPosW - uPlanetPos;
  float b = dot(oc, L);
  float c = dot(oc, oc) - uPlanetR * uPlanetR;
  float shadow = (b < 0.0 && b * b - c > 0.0) ? 0.06 : 1.0;
  float lit = 0.35 + 0.65 * abs(dot(normalize(vNormalW), L));
  gl_FragColor = vec4(col * lit * shadow * 1.1, clamp(density, 0.0, 1.0));
  ${OUT}
}
`;

export const ORBIT_VERTEX = /* glsl */ `
attribute float aPhase;
varying float vPhase;
void main(){
  vPhase = aPhase;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const ORBIT_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uPhase;
uniform float uBase;
uniform float uOpacity;
varying float vPhase;
void main(){
  float behind = fract(uPhase - vPhase);
  float trail = pow(1.0 - behind, 5.0);
  float a = (uBase + trail * 0.9) * uOpacity;
  gl_FragColor = vec4(uColor * a, 1.0);
  ${OUT}
}
`;

/** Screen-space stars at infinity (sizes in CSS px). */
export const STARFIELD_VERTEX = /* glsl */ `
attribute float aSize;
attribute vec3 aColor;
attribute float aPhase;
uniform float uTime;
uniform float uPixelRatio;
varying vec3 vColor;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float tw = 0.78 + 0.22 * sin(uTime * (0.6 + aPhase * 2.5) + aPhase * 61.0);
  vColor = aColor * tw;
  gl_PointSize = aSize * uPixelRatio;
}
`;

export const STARFIELD_FRAGMENT = /* glsl */ `
uniform float uBrightness;
varying vec3 vColor;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c) * 2.0;
  float core = exp(-d * d * 5.0);
  if (d > 1.0) discard;
  gl_FragColor = vec4(vColor * core * uBrightness, 1.0);
  ${OUT}
}
`;

/** World-space sized particles (galaxies, cosmic web, belts). */
export const POINTS_VERTEX = /* glsl */ `
attribute float aSize;
attribute vec3 aColor;
uniform float uScale;
uniform float uMaxSize;
uniform float uNearFade;
uniform float uCamSpeed;
varying vec3 vColor;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float s = aSize * uScale / max(-mv.z, 0.001);
  gl_PointSize = clamp(s, 1.0, uMaxSize);
  // Sub-pixel points fade instead of popping; points right next to the camera fade out.
  float near = uNearFade > 0.0 ? smoothstep(uNearFade * 0.2, uNearFade, -mv.z) : 1.0;
  #ifdef SPEED_FADE
  // While the camera flies, nearby points would race across the screen and flicker.
  // Fade each point by how fast it slides across the view (radians per second).
  float sweep = uCamSpeed / max(-mv.z, 0.001);
  near *= 1.0 - smoothstep(0.035, 0.14, sweep);
  #endif
  vColor = aColor * clamp(s, 0.05, 1.0) * near;
}
`;

export const POINTS_FRAGMENT = /* glsl */ `
uniform float uBrightness;
varying vec3 vColor;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d2 = dot(c, c) * 4.0;
  if (d2 > 1.0) discard;
  float a = exp(-d2 * 4.5);
  gl_FragColor = vec4(vColor * a * uBrightness, 1.0);
  ${OUT}
}
`;

export const DUST_FRAGMENT = /* glsl */ `
uniform float uOpacity;
varying vec3 vColor;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d2 = dot(c, c) * 4.0;
  if (d2 > 1.0) discard;
  float a = exp(-d2 * 3.0) * uOpacity;
  gl_FragColor = vec4(vColor, a);
  ${OUT}
}
`;

/** Asteroid / Kuiper belt particles orbiting with Kepler's third law. */
export const BELT_VERTEX = /* glsl */ `
attribute float aSize;
attribute vec3 aColor;
attribute vec3 aOrbit; // x: display radius, y: initial angle, z: period (days)
attribute float aHeight;
uniform float uDays;
uniform float uScale;
varying vec3 vColor;
void main(){
  float ang = aOrbit.y + 6.2831853 * uDays / aOrbit.z;
  vec3 pos = vec3(cos(ang) * aOrbit.x, aHeight, -sin(ang) * aOrbit.x);
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  float s = aSize * uScale / max(-mv.z, 0.001);
  gl_PointSize = clamp(s, 1.0, 6.0);
  vColor = aColor * clamp(s, 0.15, 1.0);
}
`;

/** Galaxy disk: smooth unresolved starlight with spiral modulation. */
export const DISK_FRAGMENT = /* glsl */ `
uniform float uArms;
uniform float uTanPitch;
uniform float uPhase;
uniform float uR0;
uniform vec4 uWeights;
uniform vec3 uInner;
uniform vec3 uOuter;
uniform float uIntensity;
uniform float uSeed;
uniform float uArmWidth;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 q = (vUv - 0.5) * 2.0 * 1.2;   // units of galaxy radius
  float r = length(q);
  if (r > 1.2) discard;
  float th = r > 1e-5 ? atan(-q.y, q.x) : 0.0;   // atan(0, 0) is NaN on some GPUs
  float armI = 0.0;
  for (int k = 0; k < 4; k++){
    if (float(k) >= uArms) break;
    float ta = uPhase + float(k) * 6.2831853 / uArms + log(max(r, uR0) / uR0) / uTanPitch;
    float d = mod(th - ta + 3.14159265, 6.2831853) - 3.14159265;
    float w = uArmWidth * (0.6 + 0.9 * r);
    armI = max(armI, exp(-d * d / (w * w)) * uWeights[k]);
  }
  armI *= smoothstep(uR0 * 0.6, uR0 * 1.3, r);
  float n = fbm3(vec3(q * 7.0, uSeed)) * 0.5 + 0.5;
  float disk = exp(-r / 0.3);
  float core = exp(-r * r / 0.01);
  vec3 col = mix(uOuter, uInner, exp(-r / 0.22)) * disk * (0.25 + armI * 1.1) * (0.55 + 0.7 * n);
  col += uInner * core * 1.4;
  col *= smoothstep(1.15, 0.8, r) * uIntensity;
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}
`;

/** Equirectangular bake of the Milky Way band as seen from inside the disk. */
export const SKY_BAKE_FRAGMENT = /* glsl */ `
uniform vec3 uGalN;
uniform vec3 uGalC;
varying vec2 vUv;
${NOISE}
void main(){
  float phi = vUv.x * 6.2831853;
  float theta = (1.0 - vUv.y) * 3.14159265;
  vec3 dir = vec3(-cos(phi) * sin(theta), cos(theta), sin(phi) * sin(theta));
  float b = dot(dir, uGalN);
  float toC = acos(clamp(dot(dir, uGalC), -1.0, 1.0));
  float band = exp(-b * b * 26.0);
  float bulge = exp(-toC * toC * 1.1) * exp(-b * b * 9.0);
  float n = fbm(dir * 3.2) * 0.5 + 0.5;
  float n2 = fbm(dir * 9.0 + 3.0) * 0.5 + 0.5;
  float clumps = pow(clamp(fbm(dir * 18.0 + 9.0) * 0.5 + 0.5, 0.0, 1.0), 3.0);
  float rift = smoothstep(0.42, 0.72, fbm(dir * 5.5 + 7.0) * 0.5 + 0.5) * exp(-b * b * 320.0);
  float glow = band * (0.35 + 0.65 * n) * (0.55 + 0.45 * n2) * (0.55 + bulge * 1.8);
  glow += band * clumps * 0.5;
  glow *= 1.0 - rift * 0.85;
  vec3 col = mix(vec3(0.5, 0.58, 0.85), vec3(1.0, 0.8, 0.56), clamp(bulge * 1.5, 0.0, 1.0)) * glow;
  col += vec3(0.85, 0.28, 0.4) * pow(clamp(n2, 0.0, 1.0), 7.0) * band * 0.6;
  col += vec3(0.04, 0.05, 0.09) * exp(-b * b * 3.0) * 0.4;
  gl_FragColor = vec4(col, 1.0);
}
`;

export const CMB_FRAGMENT = /* glsl */ `
uniform float uIntensity;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vPosW;
${NOISE}
vec3 planck(float t){
  vec3 c0 = vec3(0.0, 0.03, 0.35);
  vec3 c1 = vec3(0.05, 0.42, 1.0);
  vec3 c2 = vec3(0.95, 0.93, 0.85);
  vec3 c3 = vec3(1.0, 0.55, 0.12);
  vec3 c4 = vec3(0.65, 0.04, 0.02);
  if (t < 0.25) return mix(c0, c1, t / 0.25);
  if (t < 0.5) return mix(c1, c2, (t - 0.25) / 0.25);
  if (t < 0.75) return mix(c2, c3, (t - 0.5) / 0.25);
  return mix(c3, c4, (t - 0.75) / 0.25);
}
void main(){
  vec3 p = normalize(vObj);
  float n = fbm(p * 5.0) * 0.55 + fbm(p * 16.0 + 4.0) * 0.3 + snoise(p * 48.0) * 0.12;
  float t = clamp(0.5 + n * 0.85, 0.0, 1.0);
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vPosW);
  float fres = pow(clamp(1.0 - abs(dot(N, V)), 0.0, 1.0), 3.0);
  vec3 col = planck(t) * (0.006 + 0.6 * fres) * uIntensity;
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}
`;
