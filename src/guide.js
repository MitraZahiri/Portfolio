/** Pofi shows a way: always a little ahead, never out of sight, and patient. */
import { open } from './lead.js';

const FAR = 14; // points of 30 cm that Pofi runs ahead at most
const NEAR = 3;
const SLIM = 0.13;
const BODY = 0.335; // the visitor must be able to walk straight to where Pofi waits

/**
 * way: the points from the visitor to the goal. Returns the one where Pofi should wait:
 * as far ahead as the visitor can walk in a straight line, so nobody is led into a hedge.
 */
export function waitAt(way, me, boxes, bounds) {
  if (!way.length) return null;
  let i = Math.min(NEAR, way.length - 1);
  while (i < Math.min(FAR, way.length - 1) && open(me, way[i + 1], boxes, bounds, BODY)) i++;
  return way[i];
}

/** The next point for Pofi, who is at `at` and wants to be at `goal`. from(p): the way from a place to the end. */
export function nextStep(at, goal, from, boxes, bounds) {
  if (open(at, goal, boxes, bounds, SLIM)) return { ...goal, last: true };
  const seen = (p) => open(at, p, boxes, bounds, SLIM);
  // Too far ahead: back along the way that leads from there to here
  const back = from(goal).findIndex((p, i) => i > 0 && seen(p));
  const mine = from(at);
  if (back > 0 && from(goal).length > mine.length) return { ...from(goal)[back], last: false };
  let i = 1;
  while (i < Math.min(8, mine.length - 1) && seen(mine[i + 1])) i++;
  return mine[i] ? { ...mine[i], last: false } : null;
}

/** A way given by its corners, as points every 30 cm; from(p) is what is left of it. */
export function createTrack(corners) {
  const points = [];
  for (let k = 0; k < corners.length - 1; k++) {
    const [[ax, az], [bx, bz]] = [corners[k], corners[k + 1]];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.3));
    for (let i = 0; i < n; i++) points.push({ x: ax + ((bx - ax) * i) / n, z: az + ((bz - az) * i) / n });
  }
  points.push({ x: corners.at(-1)[0], z: corners.at(-1)[1] });
  return {
    from(p) {
      let best = 0;
      points.forEach((q, i) => { if (Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(points[best].x - p.x, points[best].z - p.z) - 1e-6) best = i; });
      return points.slice(best);
    },
  };
}
