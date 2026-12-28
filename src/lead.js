/** Where a small dog wants to be: beside whoever it walks with, and always a little in front. */

const SIZE = 0.17;
export const SMALL = 0.5; // how tall Pofi is, for whatever can be crept under
const AHEAD = 1.25;
const ASIDE = 0.72;

/** True if nothing stands on the straight line between two places. */
export function open(a, b, boxes, bounds, radius = SIZE) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.12));
  if (b.x < bounds.minX + radius || b.x > bounds.maxX - radius || b.z < bounds.minZ + radius || b.z > bounds.maxZ - radius) return false;
  for (const box of boxes) {
    if (SMALL < box.gap) continue;
    const [w, d] = [box.hw + radius, box.hd + radius];
    if (Math.min(a.x, b.x) > box.x + w || Math.max(a.x, b.x) < box.x - w || Math.min(a.z, b.z) > box.z + d || Math.max(a.z, b.z) < box.z - d) continue;
    for (let i = 1; i <= steps; i++) {
      const k = i / steps;
      if (Math.abs(a.x + (b.x - a.x) * k - box.x) < w && Math.abs(a.z + (b.z - a.z) * k - box.z) < d) return false;
    }
  }
  return true;
}

/**
 * me: x, z. heading: which way the visitor faces (rotation.y). side: 1 or -1, where Pofi is now.
 * The best free place is in front on the same side, then on the other, then straight ahead, then nearer.
 */
export function placeAhead(me, heading, side, boxes, bounds) {
  const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
  for (const [ahead, aside, s] of [
    [AHEAD, ASIDE, side], [AHEAD, ASIDE, -side], [AHEAD, 0.42, side], [AHEAD, 0.42, -side],
    [0.7, ASIDE, side], [0.7, ASIDE, -side], [0.25, ASIDE, side], [0.25, ASIDE, -side],
  ]) {
    const spot = { x: me.x + sin * ahead + cos * aside * s, z: me.z + cos * ahead - sin * aside * s, side: s };
    if (open(me, spot, boxes, bounds)) return spot;
  }
  return null; // no room in front: wait where the visitor stands
}
