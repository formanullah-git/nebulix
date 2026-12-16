import { useUi } from "@/store/ui";
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Group, Material, Mesh } from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, PerformanceMonitor } from "@react-three/drei";
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import { clock } from "@/lib/clock";
import { QUALITY } from "@/lib/quality";
import { dprCap, useSettings } from "@/store/settings";
import { SPEEDS, useCosmos } from "@/store/cosmos";
import type { ScaleId } from "@/data/scales";
import { CameraRig } from "./CameraRig";
import { ArSkyCamera } from "./ArSkyCamera";
import { createScrubPass } from "./scrubPass";
import { bindScreenshotCanvas } from "@/lib/screenshot";
import { LabelProjector } from "./Label";
import { SolarSystemScene } from "./solar/SolarSystem";
import { SceneLoading } from "./SceneLoading";

// The Solar System is the landing scene and ships with the page; every other layer is
// downloaded the first time you open it (smaller first load, especially on phones).
const NeighborhoodScene = lazy(() => import("./scenes/Neighborhood").then((m) => ({ default: m.NeighborhoodScene })));
const MilkyWayScene = lazy(() => import("./scenes/MilkyWay").then((m) => ({ default: m.MilkyWayScene })));
const LocalGroupScene = lazy(() => import("./scenes/LocalGroup").then((m) => ({ default: m.LocalGroupScene })));
const UniverseScene = lazy(() => import("./scenes/Universe").then((m) => ({ default: m.UniverseScene })));
const MySkyScene = lazy(() => import("./scenes/MySky").then((m) => ({ default: m.MySkyScene })));
const JourneyScene = lazy(() => import("./scenes/Journey").then((m) => ({ default: m.JourneyScene })));
import { journey } from "@/lib/galacticOrbit";
import { uiInsets } from "@/lib/uiInsets";
import { labelStore } from "@/lib/labels";

/** Advances simulated time. Runs before everything else each frame. */
function ClockDriver() {
  useFrame((_, dt) => {
    const st = useCosmos.getState();
    const step = Math.min(dt, 0.1);
    clock.elapsed += step;
    const days = st.paused ? 0 : SPEEDS[st.speedIndex].daysPerSecond * step * (st.reverse ? -1 : 1);
    clock.deltaDays = days;
    clock.jd += days;
  }, -1);
  return null;
}

const SCENES: Record<ScaleId, React.ComponentType> = {
  sky: MySkyScene,
  journey: JourneyScene,
  solar: SolarSystemScene,
  neighborhood: NeighborhoodScene,
  milkyway: MilkyWayScene,
  localgroup: LocalGroupScene,
  universe: UniverseScene,
};

function Effects() {
  const effects = useSettings((x) => x.effects);
  const bloom = useSettings((x) => x.bloom);
  const rendering = useSettings((x) => x.rendering);
  const aa = useSettings((x) => x.antialias);
  const scrub = useMemo(createScrubPass, []);
  useEffect(() => () => scrub.dispose(), [scrub]);
  // "Minimal" skips the effect chain entirely (the cheapest path); AA "auto" follows the device tier.
  const msaa = aa === "off" ? 0 : aa === "on" ? 4 : QUALITY < 1 ? 0 : 4;
  const half = QUALITY < 1 || rendering === "performance";
  return (
    <EffectComposer multisampling={msaa}>
      <primitive object={scrub} />
      <Bloom mipmapBlur intensity={0.85 * bloom} luminanceThreshold={0.55} luminanceSmoothing={0.35} radius={0.78} resolutionScale={half ? 0.5 : 1} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.22} darkness={0.72} />
      <Noise premultiply blendFunction={BlendFunction.SCREEN} opacity={effects === "cinematic" ? 0.35 : 0} />
    </EffectComposer>
  );
}

/** Caps the frame rate (30 fps) by driving the render loop by hand; otherwise leaves R3F in charge. */
function FrameLimiter({ fps }: { fps: "auto" | "30" | "60" }) {
  const setFrameloop = useThree((s) => s.setFrameloop);
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    if (fps !== "30") return;
    setFrameloop("never");
    let raf = 0;
    let last = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - last < 1000 / 30 - 2) return;
      last = t;
      advance(t / 1000);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      setFrameloop("always");
    };
  }, [fps, setFrameloop, advance]);
  return null;
}

/**
 * Frees a layer's GPU buffers when you leave it. Several parts build their own
 * geometry, and without this every visit to a layer added more; on phones the
 * growing memory makes the browser drop the 3D view (black screen).
 * Runs as a layout-effect cleanup, while the layer's objects are still attached.
 */
function ReleaseOnLeave({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    return () => {
      root?.traverse((o) => {
        const m = o as Partial<Mesh>;
        m.geometry?.dispose();
        const mat = m.material as Material | Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
    };
  }, []);
  return <group ref={ref}>{children}</group>;
}

export function CosmosCanvas() {
  const scale = useCosmos((s) => s.scale);
  const cinematic = useCosmos((s) => s.cinematic);
  const trueScale = useCosmos((s) => s.trueScale);
  const Scene = SCENES[scale];
  // Adaptive quality: the monitor's factor (0–1) scales the pixel ratio.
  const recording = import.meta.env.DEV && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("rec");
  const quality = useSettings((x) => x.quality);
  const rendering = useSettings((x) => x.rendering);
  const antialias = useSettings((x) => x.antialias);
  const fps = useSettings((x) => x.fps);
  const cameraSpeed = useSettings((x) => x.cameraSpeed);
  const effectsLevel = useSettings((x) => x.effects);
  const deviceDpr = typeof window !== "undefined" ? window.devicePixelRatio : 1;
  const maxDpr = recording ? Math.min(deviceDpr, 2) : dprCap({ quality, rendering }, deviceDpr, QUALITY < 1);
  const [dpr, setDpr] = useState(maxDpr);
  const dprNow = useRef(maxDpr);
  // A new cap from the graphics settings applies at once (and may raise or lower the ratio).
  useEffect(() => {
    dprNow.current = maxDpr;
    applyDpr.current?.(maxDpr);
    setDpr(maxDpr);
  }, [maxDpr]);
  const applyDpr = useRef<((d: number) => void) | null>(null);
  // Bumped to rebuild the 3D view with a fresh GPU context (see onCreated).
  const [generation, setGeneration] = useState(0);

  return (
    <Canvas
      key={`${generation}-${antialias === "off"}`}
      className="!absolute inset-0"
      dpr={dpr}
      gl={{ antialias: antialias !== "off", powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 45, near: 0.05, far: 20000, position: [0, 120, 300] }}
      onCreated={(state) => {
        state.gl.setClearColor("#02030a");
        applyDpr.current = state.setDpr;
        bindScreenshotCanvas(state.gl.domElement);
        // iOS can take the GPU context away under memory pressure, which leaves a
        // black view. Rebuild it as soon as it comes back, or after 2 s if it doesn't.
        const canvas = state.gl.domElement;
        let timer = 0;
        const rebuild = () => {
          window.clearTimeout(timer);
          setGeneration((g) => g + 1);
          // Then fly back to whatever was being looked at or followed.
          window.setTimeout(() => useCosmos.setState((st) => ({ focusNonce: st.focusNonce + 1 })), 600);
        };
        canvas.addEventListener("webglcontextlost", () => {
          window.clearTimeout(timer);
          timer = window.setTimeout(rebuild, 2000);
        });
        canvas.addEventListener("webglcontextrestored", rebuild);
        if (import.meta.env.DEV) Object.assign(window, { __r3f: state, __cosmos: useCosmos, __journey: journey, __insets: uiInsets, __labels: labelStore, __clock: clock, __ui: useUi });
      }}
      onPointerMissed={() => (document.body.style.cursor = "")}
    >
      {/* Only ever steps quality down: going back up and down again would resize
          the canvas over and over, which shows as flashes on phones. */}
      <PerformanceMonitor
        factor={1}
        step={0.25}
        iterations={12}
        onDecline={({ factor }) => {
          const next = Math.min(dprNow.current, Math.max(0.75, Math.round((0.75 + (maxDpr - 0.75) * factor) * 4) / 4));
          if (next === dprNow.current) return;
          dprNow.current = next;
          // Resize right now, inside this frame, so the frame renders straight into the
          // new canvas. Resizing after a React render clears the canvas and shows one
          // black frame (a visible blink).
          applyDpr.current?.(next);
          setDpr(next);
        }}
      />
      <ClockDriver />
      <FrameLimiter fps={fps} />
      <Suspense fallback={<SceneLoading />}>
        <ReleaseOnLeave key={scale === "solar" && trueScale ? "solar-true" : scale}>
          <Scene />
        </ReleaseOnLeave>
      </Suspense>
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.06}
        rotateSpeed={(scale === "sky" ? -0.32 : 0.5) * cameraSpeed}
        zoomSpeed={0.9 * cameraSpeed}
        panSpeed={0.6 * cameraSpeed}
        enableZoom={scale !== "sky"}
        enablePan={scale !== "sky"}
        screenSpacePanning
      />
      <CameraRig />
      <ArSkyCamera />
      <LabelProjector />
      {cinematic && effectsLevel !== "minimal" && <Effects />}
    </Canvas>
  );
}
