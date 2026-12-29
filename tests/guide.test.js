import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrack, nextStep, waitAt } from '../src/guide.js';
import { CAGES, CELLAR, OUTSIDE, YARD } from '../src/layout.js';
import { createWays } from '../src/maze.js';
import { move } from '../src/motion.js';

const DOOR = { x: CELLAR.stair.x, z: CELLAR.stair.wall - 1.5 };
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Both walk: Pofi to where the next wait is, the visitor to Pofi. stray: the visitor stands still or goes somewhere else for a while. */
function together(cage, stray = () => null) {
  const ways = createWays(DOOR, 0.5);
  const me = { x: cage.x, z: cage.z + 1.1 };
  const pofi = { x: cage.x, z: cage.z + 0.9 };
  let most = 0;
  for (let i = 0; i < 60 * 90; i++) {
    const goal = waitAt(ways.from(me), me, OUTSIDE, YARD);
    const step = nextStep(pofi, goal, ways.from, OUTSIDE, YARD);
    if (step) { const d = far(pofi, step); if (d > 0.05) Object.assign(pofi, move(pofi, { x: ((step.x - pofi.x) / d) * 5 / 60, z: ((step.z - pofi.z) / d) * 5 / 60 }, 0.12, OUTSIDE, YARD, 0.5)); }
    const to = stray(i, me) ?? pofi;
    const d = far(me, to);
    if (d > 0.7) Object.assign(me, move(me, { x: ((to.x - me.x) / d) * 2.35 / 60, z: ((to.z - me.z) / d) * 2.35 / 60 }, 0.34, OUTSIDE, YARD, 1.8));
    most = Math.max(most, far(me, pofi));
    if (far(me, DOOR) < 1.6) return { seconds: i / 60, most };
  }
  return null;
}

test('whoever walks after Pofi comes from every cage to the small door', () => {
  for (const cage of CAGES) {
    const got = together(cage);
    assert.ok(got, `from ${cage.x}, ${cage.z}`);
    assert.ok(got.most < 6.5, `${got.most} m`);
  }
});

test('whoever strays is fetched', () => {
  for (const cage of CAGES) {
    const got = together(cage, (i, me) => (i > 240 && i < 540 ? { x: cage.x, z: cage.z + 1.2 } : i > 540 && i < 700 ? me : null));
    assert.ok(got, `from ${cage.x}, ${cage.z}`);
  }
});

test('a track gives what is left of it', () => {
  const t = createTrack([[0, 0], [0, 3], [3, 3]]);
  assert.equal(t.from({ x: 0, z: 0 }).length, 21);
  assert.ok(t.from({ x: 3.2, z: 3 }).length === 1);
  assert.ok(far(t.from({ x: 0.2, z: 2 })[0], { x: 0, z: 2.1 }) < 0.2);
});
