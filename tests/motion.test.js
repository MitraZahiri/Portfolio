import test from 'node:test';
import assert from 'node:assert/strict';
import { clampDt, move, pushCrate } from '../src/motion.js';

const bounds = { minX: -10, maxX: 10, minZ: -9, maxZ: 9 };
const box = { x: 0, z: 0, hw: 1, hd: 1 };
const inside = (p, r) => Math.abs(p.x) < 1 + r - 1e-6 && Math.abs(p.z) < 1 + r - 1e-6;

test('a long pause counts as one short frame', () => {
  assert.equal(clampDt(30), 0.05);
  assert.equal(clampDt(0.016), 0.016);
  assert.equal(clampDt(-1), 0);
});

test('walking never ends inside a box or outside the room', () => {
  for (let a = 0; a < 64; a++) {
    const angle = (a / 64) * Math.PI * 2;
    let p = { x: Math.cos(angle) * 5, z: Math.sin(angle) * 5 };
    for (let i = 0; i < 200; i++) {
      p = move(p, { x: -Math.cos(angle) * 0.2, z: -Math.sin(angle) * 0.2 }, 0.35, [box], bounds);
      assert.ok(!inside(p, 0.35), `inside the box at ${p.x}, ${p.z}`);
    }
    for (let i = 0; i < 200; i++) p = move(p, { x: Math.cos(angle) * 0.2, z: Math.sin(angle) * 0.2 }, 0.35, [box], bounds);
    assert.ok(p.x >= -9.65 && p.x <= 9.65 && p.z >= -8.65 && p.z <= 8.65);
  }
});

test('the visitor slides along a wall', () => {
  const p = move({ x: -1.35, z: 0 }, { x: 0.1, z: 0.1 }, 0.35, [box], bounds);
  assert.ok(p.z > 0.05);
});

test('the crate moves only when pushed, and stops at the end of its rails', () => {
  const crate = { x: 5, z: 5, hw: 0.8, hd: 0.8, min: 5, max: 8 };
  const left = { x: 3.85, z: 5 };
  assert.equal(pushCrate(crate, left, 0, 0.35, 0.1), 5);
  assert.equal(pushCrate(crate, left, -1, 0.35, 0.1), 5);
  assert.equal(pushCrate(crate, { x: 2, z: 5 }, 1, 0.35, 0.1), 5);
  assert.equal(pushCrate(crate, { x: 3.85, z: 8 }, 1, 0.35, 0.1), 5);
  assert.ok(Math.abs(pushCrate(crate, left, 1, 0.35, 0.1) - 5.1) < 1e-9);
  assert.equal(pushCrate({ ...crate, x: 7.98 }, { x: 6.83, z: 5 }, 1, 0.35, 0.1), 8);
});
