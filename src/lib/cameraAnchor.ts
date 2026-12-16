import type { Object3D } from "three";

/**
 * Objects that sit at the camera (sky spheres). They are moved after the camera
 * rig has placed the camera for the frame, so they never lag a frame behind it.
 */
export const cameraAnchors = new Set<Object3D>();
