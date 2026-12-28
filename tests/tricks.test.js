import test from 'node:test';
import assert from 'node:assert/strict';
import { BOUNDS, BOXES, CART, DUCKED, EXITS, HIDES, JETS, RADIUS, SHUTTER, TALL, TRACK } from '../src/layout.js';
import { isUnder, move } from '../src/motion.js';
import { createRunner, shutterGap, steamAt, steamHits } from '../src/tricks.js';

/** Every place a visitor of this height can get to from the gate, on a 10 cm grid. */
function reach(height, gap = 0) {
  const boxes = [...BOXES, CART, { ...SHUTTER, gap }];
  const seen = new Set(['0,46']);
  const queue = [[0, 46]];
  while (queue.length) {
    const [i, k] = queue.pop();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${i + a},${k + b}`;
      if (seen.has(key)) continue;
      const to = { x: (i + a) / 10, z: (k + b) / 10 };
      const p = move(to, { x: 0, z: 0 }, RADIUS, boxes, BOUNDS, height);
      if (Math.hypot(p.x - to.x, p.z - to.z) > 1e-6) continue;
      seen.add(key);
      queue.push([i + a, k + b]);
    }
  }
  const spots = [...seen].map((s) => s.split(',').map((n) => n / 10));
  return (name) => spots.some(([x, z]) => Math.hypot(x - EXITS[name][0], z - EXITS[name][2]) < 0.95);
}

test('red and orange can only be reached by ducking', () => {
  const standing = reach(TALL);
  const low = reach(DUCKED);
  for (const name of ['red', 'orange']) {
    assert.equal(standing(name), false, `${name} standing`);
    assert.equal(low(name), true, `${name} ducked`);
  }
  assert.equal(standing('violet'), true, 'only the steam guards the violet');
});

test('indigo is shut in until the shutter opens', () => {
  assert.equal(reach(DUCKED)('indigo'), false);
  assert.equal(reach(TALL, 2.1)('indigo'), true);
  assert.equal(reach(TALL, 1.3)('indigo'), false);
  assert.equal(reach(DUCKED, 1.3)('indigo'), true);
});

test('the shutter can be reached by running, not by walking', () => {
  const way = Math.hypot(9.1 - SHUTTER.x, -3.3 - 6.13);
  assert.ok(shutterGap(way / 2.35) < DUCKED, 'too late for a walk');
  assert.ok(shutterGap(way / 4.6 + 1) > DUCKED, 'a second to spare for a run');
  assert.equal(shutterGap(60), 0);
  assert.equal(shutterGap(Infinity), 0);
});

test('nobody stands up inside a low place', () => {
  assert.equal(isUnder({ x: 6, z: 7.8 }, RADIUS, BOXES, TALL), true);
  assert.equal(isUnder({ x: 0, z: 4.6 }, RADIUS, BOXES, TALL), false);
});

test('steam lets a runner through between two blows, and leaves room to wait', () => {
  const [first, second, last] = JETS;
  assert.ok((first.half * 2) / 4.6 < first.off && (first.half * 2) / 2.35 > first.off * 0.9);
  assert.ok(second.x - second.half - (first.x + first.half) >= 0.15);
  assert.equal(steamAt(first, 0).on, true);
  assert.equal(steamAt(first, first.on + 0.1).on, false);
  assert.equal(steamHits(JETS, last.x, TALL, 3), last);
  assert.equal(steamHits(JETS, last.x, DUCKED, 3), undefined);
});

test('the green one outruns a walk, but not a run', () => {
  const chase = (speed, seconds) => {
    const runner = createRunner(TRACK, HIDES);
    const me = { x: -5.5, z: -4 };
    for (let t = 0; t < seconds; t += 1 / 60) {
      const p = runner.update(1 / 60, me);
      const d = Math.hypot(p.x - me.x, p.z - me.z);
      if (d < 0.95) return t;
      me.x += ((p.x - me.x) / d) * speed / 60;
      me.z += ((p.z - me.z) / d) * speed / 60;
    }
    return null;
  };
  assert.equal(chase(2.35, 10), null);
  const caught = chase(4.6, 40);
  assert.ok(caught !== null && caught > 1.5, `caught after ${caught}`);
});

test('the green one never runs through anything', () => {
  const runner = createRunner(TRACK);
  const me = { x: 0, z: 0 };
  for (let i = 0; i < 6000; i++) {
    const p = runner.update(1 / 60, me);
    me.x = p.x - 1;
    me.z = p.z;
    const q = move(p, { x: 0, z: 0 }, 0.12, [...BOXES, CART], BOUNDS, TALL);
    assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < 1e-6, `at ${p.x}, ${p.z}`);
  }
});
