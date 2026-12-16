import { addAfterEffect } from "@react-three/fiber";

let canvas: HTMLCanvasElement | null = null;
let pending: ((b: Blob | null) => void) | null = null;

/** Called once by the canvas so screenshots know what to read. */
export function bindScreenshotCanvas(c: HTMLCanvasElement) {
  canvas = c;
}

// Read the drawing buffer right after a frame is drawn: the only moment it is guaranteed to hold the image.
addAfterEffect(() => {
  if (!pending || !canvas) return;
  const done = pending;
  pending = null;
  const w = canvas.width;
  const h = canvas.height;
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const ctx = out.getContext("2d");
  if (!ctx) return done(null);
  ctx.drawImage(canvas, 0, 0);
  // A small, quiet credit in the corner.
  const s = Math.max(12, Math.round(h * 0.018));
  ctx.font = `600 ${s}px Inter, sans-serif`;
  ctx.fillStyle = "rgba(245,245,247,0.75)";
  ctx.textBaseline = "bottom";
  const text = "N E B U L I X";
  ctx.fillText(text, s * 1.4, h - s * 1.2);
  out.toBlob((b) => done(b), "image/png");
});

/** Captures the 3D view (without the interface) as a PNG. */
export function captureView(): Promise<Blob | null> {
  return new Promise((resolve) => {
    pending = resolve;
    // Resolve with nothing if no frame is drawn soon (e.g. the tab is hidden).
    window.setTimeout(() => {
      if (pending === resolve) {
        pending = null;
        resolve(null);
      }
    }, 3000);
  });
}
