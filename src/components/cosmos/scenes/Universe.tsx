import { useMemo, useRef } from "react";
import { AdditiveBlending, DoubleSide, ShaderMaterial, type Group } from "three";
import { BOOTES_VOID, STRUCTURES, UNIVERSE_RADIUS, WEB_RADIUS, type Structure } from "@/data/deepsky";
import { generateCosmicWeb } from "@/lib/cosmicweb";
import { QUALITY } from "@/lib/quality";
import { useRegisterBody } from "@/lib/registry";
import { useCosmos } from "@/store/cosmos";
import { Sky } from "../Sky";
import { Glow } from "../Glow";
import { Label } from "../Label";
import { PointCloud } from "../PointCloud";
import { clickSelect, hoverCursor } from "../interaction";
import { CMB_FRAGMENT, SPHERE_VERTEX } from "../shaders/effects";

function CMBShell() {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: SPHERE_VERTEX,
        fragmentShader: CMB_FRAGMENT,
        uniforms: { uIntensity: { value: 0.75 } },
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
      }),
    [],
  );
  return (
    <mesh material={material} raycast={() => null} renderOrder={0}>
      <sphereGeometry args={[UNIVERSE_RADIUS, 128, 96]} />
    </mesh>
  );
}

const NEAR = new Set(["perseus-pisces", "coma", "shapley", "bootes-void", "sloan-great-wall"]);

function StructureMarker({ st }: { st: Structure }) {
  const ref = useRef<Group>(null);
  const select = useCosmos((s) => s.select);
  const isCmb = st.id === "cmb";
  useRegisterBody(st.id, ref, isCmb ? 4 : 1.5, isCmb ? 80 : st.id === "laniakea" ? 30 : 22);
  return (
    <group ref={ref} position={st.position}>
      {!isCmb && st.id !== "bootes-void" && <Glow color={st.color} size={st.id === "laniakea" ? 7 : 4.5} intensity={1.1} />}
      <mesh visible={false} onClick={(e) => clickSelect(e, () => select(st.id))} {...hoverCursor}>
        <sphereGeometry args={[isCmb ? 6 : 2.4, 12, 12]} />
      </mesh>
      <Label id={st.id} name={st.name} position={[0, 1.2, 0]} maxDistance={NEAR.has(st.id) ? 170 : Infinity} />
    </group>
  );
}

export function UniverseScene() {
  const web = useMemo(
    () =>
      generateCosmicWeb({
        seed: 13800,
        radius: WEB_RADIUS,
        nodes: Math.round(720 * (0.6 + 0.4 * QUALITY)),
        voids: [BOOTES_VOID],
        quality: QUALITY,
      }),
    [],
  );
  return (
    <>
      <Sky variant="void" />
      <PointCloud data={web} brightness={1.15} maxSize={18} />
      <CMBShell />
      {STRUCTURES.map((st) => (
        <StructureMarker key={st.id} st={st} />
      ))}
    </>
  );
}
