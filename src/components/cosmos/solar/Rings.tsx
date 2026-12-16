import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, DoubleSide, ShaderMaterial, Vector3, type Mesh } from "three";
import type { RingDef } from "@/data/planets";
import { SUN_WORLD } from "@/lib/solarFrame";
import { loadSaturnRingMap, solidTexture } from "@/lib/planetMaps";
import { RING_FRAGMENT, RING_VERTEX } from "../shaders/effects";

export function Rings({ def, planetRadius }: { def: RingDef; planetRadius: number }) {
  const mesh = useRef<Mesh>(null);
  const inner = def.inner * planetRadius;
  const outer = def.outer * planetRadius;
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: RING_VERTEX,
        fragmentShader: RING_FRAGMENT,
        uniforms: {
          uInner: { value: inner },
          uOuter: { value: outer },
          uC1: { value: new Color(def.colors[0]) },
          uC2: { value: new Color(def.colors[1]) },
          uSunPos: { value: SUN_WORLD },
          uPlanetPos: { value: new Vector3() },
          uPlanetR: { value: planetRadius },
          ...(def.map ? { uRingMap: { value: solidTexture(def.colors[1], 0) } } : {}),
        },
        defines: def.map ? { RING_MAP: "" } : def.style === "saturn" ? { RING_SATURN: "" } : {},
        side: DoubleSide,
        transparent: true,
        depthWrite: false,
      }),
    [def, inner, outer, planetRadius],
  );

  useEffect(() => {
    if (!def.map) return;
    let alive = true;
    loadSaturnRingMap()
      .then((t) => {
        if (alive) material.uniforms.uRingMap.value = t;
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [def.map, material]);

  useFrame(() => {
    mesh.current?.parent?.getWorldPosition(material.uniforms.uPlanetPos.value);
  });

  return (
    <mesh ref={mesh} material={material} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null} renderOrder={2}>
      <ringGeometry args={[inner, outer, 256, 1]} />
    </mesh>
  );
}
