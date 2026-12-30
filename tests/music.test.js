import test from 'node:test';
import assert from 'node:assert/strict';
import { play, PLAYERS, ROUND } from '../src/music.js';

test('everybody plays in every bar, and nobody plays louder than the ears like', () => {
  for (const who of PLAYERS) {
    for (let bar = 0; bar < ROUND; bar += 12) assert.ok(Array.from({ length: 12 }, (_, i) => play(who, bar + i)).flat().length, who);
  }
  for (let s = 0; s < ROUND; s++) {
    const all = PLAYERS.flatMap((who) => play(who, s));
    for (const n of all) assert.ok(n.freq > 20 && n.freq < 12000 && n.volume > 0 && n.lasts > 0);
    assert.ok(all.reduce((sum, n) => sum + n.volume, 0) < 1.6);
  }
  assert.deepEqual(play('setar', 5), play('setar', 5 + ROUND));
});
