/**
 * What stands where in the grey room, as plain numbers on the floor. Nothing here
 * knows about three.js, so the tests can walk through the same room.
 * The models are in tools/blender/factory.py and must agree with this.
 */
export const BOUNDS = { minX: -10, maxX: 10, minZ: -9, maxZ: 9 };
export const RADIUS = 0.34;
export const TALL = 1.8;
export const DUCKED = 1.15;
const MX = 0;
const MZ = -1.5;

/** The seven glass tubes of the machine, in an arc: angle, x and z. */
export const TUBES = Array.from({ length: 7 }, (_, i) => {
  const a = (i - 3) * 0.21;
  return { a, x: MX + Math.sin(a) * 1.62, z: MZ + Math.cos(a) * 1.62 };
});

/**
 * hw, hd: half the width and depth. height: how high the camera meets it.
 * gap: it hangs this high above the floor, so someone lower can pass.
 */
const box = (x, z, hw, hd, height = 0, more = {}) => ({ x, z, hw, hd, height, ...more });

export const BOXES = [
  // the steel columns along the walls
  ...[-6, -2, 2, 6].flatMap((x) => [box(x, -8.84, 0.2, 0.18, 6), box(x, 8.84, 0.2, 0.18, 6)]),
  ...[-6, 0.4, 6.6].flatMap((z) => [box(-9.84, z, 0.18, 0.2, 6), box(9.84, z, 0.18, 0.2, 6)]),
  box(MX, MZ, 1.72, 1.72), // the machine
  box(2.35, 0.35, 0.25, 0.25), // the lever
  box(-8.4, -7.5, 0.82, 0.82, 5), // cyclone
  box(-9, 1.6, 0.42, 0.42, 1.1), box(-9.05, 2.7, 0.42, 0.42, 1.1), box(-8.1, 2.25, 0.42, 0.42, 1.1), // drums
  box(-8.7, 5.4, 0.72, 0.5, 1.2), box(-8.6, 7.4, 0.72, 0.5, 0.8), box(-6.7, 8, 0.7, 0.48, 0.65), box(4.2, -8, 0.7, 0.5, 0.8), // sacks
  box(-5, -8.05, 1.72, 0.5, 1.02), box(-4.9, -6.9, 0.2, 0.2), // bench and stool
  box(9.55, 1.9, 0.27, 1.72, 2.5), box(9.75, -3.3, 0.24, 0.48), box(-9.6, -1.9, 0.25, 1.35), box(9.4, 5, 0.12, 0.8),
  // red: fallen pipes around the valve
  box(-7.4, -2.9, 0.1, 2.35, 0, { gap: 1.24 }), box(-8.7, -5.25, 1.3, 0.1, 0, { gap: 1.24 }), box(-8.7, -0.55, 1.3, 0.1, 0, { gap: 1.24 }),
  // orange: the drying oven, open on the left
  box(5.7, 7.09, 2.4, 0.06, 1.36), box(5.7, 8.51, 2.4, 0.06, 1.36), box(8.05, 7.8, 0.06, 0.7, 1.36),
  box(5.7, 7.8, 2.4, 0.65, 0.05, { gap: 1.3 }),
  // indigo: the store
  box(-4.75, 6.55, 0.35, 0.06, 2.5), box(-2.85, 6.55, 0.35, 0.06, 2.5), box(-5.05, 7.7, 0.06, 1.2, 2.5), box(-2.55, 7.7, 0.06, 1.2, 2.5),
  // violet: the steam pipes
  box(0.45, -7.1, 2.85, 0.3, 1.3), box(3.3, -8.05, 0.3, 0.95, 1.3),
];

/** The shutter of the store. Its gap changes all the time. */
export const SHUTTER = box(-3.8, 6.55, 0.6, 0.08, 0, { gap: 0 });
export const CART = { ...box(4.6, 5, 0.8, 0.8, 1.3), min: 4.6, max: 8.4 };

/** Where a loose colour floats: x, height, z. */
export const EXITS = {
  red: [-8.4, 1, -3], orange: [7.3, 0.62, 7.8], yellow: [4.6, 1, 5], green: [-1, 0.9, -5.3],
  blue: [6.6, 1, -4.2], indigo: [-3.8, 0.9, 7.9], violet: [2.6, 0.8, -8.05],
};

/** The green one runs around the hall along these points. */
export const TRACK = [[5.6, -6.6], [5.2, -2], [4.9, 2.6], [1, 3.6], [-4, 3.6], [-5.8, 0], [-5.6, -5.2], [-1, -5.3], [3.5, -5.6]];
/** It starts at this one, behind the machine. */
export const HIDES = 7;

/**
 * Steam in the passage of the violet. on / off in seconds; `over` means it
 * never stops, but someone who ducks goes under it.
 */
export const JETS = [
  { x: -1.65, half: 0.7, on: 1.5, off: 0.62, shift: 0 },
  { x: -0.05, half: 0.7, on: 1.5, off: 0.62, shift: 1.2 },
  { x: 1.35, half: 0.35, over: 1.3 },
];
