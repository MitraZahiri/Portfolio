/** The ways through the garden, as plain numbers: how far it is on foot, and which way to go. */
import { GARDEN, inGarden, OUTSIDE, WAY } from './layout.js';

const STEP = 0.3;
const SLIM = 0.3; // half the width of whoever walks here
const NEXT = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
const [X0, Z0] = [GARDEN.minX - 1.8, GARDEN.minZ];
const [W, H] = [Math.ceil((GARDEN.maxX - X0) / STEP), Math.ceil((GARDEN.maxZ - Z0) / STEP)];
const place = (i) => ({ x: X0 + ((i % W) + 0.5) * STEP, z: Z0 + (Math.floor(i / W) + 0.5) * STEP });
const MOUTH = { x: GARDEN.minX - 1, z: WAY.z };
/** A metre between the hedges counts for less than one in the yard, or the voice would be lost in there. */
const INDEED = 0.6;

/** goal: a cage, or the small door. slim: how far the ways keep from the hedges. The ways to it from everywhere in the garden. */
export function createWays(goal, slim = SLIM) {
  const near = OUTSIDE.filter((b) => b.gap === undefined && Math.abs(b.x - 2) < 40 && b.z < -18);
  const free = new Uint8Array(W * H);
  const far = new Float64Array(W * H).fill(Infinity);
  for (let i = 0; i < W * H; i++) {
    const { x, z } = place(i);
    const inside = x > X0 + slim && x < GARDEN.maxX - slim && z > GARDEN.minZ + slim && z < GARDEN.maxZ - slim;
    free[i] = inside && !near.some((b) => Math.abs(x - b.x) < b.hw + slim && Math.abs(z - b.z) < b.hd + slim) ? 1 : 0;
  }
  // From the goal outwards, always the nearest place first
  const rings = [];
  const put = (i, d) => { if (d < far[i]) { far[i] = d; (rings[Math.floor(d / 0.15)] ??= []).push(i); } };
  for (let i = 0; i < W * H; i++) {
    const { x, z } = place(i);
    const d = Math.hypot(x - goal.x, z - goal.z);
    if (free[i] && d < 1.35) put(i, d);
  }
  for (let r = 0; r < rings.length; r++) {
    for (let k = 0; k < (rings[r]?.length ?? 0); k++) {
      const i = rings[r][k];
      if (Math.floor(far[i] / 0.15) < r) continue;
      for (const [dx, dz, cost] of NEXT) {
        const j = i + dx + dz * W;
        if (free[j] && (!dx || !dz || (free[i + dx] && free[i + dz * W]))) put(j, far[i] + cost * STEP);
      }
    }
  }
  const nearest = (p) => {
    const [c, r] = [Math.floor((p.x - X0) / STEP), Math.floor((p.z - Z0) / STEP)];
    let best = -1;
    let least = Infinity;
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
      if (c + a < 0 || r + b < 0 || c + a >= W || r + b >= H) continue;
      const i = c + a + (r + b) * W;
      const q = place(i);
      const d = far[i] + Math.hypot(q.x - p.x, q.z - p.z);
      if (d < least) { least = d; best = i; }
    }
    return { i: best, d: least };
  };
  const { d: whole } = nearest(MOUTH);

  return {
    /** Metres to walk, for somebody in the garden. */
    walk: (p) => nearest(p).d,
    /** How far it feels: it falls with every step on the right way, in the yard and between the hedges. */
    feel(p) {
      if (inGarden(p) || (Math.abs(p.z - WAY.z) < WAY.hw && Math.abs(p.x - MOUTH.x) < 1)) return nearest(p).d * INDEED;
      return Math.hypot(p.x - MOUTH.x, p.z - MOUTH.z) + whole * INDEED;
    },
    /** The way from a place to the goal, a point every 30 cm. */
    from(p) {
      const list = [];
      for (let { i } = nearest(p); i >= 0 && list.length < 900;) {
        list.push(place(i));
        let to = -1;
        for (const [dx, dz] of NEXT) {
          const j = i + dx + dz * W;
          if (free[j] && far[j] < far[to < 0 ? i : to] && (!dx || !dz || (free[i + dx] && free[i + dz * W]))) to = j;
        }
        i = to;
      }
      return list;
    },
  };
}
