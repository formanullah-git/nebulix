import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera, Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { SCALES, SCALE_BY_ID } from "@/data/scales";
import { parentPosition, registry, trackPoint } from "@/lib/registry";
import { journey } from "@/lib/galacticOrbit";
import { cameraAnchors } from "@/lib/cameraAnchor";
import { useSettings } from "@/store/settings";
import { cameraApi } from "@/lib/cameraApi";
import { introFx } from "@/lib/introFx";
import { uiInsets } from "@/lib/uiInsets";
import { SUN_WORLD } from "@/lib/solarFrame";
import { useCosmos } from "@/store/cosmos";

interface Flight {
  t: number;
  duration: number;
  fromTarget: Vector3;
  fromOffset: Vector3;
  /** Either a body to track, or a fixed pose. */
  bodyId: string | null;
  toTarget: Vector3;
  toOffset: Vector3;
}

/** In true-scale mode the Solar System is ~30× larger and planets are specks. */
const TRUE_SCALE_CAMERA = { position: [0, 520, 1150] as [number, number, number], target: [0, 0, 0] as [number, number, number], min: 0.0004, max: 9000 };
const cameraDef = () => {
  const st = useCosmos.getState();
  return st.scale === "solar" && st.trueScale ? TRUE_SCALE_CAMERA : SCALE_BY_ID[st.scale].camera;
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const EDGE_THRESHOLD = 420;

export function CameraRig() {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const gl = useThree((s) => s.gl);

  const scale = useCosmos((s) => s.scale);
  const selectedId = useCosmos((s) => s.selectedId);
  const focusNonce = useCosmos((s) => s.focusNonce);
  const homeNonce = useCosmos((s) => s.homeNonce);
  const introDone = useCosmos((s) => s.introDone);

  const flight = useRef<Flight | null>(null);
  const prevScale = useRef(scale);
  const lastBodyPos = useRef(new Vector3());
  const lastInteraction = useRef(performance.now());
  const viewShift = useRef({ x: 0, y: 0 });
  const tmp = useMemo(() => ({ a: new Vector3(), b: new Vector3(), c: new Vector3() }), []);

  /** Portrait phones see much less sideways: back off so things still fit across. */
  const portraitFactor = () => Math.min(1.6, Math.max(1, 0.72 / ((camera as PerspectiveCamera).aspect || 1)));

  const applyLimits = (bodyRadius?: number) => {
    if (!controls) return;
    const def = cameraDef();
    controls.minDistance = bodyRadius ? bodyRadius * 1.6 : def.min;
    controls.maxDistance = def.max * (useCosmos.getState().scale === "sky" ? 1 : portraitFactor());
  };

  const startFlight = (opts: { bodyId: string | null; toTarget: Vector3; toOffset: Vector3; duration?: number }) => {
    if (!controls) return;
    const fromTarget = controls.target.clone();
    const fromOffset = camera.position.clone().sub(fromTarget);
    const ratio = Math.abs(Math.log10(Math.max(1e-3, fromOffset.length()) / Math.max(1e-3, opts.toOffset.length())));
    flight.current = {
      t: 0,
      // The journey layer zooms across ~5 orders of magnitude: take it slower there.
      duration: opts.duration ?? (useCosmos.getState().scale === "journey" ? Math.min(6, 2.2 + ratio * 1.2) : Math.min(3.4, 1.5 + ratio * 0.55)),
      fromTarget,
      fromOffset,
      bodyId: opts.bodyId,
      toTarget: opts.toTarget.clone(),
      toOffset: opts.toOffset.clone(),
    };
    controls.enabled = false;
    controls.minDistance = 0;
    controls.maxDistance = Infinity;
  };

  const homePose = () => {
    const def = cameraDef();
    const target = new Vector3(...def.target);
    const offset = new Vector3(...def.position).sub(target);
    if (useCosmos.getState().scale !== "sky") offset.multiplyScalar(portraitFactor());
    return { target, offset };
  };

  const flyHome = (duration?: number) => {
    const { target, offset } = homePose();
    startFlight({ bodyId: null, toTarget: target, toOffset: offset, duration });
  };

  const flyToBody = (id: string) => {
    const entry = registry.get(id);
    if (!entry) return;
    const pos = entry.object.getWorldPosition(new Vector3());
    if (useCosmos.getState().scale === "sky") {
      // From the ground we turn to look at the body instead of flying to it.
      const look = pos.clone().normalize();
      startFlight({ bodyId: null, toTarget: look, toOffset: look.clone().multiplyScalar(-1.06), duration: 1.6 });
      return;
    }
    const dist =
      (useCosmos.getState().trueScale && useCosmos.getState().scale === "solar" ? entry.radius * 6 : (entry.framing ?? entry.radius * 4.6 + 0.6)) *
      portraitFactor();
    let dir: Vector3;
    if (id === "journey-sun") {
      // Side-on view from just outside the orbit: the direction of travel runs across
      // the screen so the planets' spirals spread out, with the galaxy's centre behind.
      const outward = pos.clone().setY(0).normalize();
      dir = outward.multiplyScalar(0.85).addScaledVector(new Vector3(0, 1, 0), 0.38).addScaledVector(journey.velocity, -0.3).normalize();
      startFlight({ bodyId: id, toTarget: pos, toOffset: dir.multiplyScalar(dist) });
      return;
    }
    const from = useCosmos.getState().focusFrom;
    if (from) useCosmos.setState({ focusFrom: null });
    if (from === "sun") {
      // Straight down the Sun–Earth line: the Moon's shadow sits mid-disc.
      // Slightly off the Sun–Earth line so the Moon doesn't hide its own shadow.
      dir = pos.clone().negate().normalize().applyAxisAngle(new Vector3(0, 1, 0), 0.38);
      dir.y += 0.12;
      dir.normalize();
    } else if (from === "earth") {
      // Mostly from Earth's side, swung wide enough that Earth doesn't block the view.
      const earth = registry.get("earth")?.object.getWorldPosition(new Vector3());
      dir = earth ? earth.sub(pos).normalize().applyAxisAngle(new Vector3(0, 1, 0), 0.95) : new Vector3(0, 1, 0);
      dir.y += 0.2;
      dir.normalize();
    } else if ((useCosmos.getState().scale === "solar" || useCosmos.getState().scale === "journey") && id !== "sun" && id !== "galactic-center" && registry.has("sun")) {
      // Approach from the day side so the body is lit (wherever the Sun is right now).
      dir = SUN_WORLD.clone().sub(pos).normalize();
      dir.applyAxisAngle(new Vector3(0, 1, 0), 0.65);
      // A moon: keep its planet out of the line of sight by swinging round to the side.
      const parent = parentPosition(entry, new Vector3());
      if (parent) {
        const toParent = parent.sub(pos).normalize();
        const d = dir.dot(toParent);
        if (d > 0.2) {
          dir.addScaledVector(toParent, -(d - 0.2));
          dir.addScaledVector(new Vector3().crossVectors(toParent, new Vector3(0, 1, 0)).normalize(), 0.65);
        }
      }
      dir.y += 0.32;
      dir.normalize();
    } else {
      dir = camera.position.clone().sub(pos).normalize();
      dir.y = Math.max(dir.y, 0.25);
      dir.normalize();
    }
    startFlight({ bodyId: id, toTarget: pos, toOffset: dir.multiplyScalar(dist) });
  };

  // Zoom and rotate buttons of the Control Center.
  useEffect(() => {
    if (!controls) return;
    cameraApi.zoom = (factor) => {
      if (useCosmos.getState().scale === "sky") {
        const cam = camera as PerspectiveCamera;
        cam.fov = Math.max(15, Math.min(100, cam.fov * factor));
        cam.updateProjectionMatrix();
        return;
      }
      const offset = camera.position.clone().sub(controls.target);
      const len = Math.max(controls.minDistance || 1e-3, Math.min(controls.maxDistance || Infinity, offset.length() * factor));
      camera.position.copy(controls.target).addScaledVector(offset.normalize(), len);
      controls.update();
    };
    cameraApi.rotate = (radians) => {
      const offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(new Vector3(0, 1, 0), radians);
      camera.position.copy(controls.target).add(offset);
      camera.lookAt(controls.target);
      controls.update();
    };
  }, [controls, camera]);

  const mountedDone = useRef(useCosmos.getState().introDone);
  // Initial pose: far out, waiting for the intro to finish.
  useEffect(() => {
    if (!controls) return;
    const { target, offset } = homePose();
    controls.target.copy(target);
    // A canvas rebuilt after the intro (e.g. anti-aliasing changed) starts at the home pose, not far out.
    camera.position.copy(target).add(offset.multiplyScalar(mountedDone.current ? 1 : 2.6));
    controls.update();
    applyLimits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controls]);

  useEffect(() => {
    if (introDone && !mountedDone.current) flyHome(4.2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introDone]);

  // Scale changes: start from a zoomed-in or zoomed-out version of home and settle.
  useEffect(() => {
    if (!controls || prevScale.current === scale) return;
    const outward = SCALE_BY_ID[scale].index > SCALE_BY_ID[prevScale.current].index;
    prevScale.current = scale;
    const { target, offset } = homePose();
    controls.target.copy(target);
    camera.position.copy(target).add(offset.clone().multiplyScalar(outward ? 0.12 : 3.4));
    controls.update();
    flyHome(2.4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale, controls]);

  // Selected body (with its info card) or, failing that, a followed one.
  useEffect(() => {
    const id = selectedId ?? useCosmos.getState().followId;
    if (id) flyToBody(id);
    else applyLimits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, focusNonce]);

  const trueScale = useCosmos((s) => s.trueScale);
  const firstTrue = useRef(true);
  useEffect(() => {
    if (firstTrue.current) return void (firstTrue.current = false);
    applyLimits();
    flyHome(2.6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trueScale]);

  useEffect(() => {
    if (homeNonce > 0) flyHome();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [homeNonce]);

  // Interaction tracking (pauses auto-rotate) + scroll-past-the-edge scale travel.
  useEffect(() => {
    const el = gl.domElement;
    let push = 0;
    let dir: 1 | -1 = 1;
    let resetTimer = 0;
    const touch = () => (lastInteraction.current = performance.now());
    const onWheel = (e: WheelEvent) => {
      touch();
      if (!controls || flight.current) return;
      const st = useCosmos.getState();
      if (st.phase !== "idle" || st.scale === "sky") return;
      const def = SCALE_BY_ID[st.scale];
      const cam = cameraDef();
      const dist = camera.position.distanceTo(controls.target);
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      let want: 0 | 1 | -1 = 0;
      if (delta > 0 && dist >= cam.max * 0.97 && SCALES[def.index + 1]) want = 1;
      if (delta < 0 && !st.selectedId && dist <= cam.min * 1.3 && SCALES[def.index - 1]) want = -1;
      if (!want) {
        if (push) {
          push = 0;
          st.setEdgePush(null);
        }
        return;
      }
      if (want !== dir) push = 0;
      dir = want;
      push += Math.abs(delta);
      const progress = Math.min(1, push / EDGE_THRESHOLD);
      st.setEdgePush({ dir, progress });
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        push = 0;
        useCosmos.getState().setEdgePush(null);
      }, 900);
      if (progress >= 1) {
        push = 0;
        st.stepScale(dir);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: true });
    el.addEventListener("pointerdown", touch);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("pointerdown", touch);
      window.clearTimeout(resetTimer);
    };
  }, [gl, controls, camera]);

  useFrame(({ size }, dt) => {
    if (!controls) return;
    const st = useCosmos.getState();

    // True scale needs a near plane that shrinks as we approach tiny planets.
    const persp = camera as PerspectiveCamera;
    const camDist = camera.position.distanceTo(controls.target);
    const wantNear =
      st.scale === "solar" && st.trueScale
        ? Math.min(0.05, Math.max(1e-5, camDist * 0.01))
        : st.scale === "journey"
          ? Math.min(200, Math.max(0.02, camDist * 0.0004))
          : 0.05;
    // The journey layer draws the galaxy ~1000× larger, so it needs a deeper view.
    const wantFar = st.scale === "journey" ? 2_000_000 : 20000;
    if (Math.abs(persp.near - wantNear) / wantNear > 0.2 || persp.far !== wantFar) {
      persp.near = wantNear;
      persp.far = wantFar;
      persp.updateProjectionMatrix();
    }

    // Keep the focused body clear of the info panel: right column on
    // desktop; on phones, centred in the space between the top and bottom HUD.
    const desktop = size.width >= 768 && size.height > 500;
    const wantX = st.selectedId && desktop ? 180 : 0;
    const wantY = desktop ? 0 : Math.max(-size.height * 0.25, Math.min(size.height * 0.3, (uiInsets.bottom - uiInsets.top) / 2));
    const k = Math.min(1, dt * 4);
    viewShift.current.x += (wantX - viewShift.current.x) * k;
    viewShift.current.y += (wantY - viewShift.current.y) * k;
    const cam = camera as PerspectiveCamera;
    if (Math.abs(viewShift.current.x) + Math.abs(viewShift.current.y) > 0.5) {
      cam.setViewOffset(size.width, size.height, viewShift.current.x, viewShift.current.y, size.width, size.height);
    } else if (cam.view?.enabled) {
      cam.clearViewOffset();
    }
    const f = flight.current;

    if (f) {
      f.t = Math.min(1, f.t + dt / f.duration);
      const e = ease(f.t);
      let toTarget = f.toTarget;
      if (f.bodyId) {
        const entry = registry.get(f.bodyId);
        if (entry) toTarget = trackPoint(entry, tmp.a);
      }
      // Interpolate direction and log-distance separately for smooth zooms.
      const fromLen = f.fromOffset.length();
      const toLen = f.toOffset.length();
      const zoomLen = Math.exp(Math.log(fromLen) + (Math.log(toLen) - Math.log(fromLen)) * e);
      // On big zooms, move the aim point in step with the distance, not with time.
      // A plain lerp keeps aiming at empty space while the camera is already close,
      // so the destination stays off-screen and then pops in at the very end.
      // Squared, so the destination's angle from the centre of the view shrinks along
      // with the distance (and stays on screen even on narrow portrait phones).
      const zoom = Math.abs(Math.log(toLen / fromLen));
      const u = zoom > 1e-3 ? (zoomLen - fromLen) / (toLen - fromLen) : e;
      const byZoom = toLen < fromLen ? 1 - (1 - u) * (1 - u) : u * u;
      const w = e + (byZoom - e) * Math.min(1, zoom / 0.7);
      const target = tmp.b.copy(f.fromTarget).lerp(toTarget, w);
      const dir = tmp.c.copy(f.fromOffset).normalize().lerp(f.toOffset.clone().normalize(), e);
      if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0);
      dir.normalize();
      const len = zoomLen;
      controls.target.copy(target);
      camera.position.copy(target).addScaledVector(dir, len);
      camera.lookAt(target);
      if (f.t >= 1) {
        flight.current = null;
        controls.enabled = true;
        const entry = f.bodyId ? registry.get(f.bodyId) : undefined;
        applyLimits(entry?.radius);
        if (entry) trackPoint(entry, lastBodyPos.current);
        controls.update();
      }
      return;
    }

    // Follow the selected (or followed) body as it moves along its orbit.
    const settings = useSettings.getState();
    const trackId = settings.trackSelected ? (st.selectedId ?? st.followId) : null;
    if (trackId && st.scale !== "sky") {
      const entry = registry.get(trackId);
      if (entry) {
        const p = trackPoint(entry, tmp.a);
        const delta = tmp.b.copy(p).sub(lastBodyPos.current);
        // Allow larger per-frame moves when far away (the galactic clock runs faster there).
        const maxStep = Math.max(20, camera.position.distanceTo(controls.target) * 0.08);
        if (delta.lengthSq() > 0 && delta.lengthSq() < maxStep * maxStep) {
          camera.position.add(delta);
          controls.target.add(delta);
        }
        lastBodyPos.current.copy(p);
      }
    }

    const idle = performance.now() - lastInteraction.current > 6000;
    controls.autoRotate = settings.autoRotate && SCALE_BY_ID[st.scale].autoRotate && !trackId && (idle || !st.introDone);
    // On the intro screen the view spins up as the launch button charges.
    controls.autoRotateSpeed = st.introDone ? 0.25 : 0.6 + introFx.charge * 7;
  });

  // After the camera has moved for this frame: carry the sky with it.
  useFrame(() => {
    for (const o of cameraAnchors) o.position.copy(camera.position);
    // Intro launch: the view narrows a little while charging, then kicks wide as
    // you launch and settles back (the sky layer zooms with its own field of view).
    if (useCosmos.getState().scale === "sky") return;
    const persp = camera as PerspectiveCamera;
    let fov = 45 - introFx.charge * 6;
    if (introFx.launchedAt >= 0) {
      const k = (performance.now() - introFx.launchedAt) / 1900;
      if (k >= 1) introFx.launchedAt = -1;
      else if (k < 0.14) {
        const x = k / 0.14;
        fov = introFx.kickFrom + (63 - introFx.kickFrom) * x * x * (3 - 2 * x);
      } else fov = 45 + 18 * ((1 - k) / 0.86) ** 2;
    }
    if (Math.abs(persp.fov - fov) > 1e-3) {
      persp.fov = fov;
      persp.updateProjectionMatrix();
    }
  });

  return null;
}
