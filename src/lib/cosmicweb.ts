import { Color, Vector3 } from "three";
import { gaussian, mulberry32 } from "./rng";
import type { PointCloud } from "./galaxy";

export interface CosmicWebParams {
  seed: number;
  radius: number;
  nodes: number;
  /** Regions to keep empty (cosmic voids). */
  voids?: { center: Vector3; radius: number }[];
  quality?: number;
}

/**
 * Builds a cosmic-web-like point cloud: galaxy clusters (nodes) joined by
 * filaments, a sprinkling of field galaxies, and redshift colouring that
 * deepens toward the edge of the observable universe.
 */
export function generateCosmicWeb(p: CosmicWebParams): PointCloud {
  const rand = mulberry32(p.seed);
  const g = () => gaussian(rand);
  const qf = p.quality ?? 1;
  const R = p.radius;
  const voids = p.voids ?? [];
  const inVoid = (v: Vector3) => voids.some((vd) => v.distanceTo(vd.center) < vd.radius);

  // Nodes: home cluster at origin + random clusters in the ball.
  const nodes: { pos: Vector3; mass: number }[] = [{ pos: new Vector3(), mass: 2.2 }];
  while (nodes.length < p.nodes) {
    const v = new Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).multiplyScalar(R);
    if (v.length() > R || inVoid(v)) continue;
    nodes.push({ pos: v, mass: Math.min(3, 0.35 + Math.pow(rand(), 3) * 3) });
  }

  // Edges: connect each node to its 3 nearest neighbours.
  const edges = new Set<string>();
  const maxLen = R * 0.32;
  nodes.forEach((n, i) => {
    const near = nodes
      .map((m, j) => ({ j, d: j === i ? Infinity : n.pos.distanceToSquared(m.pos) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 3);
    near.forEach(({ j, d }) => {
      if (Math.sqrt(d) > maxLen) return;
      edges.add(i < j ? `${i}:${j}` : `${j}:${i}`);
    });
  });

  const pos: number[] = [];
  const col: number[] = [];
  const size: number[] = [];
  const warm = new Color("#ffd6a8");
  const cool = new Color("#a8c4ff");
  const redshift = new Color("#ff6a3d");
  const tmp = new Color();
  const v = new Vector3();

  const push = (x: number, y: number, z: number, base: Color, s: number, b: number) => {
    v.set(x, y, z);
    const f = Math.min(1, v.length() / R);
    // Distant light is redshifted and dimmer (and the early universe sparser).
    tmp.copy(base).lerp(redshift, Math.pow(f, 1.6) * 0.85);
    const fade = 1 - Math.pow(f, 4) * 0.6;
    pos.push(x, y, z);
    col.push(tmp.r * b * fade, tmp.g * b * fade, tmp.b * b * fade);
    size.push(s);
  };

  // Clusters
  for (const n of nodes) {
    const count = Math.floor((18 + n.mass * 50) * qf);
    const sigma = 0.6 + n.mass * 0.55;
    for (let k = 0; k < count; k++) {
      const r = Math.abs(g()) * sigma;
      const u = rand() * 2 - 1,
        th = rand() * Math.PI * 2,
        s = Math.sqrt(1 - u * u);
      const core = Math.exp(-r / sigma);
      push(
        n.pos.x + r * s * Math.cos(th),
        n.pos.y + r * u,
        n.pos.z + r * s * Math.sin(th),
        tmp.copy(warm).lerp(cool, rand() * 0.4).clone(),
        0.32 + rand() * 0.3,
        0.45 + core * 0.9,
      );
    }
  }

  // Filaments
  const a = new Vector3(),
    b = new Vector3(),
    dir = new Vector3(),
    side1 = new Vector3(),
    side2 = new Vector3();
  edges.forEach((key) => {
    const [i, j] = key.split(":").map(Number);
    a.copy(nodes[i].pos);
    b.copy(nodes[j].pos);
    const len = a.distanceTo(b);
    dir.subVectors(b, a).normalize();
    side1.set(dir.y, -dir.x, 0.3).cross(dir).normalize();
    side2.crossVectors(dir, side1).normalize();
    // A gentle bow keeps filaments from looking like ruler lines.
    const bow = new Vector3().addScaledVector(side1, g() * len * 0.12).addScaledVector(side2, g() * len * 0.12);
    const count = Math.floor(len * 5.5 * qf);
    for (let k = 0; k < count; k++) {
      const t = rand();
      const width = 0.35 + 0.55 * (1 - Math.sin(Math.PI * t)) + 0.25;
      const arc = Math.sin(Math.PI * t);
      const x = a.x + (b.x - a.x) * t + bow.x * arc + g() * width * side1.x + g() * width * side2.x;
      const y = a.y + (b.y - a.y) * t + bow.y * arc + g() * width * side1.y + g() * width * side2.y;
      const z = a.z + (b.z - a.z) * t + bow.z * arc + g() * width * side1.z + g() * width * side2.z;
      push(x, y, z, rand() < 0.6 ? cool : warm, 0.26 + rand() * 0.22, 0.32 + rand() * 0.35);
    }
  });

  // Field galaxies
  const field = Math.floor(14000 * qf);
  for (let k = 0; k < field; k++) {
    v.set(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).multiplyScalar(R);
    if (v.length() > R || inVoid(v)) continue;
    push(v.x, v.y, v.z, rand() < 0.5 ? cool : warm, 0.22 + rand() * 0.15, 0.12 + rand() * 0.18);
  }

  return {
    positions: new Float32Array(pos),
    colors: new Float32Array(col),
    sizes: new Float32Array(size),
  };
}
