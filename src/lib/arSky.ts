import { Euler, Quaternion, Vector3 } from "three";

/**
 * "Point your phone at the sky": turns device-orientation readings into a camera
 * orientation for My Sky. That scene's frame has north = −Z, east = +X, up = +Y.
 */
export const arSky = {
  active: false,
  /** Latest target orientation (null until the first reading). */
  target: null as Quaternion | null,
};

const euler = new Euler();
const toCamera = new Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)); // −90° about X: look out of the back of the phone
const zAxis = new Vector3(0, 0, 1);
const screenTurn = new Quaternion();

type Reading = DeviceOrientationEvent & { webkitCompassHeading?: number };

/** W3C device orientation (alpha/beta/gamma, degrees) → camera quaternion in My Sky's frame. */
export function orientationToQuaternion(alpha: number, beta: number, gamma: number, screenAngle: number, out = new Quaternion()) {
  const d = Math.PI / 180;
  euler.set(beta * d, alpha * d, -gamma * d, "YXZ");
  out.setFromEuler(euler);
  out.multiply(toCamera);
  out.multiply(screenTurn.setFromAxisAngle(zAxis, -screenAngle * d));
  return out;
}

let sawAbsolute = false;

function onReading(e: Reading) {
  if (e.beta == null || e.gamma == null) return;
  // Android sends both kinds: once compass-referenced readings arrive, ignore the relative ones.
  if (e.type === "deviceorientationabsolute" || e.absolute) sawAbsolute = true;
  else if (sawAbsolute && e.webkitCompassHeading == null) return;
  // Compass north: iOS gives a true heading; elsewhere use an absolute alpha when available.
  const alpha = e.webkitCompassHeading != null ? 360 - e.webkitCompassHeading : (e.alpha ?? 0);
  const angle = screen.orientation?.angle ?? 0;
  arSky.target = orientationToQuaternion(alpha, e.beta, e.gamma, angle, arSky.target ?? new Quaternion());
}

export const arSupported = () => typeof window !== "undefined" && "DeviceOrientationEvent" in window && matchMedia("(pointer: coarse)").matches;

/** Starts listening (asks for permission on iPhone). Resolves false if refused or unavailable. */
export async function startArSky(): Promise<boolean> {
  const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
  if (DOE?.requestPermission) {
    try {
      if ((await DOE.requestPermission()) !== "granted") return false;
    } catch {
      return false;
    }
  }
  arSky.target = null;
  sawAbsolute = false;
  arSky.active = true;
  window.addEventListener("deviceorientationabsolute", onReading as EventListener);
  window.addEventListener("deviceorientation", onReading as EventListener);
  return true;
}

export function stopArSky() {
  arSky.active = false;
  arSky.target = null;
  window.removeEventListener("deviceorientationabsolute", onReading as EventListener);
  window.removeEventListener("deviceorientation", onReading as EventListener);
}

if (import.meta.env.DEV && typeof window !== "undefined") Object.assign(window, { __arSky: arSky });
