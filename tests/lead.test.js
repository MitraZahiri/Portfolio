import assert from 'node:assert/strict';
import test from 'node:test';
import { open, placeAhead } from '../src/lead.js';
import { OUTSIDE, WAY, YARD } from '../src/layout.js';

const front = (me, heading, p) => (p.x - me.x) * Math.sin(heading) + (p.z - me.z) * Math.cos(heading);

test('on open ground Pofi wants to be in front, beside the way', () => {
  for (const heading of [0, 1, 2.5, -2]) for (const side of [-1, 1]) {
    const me = { x: -20, z: 18 };
    const p = placeAhead(me, heading, side, OUTSIDE, YARD);
    assert.ok(front(me, heading, p) > 1);
    assert.equal(p.side, side);
  }
});

test('Pofi changes sides instead of walking into a wall', () => {
  const me = { x: -12.6, z: -35 }; // the garden wall is on the right hand
  const heading = Math.PI;
  for (const side of [-1, 1]) {
    const p = placeAhead(me, heading, side, OUTSIDE, YARD);
    assert.ok(p && open(me, p, OUTSIDE, YARD));
    assert.ok(front(me, heading, p) > 0);
  }
});

test('the way into the garden is wide enough for two', () => {
  for (let x = -14; x < -9; x += 0.25) assert.ok(front({ x, z: WAY.z }, Math.PI / 2, placeAhead({ x, z: WAY.z }, Math.PI / 2, 1, OUTSIDE, YARD)) > 0.6);
});
