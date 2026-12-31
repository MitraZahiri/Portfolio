import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BATTERY, CABLE, createCable, createCans, createScales, LITRES, SACKS } from '../src/puzzles.js';

test('four litres need six moves, and no can holds more than it can', () => {
  // Every state that can be reached, with the shortest way to it
  const acts = [0, 1].flatMap((can) => ['fill', 'empty', 'pour'].map((what) => [what, can]));
  const run = (way) => { const c = createCans(); for (const [what, can] of way) c[what](can); return c; };
  const seen = new Map([['0,0', []]]);
  let best = null;
  for (const [, way] of seen) {
    for (const act of acts) {
      const c = run([...way, act]);
      assert.ok(c.holds.every((v, i) => v >= 0 && v <= LITRES[i]));
      if (c.done) best ??= way.length + 1;
      if (!c.done && !seen.has(String(c.holds))) seen.set(String(c.holds), [...way, act]);
    }
  }
  assert.equal(best, 6);
});

test('what changes nothing is no move, and a finished can stays as it is', () => {
  const c = createCans();
  assert.equal(c.empty(0), false);
  assert.equal(c.pour(1), false);
  assert.equal(c.moves, 0);
  for (const [what, can] of [['fill', 0], ['pour', 0], ['empty', 1], ['pour', 0], ['fill', 0], ['pour', 0]]) assert.ok(c[what](can));
  assert.ok(c.done);
  assert.equal(c.empty(0), false);
  c.reset();
  assert.deepEqual(c.holds, [0, 0]);
});

const put = (s, left, right) => { s.clear(); for (const [side, all] of [['left', left], ['right', right]]) for (const i of all) while (s.where[i] !== side) s.move(i); };
/** Which third is it in? */
const third = (s, [a, b, c]) => { put(s, a, b); return { left: a, right: b, level: c }[s.weigh()]; };

test('thirds always find the stone in two weighings', () => {
  for (let n = 0; n < 200; n++) {
    const s = createScales();
    const three = third(s, [[0, 1, 2], [3, 4, 5], [6, 7, 8]]);
    const [one] = third(s, three.map((i) => [i]));
    assert.equal(s.left, 0);
    assert.equal(s.choose(one), null);
    assert.ok(s.done);
    assert.equal(s.heavy, one);
  }
});

test('halves and guesses do not, and what is said afterwards fits what the scales said', () => {
  for (let n = 0; n < 200; n++) {
    const s = createScales();
    const guess = Math.floor(Math.random() * SACKS);
    const was = s.choose(guess);
    assert.ok(was !== null && was !== guess);
    put(s, [0, 1, 2, 3], [4, 5, 6, 7]);
    const lean = s.weigh();
    assert.notEqual(lean, 'level');
    assert.equal(s.weigh(), null); // the same again tells nothing, and costs nothing
    const heavy = s.choose(8);
    assert.ok(lean === 'left' ? heavy < 4 : heavy >= 4 && heavy < 8);
    assert.equal(s.left, 2);
  }
});

test('pans that hold different numbers are not weighed, and no pan holds more than four', () => {
  const s = createScales();
  assert.equal(s.weigh(), 'uneven');
  s.move(0);
  assert.equal(s.weigh(), 'uneven');
  assert.equal(s.left, 2);
  for (let i = 1; i < SACKS; i++) s.move(i);
  assert.equal(s.where.filter((w) => w === 'left').length, 4);
  assert.equal(s.where.filter((w) => w === 'right').length, 4);
});

test('the middle finds the break with the last of the battery, one after the other does not', () => {
  for (let n = 0; n < 200; n++) {
    const c = createCable();
    let news;
    for (let i = 0; i < BATTERY; i++) news = c.test(Math.floor((c.from + c.to) / 2));
    assert.equal(news, 'found');
    assert.ok(c.done && !c.over && c.from >= 1 && c.from <= CABLE);
    c.reset();
    for (let joint = 1; joint <= BATTERY; joint++) news = c.test(joint);
    assert.equal(news, 'over');
    assert.ok(c.over && !c.done);
    assert.equal(c.test(9), null);
  }
});

test('a joint that is known already costs nothing', () => {
  const c = createCable(() => 0);
  assert.equal(c.test(8), 'lit');
  assert.equal(c.test(3), 'known');
  assert.equal(c.battery, 3);
});
