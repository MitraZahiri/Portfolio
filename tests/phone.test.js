import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';

const ROOM = new URL('../public/room/', import.meta.url);
const pictures = (at) => readdirSync(at).filter((f) => f.endsWith('.webp'));

test('every picture that a phone asks for is there, and is smaller', () => {
  const alike = /const ALIKE = \[(.*?)\]/.exec(readFileSync(new URL('../src/surface.js', import.meta.url), 'utf8'))[1].match(/[\w.]+\.webp/g);
  const needed = pictures(ROOM).filter((f) => !alike.includes(f));
  assert.ok(needed.length > 50);
  assert.deepEqual(pictures(new URL('small/', ROOM)).sort(), needed.sort());
  for (const f of needed) assert.ok(statSync(new URL(`small/${f}`, ROOM)).size < statSync(new URL(f, ROOM)).size, f);
});
