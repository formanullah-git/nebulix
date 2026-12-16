import { useEffect, type RefObject } from "react";
import { Vector3, type Object3D } from "three";

export interface RegisteredBody {
  object: Object3D;
  /** Visual radius in world units, used to frame the camera. */
  radius: number;
  /** Optional explicit camera distance when flying to this body. */
  framing?: number;
  /**
   * 0–1: how far the body is "motion blurred" (a moon circling too fast to
   * watch frame by frame). The camera then eases over to tracking its planet
   * instead of jittering with it.
   */
  blur?: () => number;
}

const registryObjects = new WeakSet<Object3D>();
/** Registered groups that merely carry other bodies (the travelling Solar System). */
const containers = new WeakSet<Object3D>();
export const markContainer = (o: Object3D) => void containers.add(o);
const isParentBody = (o: Object3D) => registryObjects.has(o) && !containers.has(o);
const parentPos = new Vector3();

/** World position of the registered body this one belongs to (a moon's planet), if any. */
export function parentPosition(entry: RegisteredBody, out: Vector3) {
  let p: Object3D | null = entry.object.parent;
  while (p && !isParentBody(p)) p = p.parent;
  return p ? p.getWorldPosition(out) : null;
}

/** Where the camera should aim for a body this frame. */
export function trackPoint(entry: RegisteredBody, out: Vector3) {
  entry.object.getWorldPosition(out);
  const b = entry.blur?.() ?? 0;
  if (b > 0) {
    // The nearest registered ancestor is the planet the moon belongs to.
    let p: Object3D | null = entry.object.parent;
    while (p && !isParentBody(p)) p = p.parent;
    if (p) out.lerp(p.getWorldPosition(parentPos), b);
  }
  return out;
}

/** Live map of selectable bodies → their scene objects (for the camera rig). */
export const registry = new Map<string, RegisteredBody>();

export function useRegisterBody(
  id: string,
  ref: RefObject<Object3D | null>,
  radius: number,
  framing?: number,
  blur?: () => number,
) {
  useEffect(() => {
    const object = ref.current;
    if (!object) return;
    registry.set(id, { object, radius, framing, blur });
    registryObjects.add(object);
    return () => {
      if (registry.get(id)?.object === object) registry.delete(id);
    };
  }, [id, ref, radius, framing, blur]);
}
