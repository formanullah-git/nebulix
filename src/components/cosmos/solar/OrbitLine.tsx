import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, LineLoop, ShaderMaterial } from "three";
import { meanAnomaly, orbitPath, type OrbitalElements } from "@/lib/astro";
import { clock } from "@/lib/clock";
import { useCosmos } from "@/store/cosmos";
import { ORBIT_FRAGMENT, ORBIT_VERTEX } from "../shaders/effects";

export function OrbitLine({ id, elements, color }: { id: string; elements: OrbitalElements; color: string }) {
  const highlighted = useCosmos((s) => s.selectedId === id);
  const line = useMemo(() => {
    const { positions, phases } = orbitPath(elements, clock.jd, 512);
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(positions, 3));
    g.setAttribute("aPhase", new BufferAttribute(phases, 1));
    const m = new ShaderMaterial({
      vertexShader: ORBIT_VERTEX,
      fragmentShader: ORBIT_FRAGMENT,
      uniforms: {
        uColor: { value: new Color(color) },
        uPhase: { value: 0 },
        uBase: { value: 0.12 },
        uOpacity: { value: 1 },
      },
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    const l = new LineLoop(g, m);
    l.raycast = () => {};
    l.frustumCulled = false;
    return l;
  }, [elements, color]);

  useFrame(() => {
    const m = line.material as ShaderMaterial;
    m.uniforms.uPhase.value = meanAnomaly(elements, clock.jd) / (Math.PI * 2);
    m.uniforms.uBase.value = highlighted ? 0.32 : 0.1;
    m.uniforms.uOpacity.value = highlighted ? 1.4 : 0.8;
  });

  return <primitive object={line} />;
}
