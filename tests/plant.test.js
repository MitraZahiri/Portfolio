import test from 'node:test';
import assert from 'node:assert/strict';
import { BAND, createPlant, turnsLeft } from '../src/plant.js';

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

test('from every place the valves come out, and whoever follows the hint needs few turns', () => {
  for (let k = 1; k < 256; k++) {
    const p = createPlant();
    start(p);
    [k & 3, (k >> 2) & 3, (k >> 4) & 3, k >> 6].forEach((v, i) => { p.needles[i] = v; });
    const least = turnsLeft(p.needles).reduce((a, b) => a + b);
    assert.ok(least > 0 && least <= 12);
    assert.equal(solve(p), least);
    assert.equal(p.stage, 'fill');
  }
});

test('the valves are a riddle: one after the other in a row is not enough', () => {
  const p = createPlant();
  start(p);
  for (let i = 0; i < 4; i++) for (let n = 0; n < 4 && p.needles[i]; n++) p.turn(i);
  assert.equal(p.stage, 'valves');
  assert.equal(p.lost, false);
  for (let n = 0; n < 14; n++) p.turn(1);
  assert.equal(p.lost, p.stage === 'valves');
});

const hold = (q) => q.steam < (BAND[0] + BAND[1]) / 2;
test('the throttle must be held in the green, and too much is never the end', () => {
  const p = createPlant();
  start(p); solve(p);
  assert.deepEqual(run(p, 7), ['cold']);
  assert.ok(run(p, 6, () => true).includes('blow'));
  assert.equal(p.stage, 'spin');
  assert.deepEqual(run(p, 40, hold), ['ready']);
});

test('the switch wants all three voltages together; too early throws the turbine back, not the visitor', () => {
  const p = createPlant();
  start(p); solve(p); run(p, 7); run(p, 40, (q) => q.stage === 'spin' && hold(q));
  assert.equal(p.stage, 'ready');
  let i = 0;
  while (p.together && i++ < 600) p.update(1 / 60);
  assert.equal(p.pull(), 'early');
  assert.equal(p.stage, 'spin');
  assert.ok(p.spin > 0.5);
  run(p, 40, (q) => q.stage === 'spin' && hold(q));
  let open = 0;
  for (let t = 0; t < 8; t += 1 / 60) { p.update(1 / 60); if (p.together) open += 1 / 60; }
  assert.ok(open > 1.5 && open < 5, `${open} s of 8`);
  i = 0;
  while (!p.together && i++ < 600) p.update(1 / 60);
  assert.equal(p.pull(), 'on');
  assert.equal(p.hint(), null);
});
