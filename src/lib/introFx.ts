/**
 * Shared between the intro screen and the camera: how far the launch button has
 * been charged (0–1), and when the launch happened, so the 3D view can spin up
 * while you hold and "jump" (a brief field-of-view kick) when you let go.
 */
export const introFx = { charge: 0, launchedAt: -1, kickFrom: 45 };
