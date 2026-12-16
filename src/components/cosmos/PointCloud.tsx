import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  NormalBlending,
  PerspectiveCamera,
  ShaderMaterial,
  Vector3,
  type Points,
} from "three";
import type { PointCloud as Cloud } from "@/lib/galaxy";
import { DUST_FRAGMENT, POINTS_FRAGMENT, POINTS_VERTEX } from "./shaders/effects";

interface Props {
  data: Cloud;
  brightness?: number;
  maxSize?: number;
  variant?: "light" | "dust";
  opacity?: number;
  /** Fade points closer than this to the camera (world units). */
  nearFade?: number;
  /** Multiplier for point sizes when the cloud is drawn inside a scaled group. */
  sizeScale?: number;
  /** Fade points that would race across the screen while the camera moves fast. */
  speedFade?: boolean;
}

/** Particles sized in world units, rendered as soft additive sprites (or dark dust). */
export function PointCloud({ data, brightness = 1, maxSize = 40, variant = "light", opacity = 0.35, nearFade = 0, sizeScale = 1, speedFade = false }: Props) {
  const ref = useRef<Points>(null);
  const gl = useThree((s) => s.gl);

  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(data.positions, 3));
    g.setAttribute("aColor", new BufferAttribute(data.colors, 3));
    g.setAttribute("aSize", new BufferAttribute(data.sizes, 1));
    g.computeBoundingSphere();
    return g;
  }, [data]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: POINTS_VERTEX,
        fragmentShader: variant === "dust" ? DUST_FRAGMENT : POINTS_FRAGMENT,
        uniforms: {
          uScale: { value: 500 },
          uMaxSize: { value: maxSize },
          uBrightness: { value: brightness },
          uOpacity: { value: opacity },
          uNearFade: { value: nearFade },
          uCamSpeed: { value: 0 },
        },
        defines: speedFade && variant !== "dust" ? { SPEED_FADE: "" } : {},
        blending: variant === "dust" ? NormalBlending : AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    [variant, maxSize, brightness, opacity, nearFade, speedFade],
  );

  // Smoothed camera speed (world units per second) for the speed fade.
  const motion = useRef<{ last: Vector3 | null; speed: number }>({ last: null, speed: 0 });

  useFrame(({ camera, size }, dt) => {
    const fov = (camera as PerspectiveCamera).fov ?? 45;
    material.uniforms.uScale.value = (sizeScale * size.height * gl.getPixelRatio()) / (2 * Math.tan((fov * Math.PI) / 360));
    if (!speedFade) return;
    const m = motion.current;
    if (!m.last) m.last = camera.position.clone();
    if (dt > 0) {
      const raw = camera.position.distanceTo(m.last) / Math.min(dt, 0.1);
      // Fast to fade out, slower to come back, so dots never flash on and off.
      m.speed += (raw - m.speed) * Math.min(1, dt * (raw > m.speed ? 10 : 3));
    }
    m.last.copy(camera.position);
    material.uniforms.uCamSpeed.value = m.speed;
  });

  return (
    <points
      ref={ref}
      geometry={geometry}
      material={material}
      frustumCulled={false}
      raycast={() => null}
      renderOrder={variant === "dust" ? 3 : 2}
    />
  );
}
