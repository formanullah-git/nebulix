import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import type { ShaderMaterial } from "three";
import { PLANET_MAPS, loadPlanetMap, setMapAnisotropy } from "@/lib/planetMaps";

/** Swaps a planet material's placeholder for the real map once it has downloaded. */
export function usePlanetMap(material: ShaderMaterial, id: string) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const def = PLANET_MAPS[id];
    if (!def || !material.uniforms.uMap) return;
    let alive = true;
    setMapAnisotropy(gl.capabilities.getMaxAnisotropy());
    loadPlanetMap(def.file)
      .then((tex) => {
        if (alive) material.uniforms.uMap.value = tex;
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [material, id, gl]);
}

/** Options for createPlanetMaterial when a real map exists for this body. */
export function mapOptions(id: string, placeholder: string) {
  const def = PLANET_MAPS[id];
  return def ? { bump: def.bump, placeholder } : undefined;
}
