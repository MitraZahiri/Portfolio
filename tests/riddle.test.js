import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { code, dots, parse, READINGS } from '../src/oled.js';
import { createRiddle, PIECES, POETS } from '../src/riddle.js';

const folder = new URL('../src/oled/', import.meta.url);
const read = (name) => parse(readFileSync(new URL(`${name}.h`, folder), 'utf8'));

test('every picture is real code from OLED2C and can be read back', () => {
  for (const file of readdirSync(folder)) {
    const picture = read(file.slice(0, -2));
    const lit = dots(picture).reduce((a, b) => a + b, 0) / (picture.w * picture.h);
    assert.ok(lit > 0.03 && lit < 0.9, `${file}: ${lit}`);
    assert.equal(code(picture, 80).join('').match(/0x/g).length, picture.bytes.length);
  }
});

test('the first dot is the highest bit, and every wrong reading looks different', () => {
  const small = { w: 8, h: 2, bytes: Uint8Array.of(0b10000000, 0b00000011) };
  assert.deepEqual([...dots(small)], [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1]);
  for (const name of ['word1', 'word2', 'word3']) assert.equal(new Set(Object.keys(READINGS).map((r) => dots(read(name), r).join(''))).size, 4);
});

test('all three pieces, then the right poet: the door opens, and nothing is ever lost', () => {
  const r = createRiddle();
  assert.ok(PIECES.every((p) => r.reading(p) !== 'right'));
  assert.equal(r.answer('rumi'), false); // not before the line can be read
  let news;
  for (const [i, p] of PIECES.entries()) {
    assert.equal(r.hint(), p);
    for (let k = 0; k < 4 && r.reading(p) !== 'right'; k++) news = r.turn(p);
    assert.equal(news, i === 2 ? 'whole' : 'right');
    assert.equal(r.turn(p), null); // it stays
  }
  assert.equal(r.hint(), 'door');
  assert.deepEqual(POETS.map((p) => r.answer(p)), [false, false, true]);
  assert.ok(r.open);
  r.answer('hafez');
  assert.ok(r.open);
  assert.equal(r.hint(), null);
});
