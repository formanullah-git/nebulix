import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, PerspectiveCamera, ShaderMaterial } from "three";
import { J2000, compressAU } from "@/lib/astro";
import { clock } from "@/lib/clock";
import { gaussian, mulberry32 } from "@/lib/rng";
import { BELT_VERTEX, POINTS_FRAGMENT } from "../shaders/effects";

interface Props {
  innerAU: number;
  outerAU: number;
  count: number;
  color: string;
  thickness: number;
  seed: number;
  brightness?: number;
}

export function Belt({ innerAU, outerAU, count, color, thickness, seed, brightness = 1 }: Props) {
  const gl = useThree((s) => s.gl);
  const geometry = useMemo(() => {
    const rand = mulberry32(seed);
    const orbit = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const height = new Float32Array(count);
    const base = new Color(color);
    for (let i = 0; i < count; i++) {
      const au = innerAU + (outerAU - innerAU) * Math.pow(rand(), 0.8);
      orbit.set([compressAU(au + gaussian(rand) * 0.05), rand() * Math.PI * 2, 365.25 * Math.pow(au, 1.5)], i * 3);
      const b = 0.35 + rand() * 0.6;
      col.set([base.r * b, base.g * b, base.b * b], i * 3);
      size[i] = 0.05 + rand() * 0.09;
      height[i] = gaussian(rand) * thickness;
    }
    const g = new BufferGeometry();
    // Positions are computed in the shader; a dummy attribute keeps three happy.
    g.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("aOrbit", new BufferAttribute(orbit, 3));
    g.setAttribute("aColor", new BufferAttribute(col, 3));
    g.setAttribute("aSize", new BufferAttribute(size, 1));
    g.setAttribute("aHeight", new BufferAttribute(height, 1));
    return g;
  }, [innerAU, outerAU, count, color, thickness, seed]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: BELT_VERTEX,
        fragmentShader: POINTS_FRAGMENT,
        uniforms: { uDays: { value: 0 }, uScale: { value: 500 }, uBrightness: { value: brightness } },
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    [brightness],
  );

  useFrame(({ camera, size }) => {
    material.uniforms.uDays.value = clock.jd - J2000;
    const fov = (camera as PerspectiveCamera).fov;
    material.uniforms.uScale.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan((fov * Math.PI) / 360));
  });

  return <points geometry={geometry} material={material} frustumCulled={false} raycast={() => null} />;
}
