import { fx } from "@/store/settings";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderTarget,
  type Group,
} from "three";
import { gaussian, mulberry32, randomDirection } from "@/lib/rng";
import { QUALITY } from "@/lib/quality";
import { RealStars } from "./RealStars";
import { cameraAnchors } from "@/lib/cameraAnchor";
import { SKY_BAKE_FRAGMENT, STARFIELD_FRAGMENT, STARFIELD_VERTEX, UV_VERTEX } from "./shaders/effects";

type Variant = "milky" | "deep" | "void";

interface SkyProps {
  variant: Variant;
  galNorth?: Vector3;
  galCenter?: Vector3;
  bandIntensity?: number;
  /** Euler rotation from J2000 equatorial to this scene's frame (real stars). */
  starFrame?: [number, number, number];
}

/** Obliquity of the ecliptic: rotates equatorial → ecliptic world axes. */
export const EQUATORIAL_TO_ECLIPTIC: [number, number, number] = [(-23.4393 * Math.PI) / 180, 0, 0];

const SKY_RADIUS = 4000;

const STAR_CLASSES = [
  { color: "#9bb0ff", w: 0.04 },
  { color: "#aabfff", w: 0.07 },
  { color: "#cad8ff", w: 0.12 },
  { color: "#f6f4ff", w: 0.17 },
  { color: "#fff1dc", w: 0.22 },
  { color: "#ffd2a1", w: 0.22 },
  { color: "#ffb56b", w: 0.16 },
];

function buildStars(count: number, seed: number, galN: Vector3 | null, deep: boolean) {
  const rand = mulberry32(seed);
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);
  const c = new Color();
  const v = new Vector3();
  const palette = STAR_CLASSES.map((s) => ({ c: new Color(s.color), w: s.w }));
  const galaxyTints = [new Color("#ffd8b0"), new Color("#c9d6ff"), new Color("#ffc7d9")];

  for (let i = 0; i < count; i++) {
    const [x, y, z] = randomDirection(rand);
    v.set(x, y, z);
    // Concentrate ~45% of stars toward the galactic plane.
    if (galN && rand() < 0.45) {
      const off = v.dot(galN);
      v.addScaledVector(galN, -off + gaussian(rand) * 0.12).normalize();
    }
    v.multiplyScalar(SKY_RADIUS * 0.95);
    pos.set([v.x, v.y, v.z], i * 3);

    if (deep && rand() < 0.35) {
      // Distant galaxies: faint, slightly larger smudges.
      c.copy(galaxyTints[Math.floor(rand() * galaxyTints.length)]);
      const b = 0.18 + rand() * 0.25;
      col.set([c.r * b, c.g * b, c.b * b], i * 3);
      size[i] = 2.2 + rand() * 2.2;
    } else {
      let r = rand();
      let pick = palette[0];
      for (const p of palette) {
        r -= p.w;
        if (r <= 0) {
          pick = p;
          break;
        }
      }
      c.copy(pick.c);
      const mag = Math.pow(rand(), 7);
      const b = 0.35 + mag * 3.2;
      col.set([c.r * b, c.g * b, c.b * b], i * 3);
      size[i] = 1.3 + mag * 4.5 + rand() * 0.6;
    }
    phase[i] = rand();
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("aColor", new BufferAttribute(col, 3));
  g.setAttribute("aSize", new BufferAttribute(size, 1));
  g.setAttribute("aPhase", new BufferAttribute(phase, 1));
  return g;
}

/** Renders the Milky Way band once into an equirectangular texture. */
export function useBakedBand(galN: Vector3 | undefined, galC: Vector3 | undefined) {
  const gl = useThree((s) => s.gl);
  const [rt, setRt] = useState<WebGLRenderTarget | null>(null);
  // Created inside the effect so StrictMode's mount/unmount/mount never
  // leaves us holding a disposed render target.
  useEffect(() => {
    if (!galN || !galC) return;
    const w = QUALITY < 1 ? 1024 : 2048;
    const target = new WebGLRenderTarget(w, w / 2, {
      type: HalfFloatType,
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
      magFilter: LinearFilter,
    });
    const scene = new Scene();
    const cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const mat = new ShaderMaterial({
      vertexShader: UV_VERTEX.replace(
        "gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
        "gl_Position = vec4(position.xy, 0.0, 1.0);",
      ),
      fragmentShader: SKY_BAKE_FRAGMENT,
      uniforms: { uGalN: { value: galN.clone().normalize() }, uGalC: { value: galC.clone().normalize() } },
    });
    const quad = new Mesh(new PlaneGeometry(2, 2), mat);
    scene.add(quad);
    const prev = gl.getRenderTarget();
    gl.setRenderTarget(target);
    gl.render(scene, cam);
    gl.setRenderTarget(prev);
    quad.geometry.dispose();
    mat.dispose();
    setRt(target);
    return () => {
      setRt(null);
      target.dispose();
    };
  }, [gl, galN, galC]);
  return rt;
}

/** The Milky Way glow on a sphere (for scenes that place the sky themselves). */
export function MilkyBand({ galNorth, galCenter, radius, intensity = 1, opacity }: { galNorth: Vector3; galCenter: Vector3; radius: number; intensity?: number; opacity?: () => number }) {
  const band = useBakedBand(galNorth, galCenter);
  const mat = useMemo(
    () =>
      band
        ? new MeshBasicMaterial({ map: band.texture, side: BackSide, blending: AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, color: new Color().setScalar(0.3 * intensity) })
        : null,
    [band, intensity],
  );
  useFrame(() => {
    if (mat && opacity) mat.color.setScalar(0.3 * intensity * opacity());
  });
  if (!mat) return null;
  return (
    <mesh material={mat} renderOrder={-2} raycast={() => null}>
      <sphereGeometry args={[radius, 64, 32]} />
    </mesh>
  );
}

export function Sky({ variant, galNorth, galCenter, bandIntensity = 1, starFrame }: SkyProps) {
  const group = useRef<Group>(null);
  const gl = useThree((s) => s.gl);
  const band = useBakedBand(variant === "milky" ? galNorth : undefined, galCenter);

  const real = variant === "milky";
  const count = real ? 0 : variant === "deep" ? 5000 : 1800;
  const stars = useMemo(
    () => buildStars(Math.max(1, Math.round(count * (0.6 + 0.4 * QUALITY))), 4242, null, true),
    [count],
  );
  const starMat = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: STARFIELD_VERTEX,
        fragmentShader: STARFIELD_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: 1 },
          uBrightness: { value: variant === "milky" ? 1 : variant === "deep" ? 0.7 : 0.45 },
        },
        blending: AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    [variant],
  );
  const bandMat = useMemo(
    () =>
      band
        ? new MeshBasicMaterial({
            map: band.texture,
            side: BackSide,
            blending: AdditiveBlending,
            depthWrite: false,
            transparent: true,
            toneMapped: false,
            color: new Color().setScalar(0.3 * bandIntensity),
          })
        : null,
    [band, bandIntensity],
  );

  useEffect(() => () => stars.dispose(), [stars]);

  // Centred on the camera; the camera rig moves it once the camera is placed.
  useEffect(() => {
    const g = group.current;
    if (!g) return;
    cameraAnchors.add(g);
    return () => void cameraAnchors.delete(g);
  }, []);

  const baseBrightness = variant === "milky" ? 1 : variant === "deep" ? 0.7 : 0.45;
  useFrame(({ clock }) => {
    starMat.uniforms.uTime.value = clock.elapsedTime;
    starMat.uniforms.uPixelRatio.value = gl.getPixelRatio();
    // User settings: how many stars are drawn and how bright the sky is.
    const n = stars.getAttribute("position").count;
    const draw = Math.max(1, Math.round(n * fx.starDensity));
    if (stars.drawRange.count !== draw) stars.setDrawRange(0, draw);
    starMat.uniforms.uBrightness.value = baseBrightness * fx.background;
    if (bandMat) bandMat.color.setScalar(0.3 * bandIntensity * fx.background);
  });

  return (
    <group ref={group}>
      {bandMat && (
        <mesh material={bandMat} renderOrder={-2} raycast={() => null}>
          <sphereGeometry args={[SKY_RADIUS, 64, 32]} />
        </mesh>
      )}
      {real ? (
        <group rotation={starFrame}>
          <RealStars radius={SKY_RADIUS * 0.95} limit={QUALITY < 1 ? 7 : 8} />
        </group>
      ) : (
        <points geometry={stars} material={starMat} renderOrder={-1} frustumCulled={false} raycast={() => null} />
      )}
    </group>
  );
}
