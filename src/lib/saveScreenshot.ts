import { captureView } from "./screenshot";
import { shareImage } from "./shareCard";

/** Capture the current 3D view and hand it to the share sheet or a download. */
export async function saveScreenshot(title: string) {
  const blob = await captureView();
  if (!blob) return false;
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  await shareImage(blob, title, `nebulix-${stamp}.png`);
  return true;
}
