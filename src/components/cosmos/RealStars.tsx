import { fx } from "@/store/settings";
import { useEffect, useMemo, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, LineBasicMaterial, ShaderMaterial } from "three";
import { equatorial } from "@/lib/coords";
import { bvToColor, loadStarCatalog } from "@/lib/starCatalog";
import { mulberry32 } from "@/lib/rng";
import constellations from "@/data/generated/constellations.json";
import { STARFIELD_FRAGMENT, STARFIELD_VERTEX } from "./shaders/effects";

export function useStarCatalog() {
  const [data, setData] = useState<Float32Array | null>(null);
  useEffect(() => {
    let alive = true;
    loadStarCatalog()
      .then((d) => alive && setData(d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return data;
}

interface Props {
  radius: number;
  /** 0–1 multiplier (e.g. daylight fade). Read every frame. */
  brightness?: () => number;
  /** Faintest magnitude to draw. */
  limit?: number;
  scale?: number;
}

/** The real sky: ~41,000 Hipparcos stars in J2000 equatorial coordinates. */
export function RealStars({ radius, brightness, limit = 8, scale = 1 }: Props) {
  const data = useStarCatalog();
  const gl = useThree((s) => s.gl);

  const geometry = useMemo(() => {
    if (!data) return null;
    const n = data.length / 4;
    const pos: number[] = [];
    const col: number[] = [];
    const size: number[] = [];
    const phase: number[] = [];
    const rand = mulberry32(7);
    const c = new Color();
    // Brightest first, so the star-density setting keeps the brightest stars.
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => data[a * 4 + 2] - data[b * 4 + 2]);
    for (const i of order) {
      const ra = data[i * 4],
        dec = data[i * 4 + 1],
        mag = data[i * 4 + 2],
        bv = data[i * 4 + 3];
      if (mag > limit) continue;
      const v = equatorial(ra, dec, radius);
      pos.push(v.x, v.y, v.z);
      bvToColor(bv, c);
      // Flux ∝ 10^(−0.4·mag), compressed so faint stars still register on screen.
      const b = Math.min(4, 0.08 + 2.6 * Math.pow(10, -0.4 * (mag - 1)));
      col.push(c.r * b, c.g * b, c.b * b);
      size.push(Math.max(1.2, Math.min(9, 1.4 + (6.5 - mag) * 0.85)) * scale);
      phase.push(rand());
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute("aColor", new BufferAttribute(new Float32Array(col), 3));
    g.setAttribute("aSize", new BufferAttribute(new Float32Array(size), 1));
    g.setAttribute("aPhase", new BufferAttribute(new Float32Array(phase), 1));
    return g;
  }, [data, radius, limit, scale]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: STARFIELD_VERTEX,
        fragmentShader: STARFIELD_FRAGMENT,
        uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 }, uBrightness: { value: 1 } },
        blending: AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    [],
  );

  useEffect(() => () => geometry?.dispose(), [geometry]);

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uPixelRatio.value = gl.getPixelRatio();
    material.uniforms.uBrightness.value = (brightness ? brightness() : 1) * fx.background;
    // Star density keeps the brightest stars (the catalogue is ordered brightest first).
    if (geometry) {
      const n = geometry.getAttribute("position").count;
      const draw = Math.max(1, Math.round(n * fx.starDensity));
      if (geometry.drawRange.count !== draw) geometry.setDrawRange(0, draw);
    }
  });

  if (!geometry) return null;
  return <points geometry={geometry} material={material} renderOrder={-1} frustumCulled={false} raycast={() => null} />;
}

export interface ConstellationInfo {
  id: string;
  en: string;
  rank: number;
  at: [number, number];
  lines: [number, number][][];
}
export const CONSTELLATIONS = constellations as unknown as ConstellationInfo[];

/** IAU constellation stick figures. */
export function ConstellationLines({ radius, opacity = 0.35 }: { radius: number; opacity?: number }) {
  const geometry = useMemo(() => {
    const pts: number[] = [];
    for (const c of CONSTELLATIONS)
      for (const line of c.lines)
        for (let i = 0; i < line.length - 1; i++) {
          const a = equatorial(line[i][0], line[i][1], radius);
          const b = equatorial(line[i + 1][0], line[i + 1][1], radius);
          pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
        }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
    return g;
  }, [radius]);
  const material = useMemo(
    () => new LineBasicMaterial({ color: "#7fa2ff", transparent: true, opacity, depthWrite: false, blending: AdditiveBlending }),
    [opacity],
  );
  return <lineSegments geometry={geometry} material={material} raycast={() => null} renderOrder={-1} />;
}
