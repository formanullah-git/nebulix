import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, Color, type Group, type Mesh } from "three";
import { MILKY_WAY_PARAMS, MW_ARM_LABELS, MW_LANDMARKS, MW_RADIUS, type Landmark } from "@/data/deepsky";
import { armPoint, type PointCloud as Cloud } from "@/lib/galaxy";
import { gaussian, mulberry32, randomDirection } from "@/lib/rng";
import { useRegisterBody } from "@/lib/registry";
import { useCosmos } from "@/store/cosmos";
import { Sky } from "../Sky";
import { Galaxy } from "../Galaxy";
import { Glow } from "../Glow";
import { Nebula } from "../Nebula";
import { Label } from "../Label";
import { PointCloud } from "../PointCloud";
import { BlackHole } from "../BlackHole";
import { clickSelect, hoverCursor } from "../interaction";

function globularHalo(): Cloud {
  const rand = mulberry32(99);
  const n = 160;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const c = new Color("#ffe0b0");
  for (let i = 0; i < n; i++) {
    const [x, y, z] = randomDirection(rand);
    const r = MW_RADIUS * (0.1 + Math.abs(gaussian(rand)) * 0.35);
    pos.set([x * r, y * r, z * r], i * 3);
    const b = 0.5 + rand() * 0.5;
    col.set([c.r * b, c.g * b, c.b * b], i * 3);
    size[i] = 0.5 + rand() * 0.4;
  }
  return { positions: pos, colors: col, sizes: size };
}

function SunMarker() {
  const ring = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!ring.current) return;
    const t = (clock.elapsedTime % 2.4) / 2.4;
    ring.current.scale.setScalar(0.4 + t * 1.8);
    (ring.current.material as { opacity: number }).opacity = 0.7 * (1 - t) * (1 - t);
  });
  return (
    <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
      <ringGeometry args={[0.96, 1, 64]} />
      <meshBasicMaterial color="#ffd27a" transparent depthWrite={false} blending={AdditiveBlending} />
    </mesh>
  );
}

function LandmarkObject({ lm }: { lm: Landmark }) {
  const ref = useRef<Group>(null);
  const select = useCosmos((s) => s.select);
  useRegisterBody(lm.id, ref, lm.size, lm.kind === "core" ? 7 : 12);
  return (
    <group ref={ref} position={lm.position}>
      {lm.kind === "nebula" && <Nebula color={lm.color} color2="#3046ff" size={lm.size * 3.2} seed={lm.position.x} intensity={0.45} />}
      {lm.kind === "remnant" && <Nebula color={lm.color} color2="#ff7a3c" size={lm.size * 2.6} seed={7.7} intensity={0.4} />}
      {lm.kind === "cluster" && <Glow color={lm.color} size={lm.size * 2} intensity={0.9} />}
      {lm.kind === "core" && <BlackHole rs={0.3} intensity={0.75} />}
      {lm.kind === "sun" && (
        <>
          <Glow color={lm.color} size={1.6} intensity={2.6} spikes={0.5} />
          <SunMarker />
        </>
      )}
      <mesh visible={false} onClick={(e) => clickSelect(e, () => select(lm.id))} {...hoverCursor}>
        <sphereGeometry args={[Math.max(0.9, lm.size * 0.6), 12, 12]} />
      </mesh>
      <Label id={lm.id} name={lm.name} position={[0, 0.6, 0]} maxDistance={lm.kind === "core" || lm.kind === "sun" ? Infinity : 75} rank={lm.kind === "core" || lm.kind === "sun" ? 1 : 2} />
    </group>
  );
}

export function MilkyWayScene() {
  const halo = useMemo(globularHalo, []);
  return (
    <>
      <Sky variant="deep" />
      <Galaxy params={MILKY_WAY_PARAMS} glowColor="#ffcf96" diskIntensity={0.85} starBrightness={1} maxPointSize={6} coreFade={16} />
      <PointCloud data={halo} brightness={1.2} />
      {MW_LANDMARKS.map((lm) => (
        <LandmarkObject key={lm.id} lm={lm} />
      ))}
      {MW_ARM_LABELS.map((a) => (
        <Label key={a.name} name={a.name} position={armPoint(MILKY_WAY_PARAMS, a.arm, a.r)} tone="muted" />
      ))}
    </>
  );
}
