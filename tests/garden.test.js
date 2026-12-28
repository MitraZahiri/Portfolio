import test from 'node:test';
import assert from 'node:assert/strict';
import { behindHouse, BOXES, CAGES, DOORS, OUTSIDE, RADIUS, TALL, YARD } from '../src/layout.js';
import { move } from '../src/motion.js';
import { bearing, warmth } from '../src/sound.js';

/** Everywhere somebody on foot can get to from the middle of the hall. */
function reach(boxes) {
  const step = 0.2;
  const seen = new Set(['0,25']);
  const queue = [[0, 25]];
  while (queue.length) {
    const [i, k] = queue.pop();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${i + a},${k + b}`;
      if (seen.has(key)) continue;
      const to = { x: (i + a) * step, z: (k + b) * step };
      const got = move({ x: i * step, z: k * step }, { x: a * step, z: b * step }, RADIUS, boxes, YARD, TALL);
      if (Math.hypot(got.x - to.x, got.z - to.z) > 0.01) continue;
      seen.add(key);
      queue.push([i + a, k + b]);
    }
  }
  return [...seen].map((s) => s.split(',').map((v) => v * step));
}

test('out of the gate and round the factory every cage can be reached, and only that way', () => {
  const places = reach([...BOXES, ...OUTSIDE]);
  for (const c of CAGES) assert.ok(places.some(([x, z]) => Math.hypot(x - c.x, z - c.z) < 1.4), `cage at ${c.x}, ${c.z}`);
  // Nobody walks through the walls: with the gate shut the hall is all there is
  const shut = reach([...BOXES, ...OUTSIDE, { x: 0, z: 9.4, hw: 2, hd: 0.4 }]);
  assert.ok(shut.every(([x, z]) => Math.abs(x) < 10 && Math.abs(z) < 9.1));
});

test('the nearer, the louder and the quicker', () => {
  let last = warmth(60);
  for (let d = 55; d >= 2; d -= 1) {
    const now = warmth(d);
    assert.ok(now.gap <= last.gap && now.volume > last.volume, `at ${d} m`);
    last = now;
  }
  assert.ok(warmth(50).gap > 2.5 && last.gap < 0.3);
  assert.ok(behindHouse({ x: 0, z: 20 }, CAGES[2]));
  assert.ok(!behindHouse({ x: -18, z: -21 }, CAGES[0]));
});

test('a bark is where the ears say it is', () => {
  const me = { x: 0, z: 0 };
  assert.ok(Math.abs(bearing(me, 0, { x: 0, z: -5 })) < 1e-9); // yaw 0 looks towards -z
  assert.ok(Math.abs(bearing(me, 0, { x: 5, z: 0 }) - 0.25) < 1e-9);
  assert.ok(Math.abs(bearing(me, 0, { x: -5, z: 0 }) + 0.25) < 1e-9);
  assert.ok(Math.abs(bearing(me, Math.PI / 2, { x: -5, z: 0 })) < 1e-9); // turned to the left
});

test('every locked door outside can be walked up to', () => {
  for (const { x, z, face } of DOORS) {
    const here = { x: x + Math.sin(face) * 1.3, z: z + Math.cos(face) * 1.3 };
    const next = move(here, { x: 0.01, z: 0.01 }, RADIUS, OUTSIDE, YARD, TALL);
    assert.ok(Math.hypot(next.x - here.x, next.z - here.z) < 0.05, `door at ${x}, ${z}`);
  }
});
