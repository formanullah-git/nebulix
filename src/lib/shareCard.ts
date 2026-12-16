import { hostDownloads } from "./embed";
import { mulberry32 } from "./rng";

export interface ShareCardText {
  title: string;
  rows: { name: string; size: string; here?: boolean }[];
  footer: string;
  tagline: string;
}

const W = 1080;
const H = 1350;

function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number) {
  let cx = x;
  for (const ch of text) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draws the "cosmic address" as a 1080×1350 image for sharing (4:5, fits feeds). */
export async function drawShareCard(text: ShareCardText): Promise<Blob> {
  const display = '"Inter", sans-serif';
  const body = '"Inter", sans-serif';
  const mono = '"JetBrains Mono", monospace';
  await Promise.all(
    [`500 40px ${display}`, `400 30px ${body}`, `400 28px ${mono}`, `500 34px "Inter"`].map((f) => document.fonts.load(f).catch(() => null)),
  );

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Deep space with a soft warm glow and a fixed scatter of stars.
  ctx.fillStyle = "#02030a";
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(820, 260, 0, 820, 260, 700);
  glow.addColorStop(0, "rgba(255,179,92,0.22)");
  glow.addColorStop(0.4, "rgba(143,184,255,0.07)");
  glow.addColorStop(1, "rgba(2,3,10,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  const rand = mulberry32(2026);
  for (let i = 0; i < 320; i++) {
    const r = rand() ** 3 * 2.2 + 0.4;
    ctx.fillStyle = `rgba(230,236,255,${0.15 + rand() * 0.6})`;
    ctx.beginPath();
    ctx.arc(rand() * W, rand() * H, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wordmark.
  ctx.fillStyle = "#eef1ff";
  ctx.font = '500 34px "Inter", sans-serif';
  ctx.textBaseline = "alphabetic";
  spaced(ctx, "NEBULIX", 96, 130, 14);
  ctx.fillStyle = "#ffb35c";
  ctx.beginPath();
  ctx.arc(80, 118, 6, 0, Math.PI * 2);
  ctx.fill();

  // Title.
  ctx.fillStyle = "#ffffff";
  ctx.font = `500 64px ${display}`;
  wrap(ctx, text.title, 880).forEach((l, i) => ctx.fillText(l, 96, 250 + i * 76));

  // The address: a timeline from you outward.
  const top = 400;
  const step = 88;
  const x = 120;
  const line = ctx.createLinearGradient(0, top, 0, top + step * (text.rows.length - 1));
  line.addColorStop(0, "#ffb35c");
  line.addColorStop(0.25, "rgba(255,255,255,0.22)");
  line.addColorStop(1, "rgba(255,255,255,0.08)");
  ctx.fillStyle = line;
  ctx.fillRect(x - 1, top, 2, step * (text.rows.length - 1));
  text.rows.forEach((row, i) => {
    const y = top + i * step;
    ctx.fillStyle = row.here ? "#ffb35c" : "rgba(185,193,224,0.7)";
    ctx.beginPath();
    ctx.arc(x, y, row.here ? 9 : 6, 0, Math.PI * 2);
    ctx.fill();
    if (row.here) {
      ctx.strokeStyle = "rgba(255,179,92,0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#eef1ff";
    ctx.font = `400 40px ${display}`;
    ctx.textAlign = "left";
    ctx.fillText(row.name, x + 42, y + 14);
    ctx.textAlign = "right";
    ctx.fillStyle = row.here ? "#ffb35c" : "#7a84a8";
    ctx.font = `400 28px ${mono}`;
    ctx.fillText(row.size, W - 96, y + 12);
    ctx.textAlign = "left";
  });

  // Footer: the live number at the moment of sharing, and the tagline.
  ctx.fillStyle = "#b9c1e0";
  ctx.font = `400 31px ${body}`;
  wrap(ctx, text.footer, 880).forEach((l, i) => ctx.fillText(l, 96, 1150 + i * 44));
  ctx.fillStyle = "#4a5275";
  ctx.font = `400 24px ${body}`;
  ctx.fillText(text.tagline, 96, H - 60);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png"));
}

/** Opens the phone's share sheet with the image, or downloads it where sharing files isn't supported. */
export async function shareImage(blob: Blob, title: string, filename = "nebulix-cosmic-address.png") {
  // Inside the Claude viewer, its own save (the share sheet in the iPhone app) is the way out.
  const host = await hostDownloads();
  if (host) {
    try {
      await host.save({ filename, data: blob });
      return "shared";
    } catch (e) {
      if ((e as { code?: string }).code === "declined") return "cancelled";
    }
  }
  const file = new File([blob], filename, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "cancelled";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "downloaded";
}
