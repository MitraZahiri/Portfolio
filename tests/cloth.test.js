import test from 'node:test';
import assert from 'node:assert/strict';
import { createCloth, EMPTY, LONG } from '../src/cloth.js';
import { WORKS } from '../src/layout.js';

const make = () => createCloth({ ...WORKS.belt, stop: WORKS.stop });
const run = (cloth, seconds) => {
  const news = [];
  for (let t = 0; t < seconds; t += 1 / 60) { const n = cloth.update(1 / 60); if (n) news.push([n, t]); }
  return news;
};

test('the cloth comes, and stops with its empty piece in the middle', () => {
  const c = make();
  assert.deepEqual(run(c, 5), []);
  assert.ok(c.start() && !c.start());
  const [[news, t]] = run(c, 20);
  assert.equal(news, 'here');
  assert.ok(t < 14, `${t} s is long enough to wait`);
  assert.ok(Math.abs(c.front - (EMPTY[0] + EMPTY[1]) / 2 - WORKS.stop) < 0.01);
  assert.ok(c.front - LONG > WORKS.belt.from && c.front < WORKS.belt.to, 'all of it can be seen');
});

test('nobody paints before they are at the cloth, and an empty one does not go', () => {
  const c = make();
  assert.equal(c.begin('#f00', 0.05, 0.5, 0.5), null);
  c.start(); run(c, 20);
  assert.ok(c.sit());
  assert.equal(c.finish(), false);
  assert.equal(c.stage, 'here');
});

test('paint brings the colour back, undo takes it away, and what is done stays', () => {
  const c = make();
  c.start(); run(c, 20); c.sit();
  c.begin('#f00', 0.05, 0.1, 0.5);
  c.draw(0.9, 0.5);
  const one = c.share;
  assert.ok(one > 0.1 && one < 1);
  c.begin('#00f', 0.05, 0.1, 0.8);
  c.draw(0.9, 0.8);
  assert.ok(c.share > one);
  c.undo(); c.undo();
  assert.equal(c.share, 0);
  assert.equal(c.undo(), false);
  c.begin('#f00', 0.05, 0.1, 0.5);
  assert.ok(c.finish());
  assert.equal(c.share, 1);
  assert.deepEqual(run(c, 30).map(([n]) => n), ['gone', 'here']);
  assert.equal(c.strokes.length, 0);
  assert.equal(c.share, 1);
});
