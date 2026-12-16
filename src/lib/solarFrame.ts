import { Vector3 } from "three";

/**
 * World-space position of the Sun. In the Solar System layer it stays at the
 * origin; in the "Solar System in Motion" layer the whole system is carried
 * around the galaxy, so lighting and eclipse code read the Sun from here
 * instead of assuming (0, 0, 0). Updated every frame by <Sun/>.
 */
export const SUN_WORLD = new Vector3();
