import { Color } from "three";
import { gaussian, mulberry32, type Rand } from "./rng";

export interface GalaxyColors {
  core: string;
  arm: string;
  disk: string;
  hii: string;
  dust: string;
}

export interface GalaxyParams {
  seed: number;
  count: number;
  radius: number;
  type: "spiral" | "irregular" | "elliptical";
  /** Spiral: number of arms. */
  arms?: number;
  /** Relative particle weight of each arm. */
  armWeights?: number[];
  /** Spiral pitch angle in degrees. */
  pitch?: number;
  /** Angular half-width of arms (radians). */
  armWidth?: number;
  /** Angle of arm 0 at its root. */
  armPhase?: number;
  /** Bar half-length as a fraction of radius (0 = no bar). */
  bar?: number;
  /** Fraction of particles in the central bulge. */
  bulge?: number;
  /** Disk scale height as a fraction of radius. */
  thickness?: number;
  /** Extra short, ragged arm segments (flocculent spirals). */
  flocculence?: number;
  /** Fraction of extra dark dust particles. */
  dust?: number;
  /** Elliptical axis ratios (y, z). */
  axes?: [number, number];
  /** A short arm segment through a point (e.g. the Orion Spur). */
  spur?: { x: number; z: number; angle: number; length: number; count: number };
  colors?: Partial<GalaxyColors>;
  brightness?: number;
  /** Particle size as a fraction of radius. */
  starSize?: number;
}

export interface PointCloud {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
}

export interface GalaxyData {
  stars: PointCloud;
  dust: PointCloud | null;
}

const DEFAULT_COLORS: GalaxyColors = {
  core: "#ffd7a0",
  arm: "#a9c6ff",
  disk: "#ffeedd",
  hii: "#ff6fa6",
  dust: "#1b120c",
};

class Builder {
  pos: number[] = [];
  col: number[] = [];
  size: number[] = [];
  push(x: number, y: number, z: number, c: Color, s: number, b = 1) {
    this.pos.push(x, y, z);
    this.col.push(c.r * b, c.g * b, c.b * b);
    this.size.push(s);
  }
  build(): PointCloud {
    return {
      positions: new Float32Array(this.pos),
      colors: new Float32Array(this.col),
      sizes: new Float32Array(this.size),
    };
  }
}

/** Polar angle of spiral arm `k` at radius `r` (logarithmic spiral). */
export function armAngle(p: GalaxyParams, k: number, r: number) {
  const arms = p.arms ?? 2;
  const r0 = Math.max(p.bar ?? 0, 0.08) * p.radius;
  const tanP = Math.tan(((p.pitch ?? 14) * Math.PI) / 180);
  return (p.armPhase ?? 0) + (k * Math.PI * 2) / arms + Math.log(Math.max(r, r0) / r0) / tanP;
}

export function armPoint(p: GalaxyParams, k: number, rFrac: number): [number, number, number] {
  const r = rFrac * p.radius;
  const th = armAngle(p, k, r);
  return [r * Math.cos(th), 0, r * Math.sin(th)];
}

function pickWeighted(rand: Rand, weights: number[]) {
  const total = weights.reduce((a, b) => a + b, 0);
  let x = rand() * total;
  for (let i = 0; i < weights.length; i++) {
    x -= weights[i];
    if (x <= 0) return i;
  }
  return weights.length - 1;
}

export function generateGalaxy(p: GalaxyParams): GalaxyData {
  const rand = mulberry32(p.seed);
  const g = () => gaussian(rand);
  const R = p.radius;
  const C = { ...DEFAULT_COLORS, ...p.colors };
  const core = new Color(C.core);
  const arm = new Color(C.arm);
  const disk = new Color(C.disk);
  const hii = new Color(C.hii);
  const dustColor = new Color(C.dust);
  const bright = p.brightness ?? 1;
  const stars = new Builder();
  const dust = new Builder();
  const tmp = new Color();
  const baseSize = R * (p.starSize ?? 0.011);

  if (p.type === "elliptical") {
    const [ay, az] = p.axes ?? [0.7, 0.85];
    for (let i = 0; i < p.count; i++) {
      // de Vaucouleurs-like concentration.
      const r = R * Math.pow(rand(), 2.2);
      const u = rand() * 2 - 1;
      const th = rand() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const f = r / R;
      tmp.copy(core).lerp(disk, Math.min(1, f * 1.4));
      stars.push(
        r * s * Math.cos(th),
        r * u * ay,
        r * s * Math.sin(th) * az,
        tmp,
        baseSize * (0.8 + rand() * 0.9),
        bright * (0.35 + 0.9 * (1 - f)),
      );
    }
    return { stars: stars.build(), dust: null };
  }

  if (p.type === "irregular") {
    const clumps = Array.from({ length: 7 + Math.floor(rand() * 6) }, () => {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * 0.55 * R;
      return { x: Math.cos(a) * d, z: Math.sin(a) * d * 0.7, s: (0.1 + rand() * 0.18) * R, w: 0.4 + rand() };
    });
    const barLen = (p.bar ?? 0) * R;
    for (let i = 0; i < p.count; i++) {
      const roll = rand();
      let x: number, z: number;
      if (barLen > 0 && roll < 0.28) {
        x = (rand() * 2 - 1) * barLen;
        z = g() * 0.08 * R;
      } else {
        const c = clumps[pickWeighted(rand, clumps.map((k) => k.w))];
        x = c.x + g() * c.s;
        z = c.z + g() * c.s;
      }
      const y = g() * (p.thickness ?? 0.06) * R;
      const young = rand();
      if (young < 0.07) {
        stars.push(x + g() * 0.02 * R, y, z + g() * 0.02 * R, hii, baseSize * 1.8, bright * 1.2);
      } else {
        tmp.copy(arm).lerp(disk, young * 0.7);
        stars.push(x, y, z, tmp, baseSize * (0.7 + rand() * 0.8), bright * (0.5 + rand() * 0.6));
      }
    }
    return { stars: stars.build(), dust: null };
  }

  // ── Spiral ────────────────────────────────────────────────────────────────
  const arms = p.arms ?? 2;
  const weights = p.armWeights ?? Array(arms).fill(1);
  const armWidth = p.armWidth ?? 0.22;
  const thick = p.thickness ?? 0.018;
  const bulgeFrac = p.bulge ?? 0.14;
  const barLen = (p.bar ?? 0) * R;
  const barAngle = p.armPhase ?? 0;
  const r0 = Math.max(p.bar ?? 0, 0.08) * R;
  const cb = Math.cos(barAngle),
    sb = Math.sin(barAngle);

  const nBulge = Math.floor(p.count * bulgeFrac);
  const nBar = barLen > 0 ? Math.floor(p.count * 0.07) : 0;
  const nDisk = Math.floor(p.count * 0.2);
  const nHiiClumps = Math.floor(p.count * 0.0016);
  const nSpur = p.spur?.count ?? 0;
  const nArms = Math.max(0, p.count - nBulge - nBar - nDisk - nHiiClumps * 24 - nSpur);

  const sampleArmRadius = () => {
    for (;;) {
      const r = r0 + -Math.log(1 - rand() * 0.985) * 0.3 * R;
      if (r < R * 1.08) return r;
    }
  };

  // Bulge
  for (let i = 0; i < nBulge; i++) {
    const s = 0.09 * R;
    const x = g() * s,
      y = g() * s * 0.6,
      z = g() * s;
    const f = Math.min(1, Math.hypot(x, y, z) / (0.25 * R));
    stars.push(x, y, z, core, baseSize * (1 + rand() * 0.8), bright * (0.8 - f * 0.4));
  }
  // Bar
  for (let i = 0; i < nBar; i++) {
    const t = rand() * 2 - 1;
    const lx = t * barLen;
    const lz = g() * 0.05 * R * (1 - Math.abs(t) * 0.4);
    const y = g() * 0.03 * R;
    stars.push(lx * cb - lz * sb, y, lx * sb + lz * cb, core, baseSize * 1.1, bright * 0.95);
  }
  // Smooth old disk
  for (let i = 0; i < nDisk; i++) {
    const r = Math.min(R * 1.1, -Math.log(1 - rand() * 0.99) * 0.3 * R);
    const th = rand() * Math.PI * 2;
    tmp.copy(disk).lerp(core, Math.max(0, 0.5 - r / R));
    stars.push(r * Math.cos(th), g() * thick * R * 1.4, r * Math.sin(th), tmp, baseSize, bright * 0.45);
  }
  // Arms
  for (let i = 0; i < nArms; i++) {
    const k = pickWeighted(rand, weights);
    const r = sampleArmRadius() + g() * 0.015 * R;
    const spread = armWidth * (0.55 + 0.9 * (r / R));
    const off = g() * spread;
    const th = armAngle(p, k, r) + off;
    const closeness = Math.exp(-((off / spread) ** 2) * 1.6);
    const floc = p.flocculence ? (rand() < p.flocculence ? g() * 0.5 : 0) : 0;
    const y = g() * thick * R * (1.25 - 0.6 * (r / R));
    tmp.copy(disk).lerp(arm, closeness * (0.55 + 0.45 * weights[k]));
    stars.push(
      r * Math.cos(th + floc),
      y,
      r * Math.sin(th + floc),
      tmp,
      baseSize * (0.65 + rand() * 0.8),
      bright * (0.45 + 0.75 * closeness),
    );
  }
  // Star-forming regions (pink HII clumps strung along the arms)
  for (let c = 0; c < nHiiClumps; c++) {
    const k = pickWeighted(rand, weights);
    const r = sampleArmRadius();
    if (r < 0.2 * R) continue;
    const th = armAngle(p, k, r) + g() * armWidth * 0.35;
    const cx = r * Math.cos(th),
      cz = r * Math.sin(th);
    for (let j = 0; j < 24; j++) {
      const blue = j % 3 === 0;
      stars.push(
        cx + g() * 0.012 * R,
        g() * thick * R * 0.4,
        cz + g() * 0.012 * R,
        blue ? arm : hii,
        baseSize * (blue ? 1.1 : 1.9),
        bright * (blue ? 1.1 : 0.9),
      );
    }
  }
  // Optional spur (e.g. Orion Arm through the Sun)
  if (p.spur) {
    const { x, z, angle, length, count } = p.spur;
    const ca = Math.cos(angle),
      sa = Math.sin(angle);
    for (let i = 0; i < count; i++) {
      const t = (rand() * 2 - 1) * length;
      const w = g() * 0.03 * R;
      const closeness = Math.exp(-((w / (0.03 * R)) ** 2));
      tmp.copy(disk).lerp(arm, closeness * 0.8);
      stars.push(x + t * ca - w * sa, g() * thick * R, z + t * sa + w * ca, tmp, baseSize * 0.9, bright * 0.45);
    }
  }
  // Dust lanes hugging the inner edge of each arm
  const nDust = Math.floor(p.count * (p.dust ?? 0));
  for (let i = 0; i < nDust; i++) {
    const k = pickWeighted(rand, weights);
    const r = sampleArmRadius();
    if (r < 0.14 * R) continue;
    const th = armAngle(p, k, r) - armWidth * 0.45 + g() * armWidth * 0.3;
    dust.push(
      r * Math.cos(th),
      g() * thick * R * 0.45,
      r * Math.sin(th),
      dustColor,
      R * 0.03 * (0.6 + rand()),
      1,
    );
  }

  return { stars: stars.build(), dust: nDust > 0 ? dust.build() : null };
}
