import test from 'node:test';
import assert from 'node:assert/strict';
import { BAND, createPlant } from '../src/plant.js';

const run = (plant, seconds, hold = () => false) => {
  const news = [];
  for (let t = 0; t < seconds; t += 1 / 60) { const n = plant.update(1 / 60, hold(plant)); if (n) news.push(n); }
  return news;
};
const start = (plant) => { while (plant.stage === 'still') { plant.push(); run(plant, 0.3); } };
/** Always the first needle that is wrong: what the light and Pofi point at. */
const solve = (plant) => { let n = 0; while (plant.stage === 'valves') { plant.turn(Number(plant.hint().slice(5))); n++; } return n; };

test('nothing works before its turn', () => {
  const p = createPlant();
  assert.equal(p.turn(0), false);
  assert.equal(p.pull(), false);
  run(p, 20, () => true);
  assert.equal(p.stage, 'still');
  assert.equal(p.spin, 0);
});

test('anybody can start the flywheel, and good timing is quicker', () => {
  const count = (wait) => { const p = createPlant(); let n = 0; while (p.stage === 'still') { wait(p); p.push(); n++; assert.ok(n < 40); } return n; };
  const any = count((p) => run(p, 0.45));
  const good = count((p) => { let i = 0; do p.update(1 / 60); while (p.speed && Math.min(p.angle, 1 - p.angle) > 0.05 && i++ < 600); });
  assert.ok(good < any, `${good} and ${any}`);
});

test('from every place the valves come out, taken one after the other', () => {
  for (let k = 0; k < 64; k++) {
    const p = createPlant();
    start(p);
    [k & 3, (k >> 2) & 3, k >> 4].forEach((v, i) => { p.needles[i] = v; });
    if (!k) p.turn(2);
    assert.ok(solve(p) <= 9);
    assert.equal(p.stage, 'fill');
  }
  const p = createPlant();
  start(p);
  assert.equal(solve(p), 6);
});

test('the throttle must be held in the green, and too much is never the end', () => {
  const p = createPlant();
  start(p); solve(p);
  assert.deepEqual(run(p, 7), ['cold']);
  assert.ok(run(p, 6, () => true).includes('blow'));
  assert.equal(p.stage, 'spin');
  assert.deepEqual(run(p, 30, (q) => q.steam < (BAND[0] + BAND[1]) / 2), ['ready']);
  assert.equal(p.pull(), true);
  assert.equal(p.stage, 'on');
  assert.equal(p.hint(), null);
});
