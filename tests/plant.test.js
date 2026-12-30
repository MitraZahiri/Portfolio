import test from 'node:test';
import assert from 'node:assert/strict';
import { BAND, createPlant } from '../src/plant.js';

const run = (plant, seconds, hold = () => false) => {
  const news = [];
  for (let t = 0; t < seconds; t += 1 / 60) { const n = plant.update(1 / 60, hold(plant)); if (n) news.push(n); }
  return news;
};
const start = (plant) => { while (plant.stage === 'still') { plant.push(); run(plant, 0.3); } };
/** Always the valve that the light and Pofi point at. */
const solve = (plant) => { let n = 0; while (plant.stage === 'valves') { plant.turn(Number(plant.hint().slice(5))); n++; } return n; };

test('nothing works before its turn', () => {
  const p = createPlant();
  assert.equal(p.turn(0), null);
  assert.equal(p.pull(), null);
  run(p, 20, () => true);
  assert.equal(p.stage, 'still');
  assert.equal(p.spin, 0);
});

test('anybody can start the flywheel, and good timing is quicker', () => {
  const count = (wait) => { const p = createPlant(); let n = 0; while (p.stage === 'still') { wait(p); p.push(); n++; assert.ok(n < 60); } return n; };
  const any = count((p) => run(p, 0.45));
  const good = count((p) => { let i = 0; do p.update(1 / 60); while (p.speed && Math.min(p.angle, 1 - p.angle) > 0.05 && i++ < 600); });
  assert.ok(good < any, `${good} and ${any}`);
});

test('a valve turns only itself, and one that is right stays right', () => {
  const p = createPlant();
  start(p);
  const least = p.needles.reduce((sum, n) => sum + ((4 - n) % 4), 0);
  assert.equal(solve(p), least);
  assert.equal(p.stage, 'fill');
  const q = createPlant();
  start(q);
  for (let n = 0; n < 4; n++) q.turn(2);
  assert.equal(q.needles[2], 0);
  assert.equal(q.turn(2), null);
});

const hold = (q) => q.steam < (BAND[0] + BAND[1]) / 2;
test('the throttle must be held in the green, and too much is never the end', () => {
  const p = createPlant();
  start(p); solve(p);
  assert.deepEqual(run(p, 4), ['cold']);
  assert.ok(run(p, 6, () => true).includes('blow'));
  assert.equal(p.stage, 'spin');
  assert.deepEqual(run(p, 40, hold), ['ready']);
});

test('the switch wants its lamp to be green; too early costs nothing', () => {
  const p = createPlant();
  start(p); solve(p); run(p, 4); run(p, 40, (q) => q.stage === 'spin' && hold(q));
  assert.equal(p.stage, 'ready');
  let i = 0;
  while (p.together && i++ < 600) p.update(1 / 60);
  assert.equal(p.pull(), 'early');
  assert.equal(p.stage, 'ready');
  i = 0;
  while (!p.together && i++ < 600) p.update(1 / 60);
  assert.ok(i < 150, 'nobody waits long');
  assert.equal(p.pull(), 'on');
  assert.equal(p.hint(), null);
});

test('somebody who follows the lights is through in less than a minute', () => {
  const p = createPlant();
  let t = 0;
  const pass = (s, h) => { t += s; run(p, s, h); };
  while (p.stage !== 'on' && t < 90) {
    if (p.stage === 'still') { p.push(); pass(0.9); } else if (p.stage === 'valves') { p.turn(Number(p.hint().slice(5))); pass(2); } else if (p.stage === 'ready') { if (p.together) p.pull(); pass(0.2); } else pass(0.5, hold);
  }
  assert.ok(t < 45, `${t} s`);
});
