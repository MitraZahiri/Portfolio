import assert from 'node:assert/strict';
import test from 'node:test';
import { CAGES, HEDGES, RADIUS, WAY, YARD } from '../src/layout.js';
import { open } from '../src/lead.js';
import { createWays } from '../src/maze.js';
import { warmth } from '../src/sound.js';

const entry = { x: -10.6, z: WAY.z };
const front = (c) => ({ x: c.x, z: c.z + 1.1 });

test('every cage is a walk through the maze, not a look from the way in', () => {
  for (const cage of CAGES) {
    const far = createWays(cage).walk(entry);
    assert.ok(far > 20 && far < 45, `${far} m to ${cage.x}, ${cage.z}`);
    assert.ok(!HEDGES.every((h) => open(entry, front(cage), [h], YARD, 0)), 'hidden');
  }
});

test('no cage can be used through a hedge', () => {
  for (const cage of CAGES) for (const h of HEDGES) {
    const dx = Math.abs(cage.x - h.x);
    const dz = Math.abs(cage.z - h.z);
    // On the other side of a hedge that runs past the cage
    if (dz < h.hd) assert.ok(dx + h.hw + RADIUS > 1.75, `${cage.x}, ${cage.z}`);
    if (dx < h.hw) assert.ok(dz + h.hd + RADIUS > 1.75, `${cage.x}, ${cage.z}`);
  }
});

test('the way of the spirit leads from every cage to Pofi, and the bark gets warmer all along it', () => {
  for (const home of CAGES) {
    const ways = createWays(home);
    for (const cage of CAGES) {
      if (cage === home) continue;
      const path = ways.from(front(cage));
      assert.ok(path.length > 20);
      assert.ok(Math.hypot(path.at(-1).x - home.x, path.at(-1).z - home.z) < 1.5);
      for (let i = 1; i < path.length; i++) {
        assert.ok(Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z) < 0.45);
        assert.ok(HEDGES.every((h) => Math.abs(path[i].x - h.x) > h.hw || Math.abs(path[i].z - h.z) > h.hd));
        assert.ok(warmth(ways.feel(path[i])).gap <= warmth(ways.feel(path[i - 1])).gap + 1e-9);
      }
    }
  }
});

test('coming in from the yard the voice does not jump', () => {
  for (const home of CAGES) {
    const { feel } = createWays(home);
    let last = feel({ x: -20, z: WAY.z });
    for (let x = -19.8; x < -9.8; x += 0.2) {
      const now = feel({ x, z: WAY.z });
      assert.ok(Math.abs(now - last) < 0.7, `${last} to ${now} at ${x}`);
      last = now;
    }
    assert.ok(Number.isFinite(feel({ x: -12, z: -36 })));
  }
});
