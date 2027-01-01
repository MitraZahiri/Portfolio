/** The stick under the left thumb. */

export const REACH = 52; // pixels from the middle to the edge
const STILL = 0.16; // a thumb is never quite still

/** From how far the thumb is from where it came down to a way to walk. z: ahead. Never longer than 1. */
export function lean(dx, dy, reach = REACH) {
  const far = Math.hypot(dx, dy) / reach;
  if (far < STILL) return { x: 0, z: 0 };
  const pace = Math.min(1, (far - STILL) / (0.8 - STILL)); // full pace a little before the edge
  return { x: (dx / reach / far) * pace, z: (-dy / reach / far) * pace };
}

/** Where the knob is drawn: under the thumb, but never outside the ring. */
export function knob(dx, dy, reach = REACH) {
  const k = Math.min(1, reach / (Math.hypot(dx, dy) || 1));
  return { x: dx * k, y: dy * k };
}
