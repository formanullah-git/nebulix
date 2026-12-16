import { useMemo, useRef } from "react";
import { Billboard } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { AdditiveBlending, Color, ShaderMaterial, type Group } from "three";
import { sunRadius } from "@/data/planets";
import { useRegisterBody } from "@/lib/registry";
import { SUN_WORLD } from "@/lib/solarFrame";
import { useCosmos } from "@/store/cosmos";
import { CORONA_FRAGMENT, SPHERE_VERTEX, SUN_FRAGMENT, UV_VERTEX } from "../shaders/effects";
import { Label } from "../Label";
import { clickSelect, hoverCursor } from "../interaction";

export function Sun({ id = "sun", radius = sunRadius(), label = true }: { id?: string; radius?: number; label?: boolean }) {
  const group = useRef<Group>(null);
  const select = useCosmos((s) => s.select);
  useRegisterBody(id, group, radius, radius * 5.2);

  const surface = useMemo(
    () => new ShaderMaterial({ vertexShader: SPHERE_VERTEX, fragmentShader: SUN_FRAGMENT, uniforms: { uTime: { value: 0 } } }),
    [],
  );
  const corona = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: UV_VERTEX,
        fragmentShader: CORONA_FRAGMENT,
        uniforms: { uTime: { value: 0 }, uColor: { value: new Color("#ff8a2a") }, uIntensity: { value: 1.5 } },
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );

  useFrame(({ clock }) => {
    surface.uniforms.uTime.value = clock.elapsedTime;
    corona.uniforms.uTime.value = clock.elapsedTime;
    if (group.current) {
      group.current.rotation.y = clock.elapsedTime * 0.01;
      // Publish where the Sun is, so planets are lit correctly wherever the system travels.
      group.current.getWorldPosition(SUN_WORLD);
    }
  });

  return (
    <group>
      <group ref={group}>
        <mesh
          material={surface}
          onClick={(e: ThreeEvent<MouseEvent>) => clickSelect(e, () => select(id))}
          {...hoverCursor}
        >
          <sphereGeometry args={[radius, 96, 64]} />
        </mesh>
      </group>
      <Billboard>
        <mesh material={corona} raycast={() => null} renderOrder={6}>
          <planeGeometry args={[radius * 10, radius * 10]} />
        </mesh>
      </Billboard>
      {label && <Label id={id} name="Sun" position={[0, radius * 1.25, 0]} rank={0} />}
    </group>
  );
}
