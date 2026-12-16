import { Color, ShaderMaterial, Texture, Vector3 } from "three";
import { BUMP, NOISE } from "./noise";
import { SUN_WORLD } from "@/lib/solarFrame";

/** Shared cloud field: identical in the cloud shell and in the surface (for shadows). */
const CLOUDS = /* glsl */ `
float earthClouds(vec3 p, float t){
  vec3 cq = p * 2.3 + vec3(t * 0.004, 0.0, t * 0.002);
  vec3 cw = vec3(fbm3(cq), fbm3(cq + 4.3), fbm3(cq + 8.7));
  float cl = fbm(cq * 1.25 + cw * 1.3);
  float lat = abs(p.y);
  float c = smoothstep(0.05, 0.55, cl);
  // Fine wisps break up the edges so the deck reads as cloud, not blotches.
  c *= 0.55 + 0.45 * (fbm3(p * 14.0 + cw * 2.0) * 0.5 + 0.5);
  c *= 0.6 + 0.4 * smoothstep(0.12, 0.45, abs(lat - 0.25) + 0.15);
  return c * 0.8;
}
`;

const VERTEX = /* glsl */ `
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vPosW;
varying vec2 vUv;
void main(){
  vObj = normalize(position);
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPosW = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

/** Real-scale shadow of a sphere (radius rOcc km, centre occ) cast by the Sun. */
const ECLIPSE = /* glsl */ `
uniform vec3 uSunDirW;      // unit vector Earth→Sun (world)
uniform vec3 uMoonKm;       // Moon centre relative to Earth centre, km (world axes)
uniform vec3 uEarthCenter;  // display centre of Earth
uniform float uKmPerUnit;   // km per display unit on Earth's surface
float moonShadow(vec3 posW){
  vec3 q = (posW - uEarthCenter) * uKmPerUnit - uMoonKm;  // point relative to Moon, km
  vec3 a = -uSunDirW;                                      // shadow axis
  float along = dot(q, a);
  if (along <= 0.0) return 1.0;
  float perp = length(q - a * along);
  float umbra = 1737.4 - along * 0.004641;
  float pen = 1737.4 + along * 0.004664;
  if (perp > pen) return 1.0;
  // Fraction of the Sun still visible grows roughly linearly across the penumbra.
  float k = clamp((perp - max(umbra, 0.0)) / max(pen - max(umbra, 0.0), 1.0), 0.0, 1.0);
  float inUmbra = umbra > 0.0 ? 1.0 - smoothstep(umbra * 0.9, umbra * 1.1, perp) : 0.0;
  return mix(mix(0.12, 1.0, smoothstep(0.0, 1.0, k)), 0.02, inUmbra);
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 uSunPos;
uniform vec3 uSunObj;   // sun direction in Earth's object space (for cloud shadows)
uniform float uTime;
uniform float uSeed;
uniform vec3 uAtmo;
uniform float uAtmoAmt;
uniform float uBump;
#ifdef TEXTURED
uniform sampler2D uDayMap;
uniform sampler2D uNightMap;
#endif
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vPosW;
varying vec2 vUv;
${NOISE}
${BUMP}
${CLOUDS}
${ECLIPSE}

void main(){
  vec3 p = normalize(vObj);
  vec3 N0 = normalize(vNormalW);
  vec3 N = N0;
  vec3 L = normalize(uSunPos - vPosW);
  vec3 V = normalize(cameraPosition - vPosW);
  vec3 sp = p + vec3(uSeed * 1.37, uSeed * 0.71, uSeed * 2.13);
  float lat = abs(p.y);
  vec3 albedo;
  float ocean;
  float ice;
  vec3 lights;

#ifdef TEXTURED
  albedo = texture2D(uDayMap, vUv).rgb;
  // Oceans are dark and blue-dominant in the Blue Marble mosaic.
  ocean = smoothstep(0.015, 0.05, albedo.b - max(albedo.r, albedo.g) * 0.85) * (1.0 - smoothstep(0.12, 0.25, albedo.r));
  ice = smoothstep(0.55, 0.75, min(albedo.r, min(albedo.g, albedo.b)));
  vec3 nightTex = texture2D(uNightMap, vUv).rgb;
  lights = pow(nightTex, vec3(1.6)) * vec3(1.0, 0.78, 0.5) * 2.4;
  float height = (1.0 - ocean) * dot(albedo, vec3(0.3, 0.4, 0.3));
  N = bumpNormal(vPosW, N0, height, uBump * 0.6);
#else
  float c = fbm(sp * 1.7) + 0.35 * fbm3(sp * 4.5 + 2.0);
  float land = smoothstep(0.075, 0.105, c);
  float n3 = fbm3(sp * 9.0 + 5.0);
  vec3 deep = vec3(0.004, 0.022, 0.085);
  vec3 shallow = vec3(0.02, 0.13, 0.26);
  vec3 sea = mix(deep, shallow, smoothstep(-0.2, 0.09, c));
  float arid = smoothstep(0.45, 0.85, 1.0 - abs(lat - 0.3) * 3.4 + n3 * 0.7);
  vec3 landCol = mix(vec3(0.05, 0.12, 0.035), vec3(0.17, 0.22, 0.08), smoothstep(-0.2, 0.4, n3));
  landCol = mix(landCol, vec3(0.56, 0.42, 0.24), arid);
  landCol = mix(landCol, vec3(0.32, 0.31, 0.27), smoothstep(0.58, 0.72, lat));
  landCol = mix(landCol, vec3(0.36, 0.33, 0.3), smoothstep(0.32, 0.55, c) * 0.55);
  ice = smoothstep(0.82, 0.87, lat + n3 * 0.08);
  albedo = mix(sea, landCol, land);
  albedo = mix(albedo, vec3(0.9, 0.93, 0.97), ice);
  ocean = 1.0 - land;
  float cityNoise = snoise(sp * 70.0) * 0.5 + 0.5;
  float cities = land * (1.0 - ice) * (1.0 - arid * 0.8) * smoothstep(0.7, 0.95, cityNoise) * smoothstep(0.05, 0.35, fbm3(sp * 5.0 + 20.0));
  lights = vec3(1.0, 0.6, 0.26) * cities * 1.6;
  N = bumpNormal(vPosW, N0, land * (c * 0.6 + n3 * 0.25), uBump);
#endif

  // Shadows of the cloud layer above, offset toward the Sun.
  float cloudShadow = earthClouds(normalize(p + normalize(uSunObj) * 0.02) + (sp - p), uTime);
  float eclipse = moonShadow(vPosW);

  float ndl = dot(N, L);
  float diff = clamp((ndl + 0.03) / 1.03, 0.0, 1.0) * smoothstep(-0.12, 0.08, dot(N0, L));
  diff *= (1.0 - cloudShadow * 0.5) * eclipse;
  vec3 col = albedo * diff * 1.25 + albedo * 0.006;
  vec3 H = normalize(L + V);
  float spec = ocean * (1.0 - ice) * (1.0 - cloudShadow * 0.7);
  col += spec * pow(max(dot(N, H), 0.0), 110.0) * vec3(1.0, 0.9, 0.75) * 0.8 * smoothstep(0.0, 0.1, ndl) * eclipse;
  float night = 1.0 - smoothstep(-0.2, 0.04, dot(N0, L) * eclipse);
  col += lights * night;
  float fres = pow(clamp(1.0 - dot(N0, V), 0.0, 1.0), 2.6);
  float atmoLit = smoothstep(-0.3, 0.45, dot(N0, L));
  col += uAtmo * fres * atmoLit * uAtmoAmt * eclipse;
  col += uAtmo * uAtmoAmt * 0.12 * smoothstep(-0.1, 0.0, dot(N0, L)) * smoothstep(0.25, 0.0, dot(N0, L));

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const CLOUD_FRAGMENT = /* glsl */ `
uniform vec3 uSunPos;
uniform float uTime;
uniform float uSeed;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vPosW;
varying vec2 vUv;
${NOISE}
${CLOUDS}
${ECLIPSE}
void main(){
  vec3 p = normalize(vObj);
  vec3 sp = p + vec3(uSeed * 1.37, uSeed * 0.71, uSeed * 2.13);
  float c = earthClouds(sp, uTime) * 0.95;
  vec3 N = normalize(vNormalW);
  vec3 L = normalize(uSunPos - vPosW);
  float lit = clamp((dot(N, L) + 0.08) / 1.08, 0.0, 1.0) * moonShadow(vPosW);
  vec3 col = vec3(0.97) * lit * 1.2;
  // Sunset tint along the terminator.
  col *= mix(vec3(1.0, 0.62, 0.42), vec3(1.0), smoothstep(0.0, 0.25, dot(N, L)));
  gl_FragColor = vec4(col * c, c);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export interface EarthUniforms {
  uSunDirW: { value: Vector3 };
  uMoonKm: { value: Vector3 };
  uEarthCenter: { value: Vector3 };
  uKmPerUnit: { value: number };
}

export function createEclipseUniforms(): EarthUniforms {
  return {
    uSunDirW: { value: new Vector3(1, 0, 0) },
    uMoonKm: { value: new Vector3(0, 1e9, 0) },
    uEarthCenter: { value: new Vector3() },
    uKmPerUnit: { value: 1 },
  };
}

export function createEarthMaterial(radius: number, maps: { day: Texture; night: Texture } | null, eclipse: EarthUniforms) {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    defines: maps ? { TEXTURED: "" } : {},
    uniforms: {
      uSunPos: { value: SUN_WORLD },
      uSunObj: { value: new Vector3(1, 0, 0) },
      uTime: { value: 0 },
      uSeed: { value: 7 * 0.137 },
      uAtmo: { value: new Color("#5fa4ff") },
      uAtmoAmt: { value: 1.25 },
      uBump: { value: radius * 0.01 },
      uDayMap: { value: maps?.day ?? null },
      uNightMap: { value: maps?.night ?? null },
      ...eclipse,
    },
  });
}

export function createCloudMaterial(eclipse: EarthUniforms) {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: CLOUD_FRAGMENT,
    uniforms: {
      uSunPos: { value: SUN_WORLD },
      uTime: { value: 0 },
      uSeed: { value: 7 * 0.137 },
      ...eclipse,
    },
    transparent: true,
    depthWrite: false,
  });
}
