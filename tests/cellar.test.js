import test from 'node:test';
import assert from 'node:assert/strict';
import { ABOVE, ABOVE_OPEN, ALOFT, BELOW, BOARDING, CELLAR, ground, inLift, LIFT, onStair, OPENED, OUTSIDE, RADIUS, RIDING, TALL, WORKS, YARD } from '../src/layout.js';
import { move } from '../src/motion.js';

/** Everywhere somebody on foot can get to. */
function reach(from, boxes, bounds = YARD) {
  const step = 0.2;
  const start = [Math.round(from.x / step), Math.round(from.z / step)];
  const seen = new Set([start.join()]);
  const queue = [start];
  while (queue.length) {
    const [i, k] = queue.pop();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${i + a},${k + b}`;
      if (seen.has(key)) continue;
      const got = move({ x: i * step, z: k * step }, { x: a * step, z: b * step }, RADIUS, boxes, bounds, TALL);
      if (Math.hypot(got.x - (i + a) * step, got.z - (k + b) * step) > 0.01) continue;
      seen.add(key);
      queue.push([i + a, k + b]);
    }
  }
  return [...seen].map((s) => { const [i, k] = s.split(',').map(Number); return { x: i * step, z: k * step }; });
}
const { stair, hall } = CELLAR;
const outside = { x: stair.x, z: -22.4 };
const inHall = (p) => p.x > -12 && p.x < 9 && p.z > stair.foot + 0.5 && p.z < 3; // further out is the yard

test('the small door is a wall until it is opened', () => {
  assert.ok(!reach(outside, OUTSIDE).some((p) => onStair(p) && p.z > -20.4));
  assert.ok(reach(outside, OPENED).some((p) => onStair(p) && p.z > -14.5));
});

test('from the garden every machine can be walked up to, and nobody leaves the hall another way', () => {
  const places = reach(outside, BELOW);
  for (const [name, [x, , z], side] of [['flywheel', CELLAR.flywheel, -1], ...CELLAR.valves.map((v, i) => [`valve ${i}`, v, -1]), ['throttle', CELLAR.throttle, -1], ['main', CELLAR.main, 1], ['computer', CELLAR.screen, 1]]) {
    assert.ok(places.some((p) => Math.hypot(p.x - x, p.z - z - side * 0.8) < 0.5), name);
  }
  for (const p of places.filter(inHall)) assert.ok(p.x > hall.minX && p.x < hall.maxX && p.z < hall.maxZ, `${p.x}, ${p.z}`);
});

test('both storeys are the same on the stair, and there is no step in the ground', () => {
  for (let z = stair.wall; z < stair.foot - 0.5; z += 0.1) {
    for (const x of [stair.x - 0.6, stair.x, stair.x + 0.6]) {
      const at = { x, z };
      const next = [OPENED, BELOW].map((b) => move(at, { x: 0.03, z: 0.05 }, RADIUS, b, YARD, TALL));
      assert.ok(Math.hypot(next[0].x - next[1].x, next[0].z - next[1].z) < 1e-9);
      assert.equal(ground(at, true), ground(at, false));
    }
  }
  for (let z = -22; z < hall.maxZ; z += 0.05) assert.ok(Math.abs(ground({ x: stair.x, z: z + 0.05 }, true) - ground({ x: stair.x, z }, true)) < 0.05);
  assert.equal(ground({ x: 0, z: 0 }, false), 0); // the paint room is right above
  assert.equal(ground({ x: 0, z: 0 }, true), CELLAR.floor);
});

const near = (places, x, z, far = 0.45) => places.some((p) => Math.hypot(p.x - x, p.z - z) < far);

test('the lift can be walked into below, and out of it above, but never out of the moving cabin', () => {
  const cabin = { x: (LIFT.x0 + LIFT.x1) / 2, z: LIFT.z };
  const foot = { x: stair.x, z: stair.foot, hw: 1.2, hd: 0.3 }; // nobody goes up the stair and around the house
  const low = reach({ x: 2, z: -11.4 }, [...BOARDING, foot]);
  assert.ok(near(low, cabin.x, cabin.z));
  assert.ok(!near(low, LIFT.x1 + 1, LIFT.z, 0.8));
  assert.ok(!near(reach({ x: 2, z: -11.4 }, [...BELOW, foot]), cabin.x, cabin.z)); // shut, as long as it is dark
  for (const p of reach(cabin, RIDING)) assert.ok(inLift(p), `${p.x}, ${p.z}`);
});

test('in the great hall everything can be walked up to, and the hall is closed', () => {
  const places = reach({ x: LIFT.x1 - 0.6, z: LIFT.z }, ABOVE);
  assert.ok(near(places, WORKS.start[0], WORKS.start[2] - 0.8));
  for (const [name, { at: [x, , z], side }] of Object.entries(WORKS.stations)) if (x < WORKS.hall.maxX) assert.ok(near(places, x, z + side * 0.7), name);
  for (const [name, { at: [x, , z], side }] of Object.entries(WORKS.puzzles)) assert.ok(near(places, x, z + side * 0.85), name);
  for (const s of [-1, 1]) assert.ok(near(places, WORKS.stop, WORKS.belt.z + s * 1.9), 'both sides of the cloth');
  const { hall: h } = WORKS;
  assert.ok((h.maxX - h.minX) * (h.maxZ - h.minZ) * WORKS.high >= 9999, 'ten thousand cubic metres');
  for (const p of places) assert.ok(inLift(p) || (p.x > LIFT.x1 && p.x < h.maxX && p.z > h.minZ && p.z < h.maxZ), `${p.x}, ${p.z}`);
});

test('the way between the lines is wide, and the small room is shut until its door is open', () => {
  const { door, den, stations, belt, other, columns } = WORKS;
  assert.ok(Math.abs(belt.z - other) - belt.hw * 2 > 3.5);
  assert.ok(Math.abs((belt.z + other) / 2 - (WORKS.hall.minZ + WORKS.hall.maxZ) / 2) < 0.01, 'in the middle of the hall');
  assert.ok(columns.z.every((z) => Math.abs(z - belt.z) > 1.5 && Math.abs(z - other) > 1.5));
  const start = { x: 58.6, z: door.z };
  const behind = (p) => p.x > den.minX + 0.3;
  assert.ok(!reach(start, ABOVE, ALOFT).some(behind));
  const open = reach(start, ABOVE_OPEN, ALOFT);
  assert.ok(near(open, stations.ship.at[0], stations.ship.at[2] + 0.7));
  for (const p of open.filter(behind)) assert.ok(p.x < den.maxX && p.z > den.minZ && p.z < den.maxZ, `${p.x}, ${p.z}`);
});
