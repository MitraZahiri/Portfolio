import test from 'node:test';
import assert from 'node:assert/strict';
import { open } from '../src/lead.js';
import { CAGES, OUTSIDE, YARD } from '../src/layout.js';
import { createBag, landing, TOYS } from '../src/play.js';

test('there is a toy for every cage without Pofi', () => assert.equal(TOYS.length, CAGES.length - 1));

test('a toy has to be found first, and only one flies at a time', () => {
  const bag = createBag();
  assert.equal(bag.throw('ball'), false);
  assert.ok(bag.take('ball') && bag.take('duck'));
  assert.equal(bag.take('ball'), false);
  assert.equal(bag.found, 2);
  assert.ok(bag.throw('ball'));
  assert.equal(bag.throw('duck'), false);
  assert.equal(bag.grab('ball'), false); // still in the air
  assert.ok(bag.land('ball') && bag.grab('ball'));
  assert.equal(bag.out, 'ball');
  assert.ok(bag.give('ball'));
  assert.equal(bag.out, null);
  assert.ok(bag.throw('duck'));
});

test('a throw never goes through a hedge or a wall', () => {
  for (const cage of CAGES) for (let a = 0; a < 6.28; a += 0.4) {
    const me = { x: cage.x, z: cage.z + 1.1 };
    const spot = landing(me, a, OUTSIDE, YARD);
    if (spot) assert.ok(open(me, spot, OUTSIDE, YARD));
  }
  assert.ok(landing({ x: 0, z: 25 }, 0, OUTSIDE, YARD).far > 6);
});

test('nothing is thrown down the stair', () => {
  assert.equal(landing({ x: 0, z: 25 }, 0, [], YARD, (p) => (p.z > 25.5 || p.z < 24.5 || Math.abs(p.x) > 0.5 ? -1 : 0)), null);
});
