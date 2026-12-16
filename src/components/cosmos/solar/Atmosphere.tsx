import { useSettings } from "@/store/settings";
import { useMemo } from "react";
import { AdditiveBlending, BackSide, Color, ShaderMaterial, Vector3 } from "three";
import { ATMOSPHERE_FRAGMENT, SPHERE_VERTEX } from "../shaders/effects";
import { SUN_WORLD } from "@/lib/solarFrame";

interface Props {
  radius: number;
  color: string;
  strength: number;
  thickness: number;
  sunPosition?: Vector3;
}

export function Atmosphere({ radius, color, strength, thickness, sunPosition }: Props) {
  const material = useMemo(() => {
    const outer = thickness;
    // Back-face dot(N,V) at the planet's limb ≈ sqrt(1 − (1/outer)²).
    const edge = Math.sqrt(1 - 1 / (outer * outer));
    return new ShaderMaterial({
      vertexShader: SPHERE_VERTEX,
      fragmentShader: ATMOSPHERE_FRAGMENT,
      uniforms: {
        uColor: { value: new Color(color) },
        uSunPos: { value: sunPosition ?? SUN_WORLD },
        uIntensity: { value: strength * 1.4 },
        uEdge: { value: edge },
      },
      side: BackSide,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
  }, [color, strength, thickness, sunPosition]);

  const on = useSettings((x) => x.atmosphere);
  if (!on) return null;
  return (
    <mesh material={material} raycast={() => null} renderOrder={1}>
      <sphereGeometry args={[radius * thickness, 64, 48]} />
    </mesh>
  );
}
