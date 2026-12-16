import { fx } from "@/store/settings";
import { useMemo } from "react";
import { Billboard } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, Color, ShaderMaterial } from "three";
import { NEBULA_FRAGMENT, UV_VERTEX } from "./shaders/effects";

interface Props {
  color: string;
  color2?: string;
  size: number;
  seed?: number;
  intensity?: number;
  position?: [number, number, number];
}

export function Nebula({ color, color2 = "#3b4cff", size, seed = 1, intensity = 1, position }: Props) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: UV_VERTEX,
        fragmentShader: NEBULA_FRAGMENT,
        uniforms: {
          uColor: { value: new Color(color) },
          uColor2: { value: new Color(color2) },
          uIntensity: { value: intensity },
          uSeed: { value: seed },
          uTime: { value: 0 },
        },
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    [color, color2, intensity, seed],
  );
  useFrame((s) => {
    material.uniforms.uTime.value = s.clock.elapsedTime;
    material.uniforms.uIntensity.value = intensity * fx.nebula;
  });
  return (
    <Billboard position={position}>
      <mesh material={material} raycast={() => null} renderOrder={4}>
        <planeGeometry args={[size, size]} />
      </mesh>
    </Billboard>
  );
}
