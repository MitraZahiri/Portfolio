import test from 'node:test';
import assert from 'node:assert/strict';
import { createLine, mixed, ORDERS } from '../src/mixing.js';

const SPOUTS = [3.2, 6.8, 10.4];
const make = () => createLine(13.4, SPOUTS);
/** One jar along the belt; pours(line) is asked every frame. */
const jar = (line, pour = () => {}) => {
  for (let i = 0; i < 60 * 60; i++) { pour(line); const n = line.update(1 / 60); if (n) return n; if (i > 10 && line.at < 0.02) return null; }
  throw new Error('the jar never arrives');
};
const follow = (line) => { const i = line.hint(); if (i >= 0 && Math.abs(line.at - SPOUTS[i]) < 0.3) line.drop(i); };

test('nothing falls into a jar that is not there', () => {
  const l = make();
  assert.equal(l.drop(0), 'spill');
  assert.equal(l.start(), true);
  assert.equal(l.start(), false);
  assert.equal(l.drop(0), 'spill');
  assert.deepEqual(l.parts, [0, 0, 0]);
});

test('whoever follows Pofi fills every order', () => {
  const l = make();
  l.start();
  assert.deepEqual(ORDERS.map(() => jar(l, follow)), ['good', 'good', 'good', 'good', 'done']);
  assert.equal(l.done, true);
  assert.equal(l.hint(), -1);
  assert.equal(jar(l), null); // and the belt goes on
});

test('a wrong jar costs nothing but the jar', () => {
  const l = make();
  l.start();
  assert.equal(jar(l), 'empty');
  assert.equal(jar(l, () => { if (Math.abs(l.at - SPOUTS[2]) < 0.2) l.drop(2); }), 'bad');
  assert.equal(l.misses, 1);
  assert.equal(l.order.name, 'orange');
  assert.equal(jar(l, follow), 'good');
});

test('every order can be told from the others by its colour', () => {
  for (const o of ORDERS) assert.equal(mixed(o.parts), o.name);
  assert.equal(mixed([0, 0, 0]), null);
  assert.equal(mixed([1, 1, 1]), 'mud');
});
