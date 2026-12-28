import test from 'node:test';
import assert from 'node:assert/strict';
import { COLORS, createState } from '../src/state.js';

const fill = (s) => COLORS.forEach((c) => { s.free(c); s.pick(c); });

test('a colour must be freed before it can be carried', () => {
  const s = createState();
  assert.equal(s.pick('red'), false);
  s.free('red');
  assert.equal(s.pick('red'), true);
  assert.equal(s.pick('red'), false);
});

test('a colour is poured once', () => {
  const s = createState();
  s.free('blue');
  assert.deepEqual(s.pour(), []);
  s.pick('blue');
  assert.deepEqual(s.pour(), ['blue']);
  assert.deepEqual(s.pour(), []);
  assert.equal(s.free('blue'), false);
  assert.equal(s.count('poured'), 1);
});

test('the lever does nothing until all seven colours are in', () => {
  const s = createState();
  assert.equal(s.pull(), false);
  fill(s);
  assert.equal(s.pull(), false);
  s.pour();
  assert.equal(s.pull(), true);
  assert.equal(s.lit, true);
});

test('the hint walks through the room', () => {
  const s = createState();
  assert.equal(s.hint(), 'red');
  s.free('red');
  assert.equal(s.hint(), 'red', 'the loose colour still has to be picked up');
  s.pick('red');
  assert.equal(s.hint(), 'orange');
  fill(s);
  assert.equal(s.hint(), 'machine');
  s.pour();
  assert.equal(s.hint(), 'lever');
  s.pull();
  assert.equal(s.hint(), null);
});
