import { useMemo } from "react";
import { Billboard } from "@react-three/drei";
import { AdditiveBlending, Color, ShaderMaterial } from "three";
import { GLOW_FRAGMENT, UV_VERTEX } from "./shaders/effects";

interface GlowProps {
  color: string;
  size: number;
  intensity?: number;
  spikes?: number;
  position?: [number, number, number];
  /** Live intensity uniform (overrides `intensity`), e.g. for distance fades. */
  intensityRef?: { value: number };
}

const noRaycast = () => null;

/** Camera-facing additive glow (stars, galaxy cores, highlights). */
export function Glow({ color, size, intensity = 1, spikes = 0, position, intensityRef }: GlowProps) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: UV_VERTEX,
        fragmentShader: GLOW_FRAGMENT,
        uniforms: {
          uColor: { value: new Color(color) },
          uIntensity: intensityRef ?? { value: intensity },
          uSpikes: { value: spikes },
        },
        blending: AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    [color, intensity, spikes, intensityRef],
  );
  return (
    <Billboard position={position}>
      <mesh material={material} raycast={noRaycast} renderOrder={5}>
        <planeGeometry args={[size, size]} />
      </mesh>
    </Billboard>
  );
}
