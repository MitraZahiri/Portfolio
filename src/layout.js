import DOWN from './cellar.json' with { type: 'json' };
import PLAN from './garden.json' with { type: 'json' };
import GREAT_HALL from './works.json' with { type: 'json' };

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
  box(9.05, 7.8, 0.45, 0.45), // the easel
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

/** The back garden behind the factory; tools/blender/garden.py reads the same file. */
export const GARDEN = PLAN.bounds;
export const WAY = PLAN.way; // the opening in the garden wall
/** The maze between its walls; tools/maze.mjs draws it. */
export const HEDGES = PLAN.hedges.map((h) => box(...h, PLAN.tall));
export const CAGES = PLAN.cages.map(([x, z]) => ({ x, z }));
/** How far anybody can go once they are out of the gate: to the wall around the yard. */
export const YARD = { minX: -42, maxX: 61, minZ: -44, maxZ: 57 };
/** The small room behind the great hall lies a little further out. */
export const ALOFT = { ...YARD, maxX: 69 };
export const indoors = ({ x, z }) => Math.abs(x) < 10 && Math.abs(z) < 9.3;
export const inGarden = ({ x, z }) => x > GARDEN.minX && x < GARDEN.maxX && z > GARDEN.minZ && z < GARDEN.maxZ;
/** Half the way through the front gate. */
export const GATEWAY = 1.75;
const span = (x0, x1, z0, z1, height, more) => box((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, height, more);
const { minX: GX0, maxX: GX1, minZ: GZ0, maxZ: GZ1 } = GARDEN;
/** The factory from outside, wall by wall, so that the paint room inside stays free. */
const HOUSE = [
  span(-11.8, -10, -20.7, 9.7, 7), span(10, 10.8, 3, 9.7, 7), span(-11.8, 26.2, -20.9, -9, 7), span(10, 26.2, -20.7, 3.1, 7), // the paint house and the low wing
  span(-11.8, -GATEWAY, 9, 9.7, 7), span(GATEWAY, 10.8, 9, 9.7, 7), span(-GATEWAY, GATEWAY, 9, 9.7, 2.6, { gap: 4.1 }),
  span(25.9, 44.1, -14.1, 20.1, 12), // the great hall
];
const STACKS = [[13.6, -15.5], [19.4, -16], [25.2, -16.5]].map(([x, z]) => box(x, z, 1.2, 1.2, 27));
export const OUTSIDE = [
  ...HOUSE, ...STACKS,
  ...[[-11.3, 9.5], [10.5, 9.5], [-11.3, -20]].map(([x, z]) => box(x, z, 0.65, 0.65, 7.6)),
  ...[[26, 19.9], [44, 19.9], [26, -13.9], [44, -13.9]].map(([x, z]) => box(x, z, 0.9, 0.9, 11)),
  box(-3.4, 12.7, 0.75, 0.75, 0.9), box(3.4, 14.2, 0.5, 0.4), box(2.9, 17.2, 0.6, 0.6), box(6.2, 17.6, 0.75, 0.75),
  box(-6.6, 12.6, 0.65, 0.55), box(-8.4, 12.9, 0.65, 0.55), box(-15.5, 4.1, 0.6, 0.65, 0.9), box(-16.4, 6.2, 0.45, 0.35), box(-15.8, 9.6, 0.8, 0.8), box(-15, 0.6, 0.6, 0.6),
  box(20.4, 6.2, 0.7, 0.6), box(19, 9.5, 0.7, 0.8, 0.9), box(22, 9.7, 0.7, 0.45, 0.9),
  box(-20, 22, 0.2, 0.2, 8), box(-36, 36, 0.2, 0.2, 8),
  ...PLAN.bushes.map(([x, z, r]) => box(x, z, r * 0.7, r * 0.7)),
  ...PLAN.trees.map(([x, z, tall]) => box(x, z, 0.05 * tall, 0.05 * tall, 3)),
  // the garden: its walls, with the way in
  span(GX0 - 0.5, GX0, GZ0 - 0.4, WAY.z - WAY.hw, 3.2),
  span(GX0 - 0.5, GX0, WAY.z + WAY.hw, GZ1 + 0.6, 3.2),
  span(GX1, GX1 + 0.4, GZ0 - 0.4, GZ1 + 0.4, 3.2),
  span(GX0 - 0.4, GX1 + 0.4, GZ0 - 0.4, GZ0, 3.2),
  ...[-1, 1].map((s) => box(GX0 - 0.95, WAY.z + s * (WAY.hw + 0.35), 0.5, 0.2)), // its leaves stand open
  ...HEDGES,
  ...PLAN.beds.map((b) => box(...b)),
  box(...PLAN.greenhouse),
  ...CAGES.map(({ x, z }) => box(x, z, ...PLAN.cage)),
];

/** The basement under the paint house, down a stair behind a small door in the garden. */
export const CELLAR = DOWN;
const { hall: HALL, stair: STAIR } = DOWN;
const [SX0, SX1] = [STAIR.x - STAIR.hw, STAIR.x + STAIR.hw];
const JAMBS = [span(SX0 - 0.1, STAIR.x - STAIR.door, -20.95, STAIR.wall, 7), span(STAIR.x + STAIR.door, SX1 + 0.1, -20.95, STAIR.wall, 7)];
const BACK_WALL = HOUSE[2];
/** Outside once the small door is open: the way down is cut out of the back wall. */
export const OPENED = [
  ...OUTSIDE.filter((b) => b !== BACK_WALL), ...JAMBS,
  span(-11.8, SX0, -20.9, -9, 7), span(SX1, 26.2, -20.9, -9, 7), span(SX0, SX1, STAIR.foot, -9, 7),
];
/** The lift: into it from the basement towards +x, and out of it above on the other side. */
export const LIFT = DOWN.lift;
const { x0: LX0, x1: LX1, z: LZ, hw: LHW, side: LS, wall: LT } = LIFT;
const LOW_DOOR = span(HALL.maxX, LX0, LZ - LHW, LZ + LHW, 3);
const HIGH_DOOR = span(LX1, LX1 + LT, LZ - LHW, LZ + LHW, 3);
const SHAFT = [span(HALL.maxX, LX1 + LT, LZ - LS - 1, LZ - LS), span(HALL.maxX, LX1 + LT, LZ + LS, LZ + LS + 1)];
const posts = (x0, x1) => [span(x0, x1, LZ - LS - 0.1, LZ - LHW), span(x0, x1, LZ + LHW, LZ + LS + 0.1)];
/** Inside the cabin, or in one of its doors. */
export const inLift = ({ x, z }) => x > LX0 - 0.1 && x < LX1 + 0.1 && Math.abs(z - LZ) < LS;
/** Where the lift can be entered, below. */
export const LANDING = { x: HALL.maxX - 0.75, z: LZ };
const EAST = span(HALL.maxX, 9, STAIR.foot - 1, HALL.maxZ + 1);
/** Down there: its own walls and machines, and the garden for whoever looks back. */
export const BELOW = [
  ...OUTSIDE.filter((b) => b.z - b.hd < -20.95), ...JAMBS,
  span(-12, HALL.minX, STAIR.foot - 1, HALL.maxZ + 1), EAST, span(-12, 9, HALL.maxZ, HALL.maxZ + 1),
  span(-12, SX0, -20.9, STAIR.foot), span(SX1, 9, -20.9, STAIR.foot),
  ...DOWN.boxes.map((b) => box(...b)),
];
/** The same with the lift standing open. */
export const BOARDING = [
  ...BELOW.filter((b) => b !== EAST), ...SHAFT, ...posts(HALL.maxX, LX0), HIGH_DOOR,
  span(HALL.maxX, 9, STAIR.foot - 1, LZ - LS), span(HALL.maxX, 9, LZ + LS, HALL.maxZ + 1),
];
/** While it moves nobody gets out. */
export const RIDING = [...SHAFT, ...posts(HALL.maxX, LX0), ...posts(LX1, LX1 + LT), LOW_DOOR, HIGH_DOOR];
/** The great hall above, with the line that carries the cloth. */
export const WORKS = GREAT_HALL;
const { hall: GREAT } = WORKS;
const { door: GATE, den: DEN } = WORKS;
const OUT = GREAT.maxX;
const LEAF = span(OUT, DEN.minX, GATE.z - GATE.hw, GATE.z + GATE.hw, 3);
/** With its door open: into the small room, and no further. */
export const ABOVE_OPEN = [
  ...SHAFT, ...posts(HALL.maxX, LX0), ...posts(LX1, LX1 + LT), LOW_DOOR,
  span(GREAT.minX - 1, GREAT.minX, GREAT.minZ - 1, LZ - LS), span(GREAT.minX - 1, GREAT.minX, LZ + LS, GREAT.maxZ + 1),
  span(OUT, DEN.minX, GREAT.minZ - 1, GATE.z - GATE.hw), span(OUT, DEN.minX, GATE.z + GATE.hw, GREAT.maxZ + 1),
  span(DEN.maxX, DEN.maxX + 1, DEN.minZ - 1, DEN.maxZ + 1), span(DEN.minX, DEN.maxX, DEN.minZ - 1, DEN.minZ), span(DEN.minX, DEN.maxX, DEN.maxZ, DEN.maxZ + 1),
  span(GREAT.minX - 1, GREAT.maxX + 1, GREAT.minZ - 1, GREAT.minZ), span(GREAT.minX - 1, GREAT.maxX + 1, GREAT.maxZ, GREAT.maxZ + 1),
  ...WORKS.boxes.map((b) => box(...b)),
  ...WORKS.columns.x.flatMap((x) => WORKS.columns.z.map((z) => box(x, z, 0.17, 0.17))),
];
export const ABOVE = [...ABOVE_OPEN, LEAF];
/** On the stair, or behind the small door. */
export const onStair = ({ x, z }) => x > SX0 - 0.05 && x < SX1 + 0.05 && z > -21 && z < STAIR.foot;
/** How high the ground is. below: whoever stands there has gone down the stair. */
export function ground(at, below) {
  if (!below && !onStair(at)) return 0;
  return DOWN.floor * Math.min(1, Math.max(0, (at.z - STAIR.top) / (STAIR.foot - STAIR.top)));
}

/** The doors that are still locked: where to stand, and which way they face. */
export const DOORS = [
  { x: 10.8, z: 6.5, face: Math.PI / 2 }, { x: 16.2, z: 3.2, face: 0 }, { x: 35, z: 20.2, face: 0 }, { x: 25.8, z: 17, face: -Math.PI / 2 }, { x: 44.2, z: 0, face: Math.PI / 2 },
];

const SHADES = [[-11.4, 10.6, -20.9, 9.6], [10.6, 26, -20.9, 3], [26, 44, -14, 20]];
/** True if the factory stands between two places. */
export const behindHouse = (a, b) => SHADES.some((house) => crosses(a, b, house));

function crosses(a, b, [x0, x1, z0, z1]) {
  let [near, far] = [0, 1];
  for (const [from, to, lo, hi] of [[a.x, b.x, x0, x1], [a.z, b.z, z0, z1]]) {
    const d = to - from;
    if (Math.abs(d) < 1e-9) { if (from < lo || from > hi) return false; continue; }
    const [t0, t1] = [(lo - from) / d, (hi - from) / d].sort((x, y) => x - y);
    near = Math.max(near, t0);
    far = Math.min(far, t1);
  }
  return near < far;
}
