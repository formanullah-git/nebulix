import { Color, ShaderMaterial, Vector4 } from "three";
import type { Surface } from "@/data/planets";
import { SUN_WORLD } from "@/lib/solarFrame";
import { solidTexture } from "@/lib/planetMaps";
import { BUMP, CRATERS, NOISE } from "./noise";

const vertex = /* glsl */ `
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vPosW;
varying vec2 vUv;
void main(){
  vUv = uv;
  vObj = normalize(position);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPosW = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const fragment = /* glsl */ `
uniform vec3 uSunPos;
uniform float uTime;
uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3; uniform vec3 uC4;
uniform float uSeed;
uniform float uCraters; uniform float uMaria; uniform float uPolar;
uniform float uBands; uniform float uTurb;
uniform vec4 uSpot; uniform vec3 uSpotColor;
uniform vec3 uAtmo; uniform float uAtmoAmt;
uniform float uBump;
#ifdef LUNAR_ECLIPSE
uniform vec3 uSunDirW;     // unit vector Earth→Sun
uniform vec3 uMoonKm;      // real Moon centre relative to Earth, km
uniform vec3 uMoonCenter;  // display centre of the Moon
uniform float uKmPerUnit;
#endif
#ifdef SURF_MAP
uniform sampler2D uMap;
#endif
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vPosW;
varying vec2 vUv;
${NOISE}
${BUMP}
${CRATERS}

void main(){
  vec3 p = normalize(vObj);
  vec3 N0 = normalize(vNormalW);
  vec3 N = N0;
  vec3 L = normalize(uSunPos - vPosW);
  vec3 V = normalize(cameraPosition - vPosW);
  vec3 albedo = vec3(0.5);
  vec3 emissive = vec3(0.0);
  float specMask = 0.0;
  vec3 sp = p + vec3(uSeed * 1.37, uSeed * 0.71, uSeed * 2.13);

#if defined(SURF_MAP)
  // Real global map (equirectangular).
  albedo = texture2D(uMap, vUv).rgb;
  #ifdef MAP_BUMP
  {
    // Brightness as a stand-in for relief: craters and canyons catch the light.
    // Neighbouring texels are sampled per pixel (not differenced per 2×2 block),
    // which keeps the shading smooth instead of blocky.
    const vec3 LUM = vec3(0.3, 0.59, 0.11);
    float hC = dot(albedo, LUM);
    float hX = dot(texture2D(uMap, vUv + dFdx(vUv)).rgb, LUM);
    float hY = dot(texture2D(uMap, vUv + dFdy(vUv)).rgb, LUM);
    vec3 dpx = dFdx(vPosW);
    vec3 dpy = dFdy(vPosW);
    vec3 r1 = cross(dpy, N0);
    vec3 r2 = cross(N0, dpx);
    float det = dot(dpx, r1);
    vec3 grad = sign(det) * ((hX - hC) * r1 + (hY - hC) * r2) * uBump * 0.9;
    N = normalize(abs(det) * N0 - grad);
  }
  #endif

#elif defined(SURF_ROCKY)
  float n = fbm(sp * 2.2);
  float n2 = fbm(sp * 7.0 + 3.1);
  float cr = craters(sp * 4.0) * uCraters + craters(sp * 11.0 + 1.7) * uCraters * 0.5;
  float height = n * 0.35 + n2 * 0.15 + cr;
  albedo = mix(uC1, uC2, smoothstep(-0.45, 0.55, n + n2 * 0.4));
  float maria = smoothstep(0.02, 0.32, fbm3(sp * 1.3 + 11.0)) * uMaria;
  albedo = mix(albedo, uC3, maria);
  albedo *= 0.85 + 0.3 * clamp(cr, -0.5, 0.5);
  if (uPolar > 0.0) {
    float cap = smoothstep(uPolar, uPolar + 0.04, abs(p.y) + n2 * 0.06);
    albedo = mix(albedo, vec3(0.92, 0.93, 0.96), cap);
  }
  N = bumpNormal(vPosW, N0, height, uBump);

#elif defined(SURF_EARTH)
  float c = fbm(sp * 1.7) + 0.35 * fbm3(sp * 4.5 + 2.0);
  float land = smoothstep(0.075, 0.105, c);
  float lat = abs(p.y);
  float n3 = fbm3(sp * 9.0 + 5.0);
  vec3 deep = vec3(0.004, 0.022, 0.085);
  vec3 shallow = vec3(0.02, 0.13, 0.26);
  vec3 ocean = mix(deep, shallow, smoothstep(-0.2, 0.09, c));
  float arid = smoothstep(0.45, 0.85, 1.0 - abs(lat - 0.3) * 3.4 + n3 * 0.7);
  vec3 forest = vec3(0.05, 0.12, 0.035);
  vec3 grass = vec3(0.17, 0.22, 0.08);
  vec3 desert = vec3(0.56, 0.42, 0.24);
  vec3 tundra = vec3(0.32, 0.31, 0.27);
  vec3 landCol = mix(forest, grass, smoothstep(-0.2, 0.4, n3));
  landCol = mix(landCol, desert, arid);
  landCol = mix(landCol, tundra, smoothstep(0.58, 0.72, lat));
  float mountains = smoothstep(0.32, 0.55, c);
  landCol = mix(landCol, vec3(0.36, 0.33, 0.3), mountains * 0.55);
  float ice = smoothstep(0.82, 0.87, lat + n3 * 0.08);
  albedo = mix(ocean, landCol, land);
  albedo = mix(albedo, vec3(0.9, 0.93, 0.97), ice);
  float height = land * (c * 0.6 + n3 * 0.25);

  vec3 cq = sp * 2.3 + vec3(uTime * 0.004, 0.0, uTime * 0.002);
  vec3 cw = vec3(fbm3(cq), fbm3(cq + 4.3), fbm3(cq + 8.7));
  float cl = fbm(cq * 1.25 + cw * 1.3);
  float clouds = smoothstep(0.0, 0.42, cl) * 0.95;
  // Cloud-free subtropical belts, cloudier mid-latitudes.
  clouds *= 0.55 + 0.45 * smoothstep(0.12, 0.45, abs(lat - 0.25) + 0.15);

  N = bumpNormal(vPosW, N0, height * (1.0 - clouds), uBump);
  specMask = (1.0 - land) * (1.0 - clouds) * (1.0 - ice);

  float cityNoise = snoise(sp * 70.0) * 0.5 + 0.5;
  float cityRegions = smoothstep(0.05, 0.35, fbm3(sp * 5.0 + 20.0));
  float cities = land * (1.0 - ice) * (1.0 - arid * 0.8) * smoothstep(0.7, 0.95, cityNoise) * cityRegions;
  float night = 1.0 - smoothstep(-0.2, 0.04, dot(N0, L));
  emissive = vec3(1.0, 0.6, 0.26) * cities * night * (1.0 - clouds * 0.85) * 1.6;
  albedo = mix(albedo, vec3(0.96), clouds);

#elif defined(SURF_CLOUDY)
  vec3 q = sp * 1.5;
  vec3 w = vec3(fbm3(q + vec3(0.0, uTime * 0.01, 0.0)), fbm3(q + vec3(5.2, 1.3, 2.8)), fbm3(q + vec3(9.1, 4.7, 1.2)));
  float v = fbm(vec3(q.x, q.y * 2.6, q.z) + w * uTurb);
  albedo = mix(uC1, uC2, smoothstep(-0.5, 0.5, v));
  albedo = mix(albedo, uC3, smoothstep(0.2, 0.7, v) * 0.6);

#elif defined(SURF_GAS)
  float lat = p.y;
  float w = fbm(vec3(p.x * 1.5, p.y * 7.0, p.z * 1.5) + sp + vec3(uTime * 0.004, 0.0, 0.0));
  float w2 = snoise(vec3(p.x * 5.0, p.y * 38.0, p.z * 5.0) + sp);
  float b = lat * uBands + w * uTurb + w2 * 0.05 * (0.4 + uTurb);
  // Irregular band widths: phase-modulated sines.
  float bands = 0.5 + 0.5 * sin(b * 3.14159 + 0.9 * sin(b * 1.7 + 1.3));
  float fine = 0.5 + 0.5 * sin(b * 9.7 + 1.7 + 2.0 * w);
  float edge = 1.0 - abs(bands * 2.0 - 1.0);
  float eddies = fbm3(vec3(p.x * 6.0, p.y * 20.0, p.z * 6.0) + sp * 2.0 + vec3(uTime * 0.006, 0.0, 0.0));
  bands = clamp(bands + eddies * edge * uTurb * 0.9, 0.0, 1.0);
  albedo = mix(uC1, uC2, smoothstep(0.15, 0.85, bands));
  albedo = mix(albedo, uC3, smoothstep(0.55, 1.0, fine) * 0.35);
  albedo = mix(albedo, uC4, smoothstep(0.72, 0.98, abs(lat)) * 0.7);
  if (uSpot.z > 0.0) {
    vec3 sd = vec3(cos(uSpot.x) * cos(uSpot.y), sin(uSpot.x), cos(uSpot.x) * sin(uSpot.y));
    vec3 east = normalize(vec3(-sin(uSpot.y), 0.0, cos(uSpot.y)));
    vec3 north = normalize(cross(sd, east));
    vec3 dp = p - sd;
    float x = dot(dp, east) / (uSpot.z * 1.7);
    float y = dot(dp, north) / uSpot.z;
    float r = length(vec2(x, y));
    float tw = (1.0 - clamp(r, 0.0, 1.0)) * 3.5 - uTime * 0.05;
    vec2 rot = vec2(cos(tw) * x - sin(tw) * y, sin(tw) * x + cos(tw) * y);
    float sw = snoise(vec3(rot * 4.0, uSeed));
    float mask = smoothstep(1.0, 0.6, r) * step(0.0, dot(p, sd));
    albedo = mix(albedo, uSpotColor * (0.85 + 0.35 * sw), mask * uSpot.w);
    albedo = mix(albedo, uC2 * 1.05, smoothstep(1.25, 1.05, r) * smoothstep(0.85, 1.05, r) * 0.45 * uSpot.w * step(0.0, dot(p, sd)));
  }
#endif

  float ndl = dot(N, L);
  float diff = clamp((ndl + 0.03) / 1.03, 0.0, 1.0);
  // Self-shadowing: bumps can't light the night side.
  diff *= smoothstep(-0.12, 0.08, dot(N0, L));
  vec3 col = albedo * diff * 1.25 + albedo * 0.006;
#ifdef LUNAR_ECLIPSE
  {
    // Earth's real shadow cone at the Moon's real distance.
    vec3 real = uMoonKm + (vPosW - uMoonCenter) * uKmPerUnit;
    vec3 a = -uSunDirW;
    float along = dot(real, a);
    if (along > 0.0) {
      float perp = length(real - a * along);
      float umbra = 6498.4 - along * 0.00461;
      float pen = 6498.4 + along * 0.004695;
      float inPen = 1.0 - smoothstep(umbra, pen, perp);
      float inUmbra = 1.0 - smoothstep(umbra * 0.97, umbra * 1.03, perp);
      vec3 lit = col * (1.0 - inPen * 0.55);
      // Sunlight refracted through Earth's atmosphere turns the umbra copper-red.
      vec3 blood = albedo * vec3(0.55, 0.14, 0.05) * 0.35 * smoothstep(-0.2, 0.4, dot(N0, L) + 0.6);
      col = mix(lit, blood, inUmbra);
    }
  }
#endif
  vec3 H = normalize(L + V);
  col += specMask * pow(max(dot(N, H), 0.0), 110.0) * vec3(1.0, 0.9, 0.75) * 0.8 * smoothstep(0.0, 0.1, ndl);
  col += emissive;

  float fres = pow(clamp(1.0 - dot(N0, V), 0.0, 1.0), 2.6);
  float atmoLit = smoothstep(-0.3, 0.45, dot(N0, L));
  col += uAtmo * fres * atmoLit * uAtmoAmt;
  // Scattering tints the terminator.
  col += uAtmo * uAtmoAmt * 0.12 * smoothstep(-0.1, 0.0, dot(N0, L)) * smoothstep(0.25, 0.0, dot(N0, L));

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const lin = (hex: string) => new Color(hex);

export function createPlanetMaterial(
  surface: Surface,
  radius: number,
  atmosphere?: { color: string; strength: number },
  extra?: {
    defines?: Record<string, string>;
    uniforms?: Record<string, { value: unknown }>;
    /** Use a real map (set `uniforms.uMap.value` once it has loaded). */
    map?: { bump: boolean; placeholder: string };
  },
) {
  const defines: Record<string, string> = {};
  const u = {
    // Shared, live Sun position (see lib/solarFrame); callers may override.
    uSunPos: { value: SUN_WORLD },
    uTime: { value: 0 },
    uC1: { value: new Color("#888") },
    uC2: { value: new Color("#aaa") },
    uC3: { value: new Color("#555") },
    uC4: { value: new Color("#777") },
    uSeed: { value: 0 },
    uCraters: { value: 0 },
    uMaria: { value: 0 },
    uPolar: { value: 0 },
    uBands: { value: 6 },
    uTurb: { value: 0.3 },
    uSpot: { value: new Vector4(0, 0, 0, 0) },
    uSpotColor: { value: new Color("#c2552e") },
    uAtmo: { value: new Color(atmosphere?.color ?? "#000000") },
    uAtmoAmt: { value: atmosphere?.strength ?? 0 },
    uBump: { value: radius * 0.014 },
  };
  u.uSeed.value = surface.seed * 0.137;

  switch (surface.type) {
    case "rocky":
      defines.SURF_ROCKY = "";
      u.uC1.value = lin(surface.colors[0]);
      u.uC2.value = lin(surface.colors[1]);
      u.uC3.value = lin(surface.colors[2]);
      u.uCraters.value = surface.craters;
      u.uMaria.value = surface.maria ?? 0;
      u.uPolar.value = surface.polar ?? 0;
      break;
    case "earth":
      defines.SURF_EARTH = "";
      u.uBump.value = radius * 0.01;
      break;
    case "cloudy":
      defines.SURF_CLOUDY = "";
      u.uC1.value = lin(surface.colors[0]);
      u.uC2.value = lin(surface.colors[1]);
      u.uC3.value = lin(surface.colors[2]);
      u.uTurb.value = surface.swirl;
      break;
    case "gas":
      defines.SURF_GAS = "";
      surface.colors.forEach((c, i) => (u[`uC${i + 1}` as "uC1"].value = lin(c)));
      u.uBands.value = surface.bands;
      u.uTurb.value = surface.turbulence;
      if (surface.spot) {
        u.uSpot.value.set(surface.spot.lat, surface.spot.lon, surface.spot.size, surface.spot.strength);
        u.uSpotColor.value = lin(surface.spot.color);
      }
      break;
  }

  const mapUniforms: Record<string, { value: unknown }> = {};
  if (extra?.map) {
    defines.SURF_MAP = "";
    if (extra.map.bump) defines.MAP_BUMP = "";
    mapUniforms.uMap = { value: solidTexture(extra.map.placeholder) };
  }

  return new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: { ...u, ...mapUniforms, ...extra?.uniforms },
    defines: { ...defines, ...extra?.defines },
  });
}
