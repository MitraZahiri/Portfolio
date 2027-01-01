import assert from 'node:assert/strict';
import { test } from 'node:test';
import { knob, lean, REACH } from '../src/stick.js';

test('a thumb that rests does not walk', () => {
  const { x, z } = lean(4, -5);
  assert.ok(x === 0 && z === 0);
});

test('up is ahead, right is right, and never faster than walking', () => {
  const ahead = lean(0, -REACH * 3);
  assert.ok(Math.abs(ahead.z - 1) < 1e-9 && Math.abs(ahead.x) < 1e-9);
  const right = lean(REACH, 0);
  assert.ok(Math.abs(right.x - 1) < 1e-9);
  for (let a = 0; a < 6.3; a += 0.3) assert.ok(Math.hypot(...Object.values(lean(Math.cos(a) * 90, Math.sin(a) * 90))) <= 1 + 1e-9);
});

test('a small push is a slow walk', () => {
  const slow = lean(0, -REACH * 0.4).z;
  assert.ok(slow > 0.1 && slow < 0.6);
});

test('the knob stays in its ring', () => {
  const far = knob(300, 400);
  assert.ok(Math.abs(Math.hypot(far.x, far.y) - REACH) < 1e-9);
  assert.deepEqual(knob(3, 4), { x: 3, y: 4 });
  assert.deepEqual(knob(0, 0), { x: 0, y: 0 });
});
