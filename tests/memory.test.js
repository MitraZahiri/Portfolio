import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMemory, pack, unpack } from '../src/memory.js';

const drawing = (colour = '#d8261c') => [{ colour, size: 0.035, points: [[0.1, 0.2], [0.1001, 0.2], [0.5, 0.25]] }];
const shelf = (room = Infinity) => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem(k, v) { if (v.length > room) throw new Error('full'); m.set(k, v); } }; };

test('a drawing comes back as it was, without the points that lie on each other', () => {
  const [stroke] = unpack(pack(drawing()));
  assert.deepEqual(stroke, { colour: '#d8261c', size: 0.035, points: [[0.1, 0.2], [0.5, 0.25]] });
});

test('it is still there on the next visit, the newest first, and only so many', () => {
  const place = shelf();
  const memory = createMemory(place);
  assert.equal(memory.keep([]), false);
  for (let i = 0; i < 15; i++) assert.ok(memory.keep(drawing(`#0000${String(i).padStart(2, '0')}`)));
  const again = createMemory(place).drawings;
  assert.equal(again.length, 12);
  assert.equal(again[0][0].colour, '#000014');
});

test('a full, a missing or a broken storage is no reason to stop', () => {
  const full = shelf(80);
  const memory = createMemory(full);
  for (let i = 0; i < 5; i++) assert.ok(memory.keep(drawing()));
  assert.ok(createMemory(full).drawings.length >= 1);
  const none = createMemory(null);
  assert.equal(none.keep(drawing()), false);
  assert.equal(none.drawings.length, 1);
  for (const junk of ['{', '5', '[[["red",3,1,2]],[["#ffffff",3,1,"x"]],7]']) assert.equal(createMemory({ getItem: () => junk, setItem() {} }).drawings.length, 0);
});
