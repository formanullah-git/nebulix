import { useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry, LineBasicMaterial, LineSegments, type Group } from "three";
import { LOCAL_GALAXIES, UNITS_PER_MLY, type LocalGalaxy } from "@/data/deepsky";
import { useRegisterBody } from "@/lib/registry";
import { useCosmos } from "@/store/cosmos";
import { Sky } from "../Sky";
import { Galaxy } from "../Galaxy";
import { Label } from "../Label";
import { clickSelect, hoverCursor } from "../interaction";

function DistanceRings() {
  const showOrbits = useCosmos((s) => s.showOrbits);
  const lines = useMemo(() => {
    const pts: number[] = [];
    for (const mly of [1, 2, 3]) {
      const r = mly * UNITS_PER_MLY;
      const n = 160;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2,
          a1 = ((i + 1) / n) * Math.PI * 2;
        pts.push(Math.cos(a0) * r, 0, Math.sin(a0) * r, Math.cos(a1) * r, 0, Math.sin(a1) * r);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
    const l = new LineSegments(g, new LineBasicMaterial({ color: "#6f8cff", transparent: true, opacity: 0.12, depthWrite: false }));
    l.raycast = () => {};
    return l;
  }, []);
  return (
    <>
      <primitive object={lines} visible={showOrbits} />
      {[1, 2, 3].map((m) => (
        <Label key={m} name={`${m} million ly`} position={[m * UNITS_PER_MLY * 0.707, 0, m * UNITS_PER_MLY * 0.707]} tone="grid" />
      ))}
    </>
  );
}

function LocalGalaxyObject({ g }: { g: LocalGalaxy }) {
  const ref = useRef<Group>(null);
  const select = useCosmos((s) => s.select);
  const R = g.params.radius;
  useRegisterBody(g.id, ref, R, Math.max(3, R * 4.5));
  return (
    <group ref={ref} position={g.position}>
      <group rotation={g.rotation}>
        <Galaxy params={g.params} glowColor={g.glow} diskIntensity={0.7} starBrightness={1.1} maxPointSize={16} />
      </group>
      <mesh visible={false} onClick={(e) => clickSelect(e, () => select(g.id))} {...hoverCursor}>
        <sphereGeometry args={[Math.max(0.6, R * 0.9), 12, 12]} />
      </mesh>
      <Label id={g.id} name={g.name} position={[0, g.labelOffset, 0]} maxDistance={g.labelRange ?? Infinity} rank={g.id === "milky-way-lg" || g.id === "andromeda" || g.id === "triangulum" ? 1 : 2} />
    </group>
  );
}

export function LocalGroupScene() {
  return (
    <>
      <Sky variant="deep" />
      <DistanceRings />
      {LOCAL_GALAXIES.map((g) => (
        <LocalGalaxyObject key={g.id} g={g} />
      ))}
    </>
  );
}
