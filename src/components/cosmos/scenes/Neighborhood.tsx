import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, LineBasicMaterial, LineSegments, Vector3, type Group } from "three";
import { LY_SCALE, NEARBY_STARS, spectralColor, starSize, type NearbyStar } from "@/data/stars";
import { EQUATORIAL_GAL_CENTER, EQUATORIAL_GAL_NORTH, equatorial } from "@/lib/coords";
import { useRegisterBody } from "@/lib/registry";
import { useCosmos } from "@/store/cosmos";
import { Sky } from "../Sky";
import { Glow } from "../Glow";
import { Label } from "../Label";
import { clickSelect, hoverCursor } from "../interaction";

const RINGS = [5, 10, 20, 30, 40];

function Grid() {
  const showOrbits = useCosmos((s) => s.showOrbits);
  const lines = useMemo(() => {
    const pts: number[] = [];
    for (const ly of RINGS) {
      const r = ly * LY_SCALE;
      const n = 128;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2;
        const a1 = ((i + 1) / n) * Math.PI * 2;
        pts.push(Math.cos(a0) * r, 0, Math.sin(a0) * r, Math.cos(a1) * r, 0, Math.sin(a1) * r);
      }
    }
    // Hour-angle spokes every 2h of right ascension.
    const R = RINGS[RINGS.length - 1] * LY_SCALE;
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      pts.push(Math.cos(a) * 5 * LY_SCALE, 0, Math.sin(a) * 5 * LY_SCALE, Math.cos(a) * R, 0, Math.sin(a) * R);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
    const l = new LineSegments(
      g,
      new LineBasicMaterial({ color: "#6f8cff", transparent: true, opacity: 0.16, depthWrite: false }),
    );
    l.raycast = () => {};
    return l;
  }, []);
  return (
    <group>
      <primitive object={lines} visible={showOrbits} />
      {RINGS.map((ly) => (
        <Label key={ly} name={`${ly} ly`} position={[ly * LY_SCALE * 0.707, 0, ly * LY_SCALE * 0.707]} tone="grid" />
      ))}
    </group>
  );
}

/** Schematic planetary system: one ring per known planet, with a moving dot. */
function PlanetSystem({ count, color }: { count: number; color: string }) {
  const showOrbits = useCosmos((s) => s.showOrbits);
  const dots = useRef<Group>(null);
  useFrame(({ clock }) => {
    dots.current?.children.forEach((c, i) => {
      const r = 0.55 + i * 0.2;
      const a = clock.elapsedTime * (0.9 / Math.pow(r, 1.5)) + i * 2.1;
      c.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    });
  });
  if (!showOrbits) return null;
  return (
    <group rotation={[0.5, 0, 0.3]}>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <ringGeometry args={[0.55 + i * 0.2 - 0.006, 0.55 + i * 0.2 + 0.006, 64]} />
          <meshBasicMaterial color="#7fe3d0" transparent opacity={0.35} depthWrite={false} />
        </mesh>
      ))}
      <group ref={dots}>
        {Array.from({ length: count }, (_, i) => (
          <mesh key={i} raycast={() => null}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshBasicMaterial color={color} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Star({ star }: { star: NearbyStar }) {
  const group = useRef<Group>(null);
  const select = useCosmos((s) => s.select);
  const selected = useCosmos((s) => s.selectedId === star.id);
  const pos = useMemo(() => equatorial(star.ra, star.dec, star.ly * LY_SCALE), [star]);
  const size = starSize(star.lum);
  const color = spectralColor(star.spectral);
  useRegisterBody(star.id, group, size * 0.5, size * 9 + 4);

  const drop = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array([0, 0, 0, 0, -pos.y, 0]), 3));
    return g;
  }, [pos]);

  return (
    <group ref={group} position={pos}>
      <Glow color={color} size={size * 4.2} intensity={selected ? 2.6 : 1.8} spikes={star.lum > 5 ? 0.6 : 0.2} />
      <mesh onClick={(e) => clickSelect(e, () => select(star.id))} {...hoverCursor} visible={false}>
        <sphereGeometry args={[Math.max(0.9, size * 0.7), 12, 12]} />
      </mesh>
      <lineSegments geometry={drop} raycast={() => null}>
        <lineBasicMaterial color={color} transparent opacity={0.28} depthWrite={false} />
      </lineSegments>
      <mesh position={[0, -pos.y, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <ringGeometry args={[0.25, 0.4, 24]} />
        <meshBasicMaterial color={color} transparent opacity={0.4} depthWrite={false} />
      </mesh>
      {star.planets && <PlanetSystem count={Math.min(7, star.planets.length)} color="#b9fff0" />}
      <Label id={star.id} name={star.name} sub={star.planets ? `${star.ly} ly · ${star.planets.length} ◦` : `${star.ly} ly`} position={[0, size * 0.4, 0]} />
    </group>
  );
}

function LocalSun() {
  const ref = useRef<Group>(null);
  const select = useCosmos((s) => s.select);
  useRegisterBody("sun-local", ref, 0.6, 14);
  return (
    <group ref={ref}>
      <Glow color="#fff1c8" size={5} intensity={2.4} spikes={0.4} />
      <mesh onClick={(e) => clickSelect(e, () => select("sun-local"))} {...hoverCursor} visible={false}>
        <sphereGeometry args={[1, 12, 12]} />
      </mesh>
      <Label id="sun-local" name="Sun" sub="You are here" position={[0, 0.6, 0]} rank={0} />
    </group>
  );
}

const GAL_N = EQUATORIAL_GAL_NORTH.clone().normalize();
const GAL_C = EQUATORIAL_GAL_CENTER.clone().normalize();

export function NeighborhoodScene() {
  return (
    <>
      <Sky variant="milky" galNorth={GAL_N} galCenter={GAL_C} bandIntensity={0.8} />
      <Grid />
      <LocalSun />
      {NEARBY_STARS.map((s) => (
        <Star key={s.id} star={s} />
      ))}
      <Label name="↑ Celestial north" position={new Vector3(0, 70, 0)} persistent tone="muted" />
    </>
  );
}
