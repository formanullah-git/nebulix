import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3, type Group } from "three";
import { DoubleSide, AdditiveBlending, Color, ShaderMaterial, Vector4 } from "three";
import { generateGalaxy, type GalaxyParams } from "@/lib/galaxy";
import { PointCloud } from "./PointCloud";
import { Glow } from "./Glow";
import { DISK_FRAGMENT, UV_VERTEX } from "./shaders/effects";

interface Props {
  params: GalaxyParams;
  glowColor?: string;
  diskIntensity?: number;
  starBrightness?: number;
  maxPointSize?: number;
  /** Dim the bright core and nearby stars as the camera approaches the centre. */
  coreFade?: number;
  /** Draw the whole galaxy this many times larger (positions, sprites and fades). */
  scale?: number;
}

/** A full galaxy: resolved stars + dust lanes + smooth disk light + core glow. */
export function Galaxy({ params, glowColor = "#ffd9a0", diskIntensity = 0.55, starBrightness = 1, maxPointSize = 28, coreFade = 0, scale = 1 }: Props) {
  const data = useMemo(() => generateGalaxy(params), [params]);
  const R = params.radius;
  const group = useRef<Group>(null);
  const glowIntensity = useMemo(() => ({ value: params.type === "spiral" ? 0.9 : 0.6 }), [params.type]);
  const center = useMemo(() => new Vector3(), []);

  const disk = useMemo(() => {
    if (params.type !== "spiral") return null;
    const weights = params.armWeights ?? Array(params.arms ?? 2).fill(1);
    return new ShaderMaterial({
      vertexShader: UV_VERTEX,
      fragmentShader: DISK_FRAGMENT,
      uniforms: {
        uArms: { value: params.arms ?? 2 },
        uTanPitch: { value: Math.tan(((params.pitch ?? 14) * Math.PI) / 180) },
        uPhase: { value: params.armPhase ?? 0 },
        uR0: { value: Math.max(params.bar ?? 0, 0.08) },
        uWeights: { value: new Vector4(weights[0] ?? 0, weights[1] ?? 0, weights[2] ?? 0, weights[3] ?? 0) },
        uInner: { value: new Color(params.colors?.core ?? "#ffd7a0") },
        uOuter: { value: new Color(params.colors?.arm ?? "#a9c6ff") },
        uIntensity: { value: diskIntensity },
        uSeed: { value: params.seed * 0.01 },
        uArmWidth: { value: (params.armWidth ?? 0.22) * 1.1 },
      },
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
  }, [params, diskIntensity]);

  useFrame(({ camera }) => {
    if (!coreFade || !group.current) return;
    group.current.getWorldPosition(center);
    const f = coreFade * scale;
    const k = Math.min(1, Math.max(0, (camera.position.distanceTo(center) - f * 0.3) / (f * 3)));
    glowIntensity.value = (params.type === "spiral" ? 0.9 : 0.6) * k * k;
    if (disk) disk.uniforms.uIntensity.value = diskIntensity * (0.08 + 0.92 * k * k);
  });

  return (
    <group ref={group} scale={scale}>
      {disk && (
        <mesh material={disk} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null} renderOrder={1}>
          <planeGeometry args={[R * 2.4, R * 2.4]} />
        </mesh>
      )}
      <PointCloud data={data.stars} brightness={starBrightness} maxSize={maxPointSize} nearFade={coreFade * scale} sizeScale={scale} speedFade={scale > 1} />
      {data.dust && <PointCloud data={data.dust} variant="dust" opacity={0.2} maxSize={maxPointSize * 3} nearFade={coreFade * scale} sizeScale={scale} />}
      <Glow color={glowColor} size={R * (params.type === "spiral" ? 0.9 : 1.6)} intensityRef={glowIntensity} />
    </group>
  );
}
