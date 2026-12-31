import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createMemory, pack } from '../src/memory.js';
import { createService, LARGEST, MOST } from '../src/service.js';

const stroke = (x) => [{ colour: '#d8261c', size: 0.035, points: [[x, 0.2], [0.5, 0.25]] }];
const rules = readFileSync(new URL('../tools/service/firestore.rules', import.meta.url), 'utf8');

test('without a project there is no service', () => assert.equal(createService({ project: '', key: '' }), null));

test('a drawing goes into waiting only, and it is all that is sent', async () => {
  const sent = [];
  const s = createService({ project: 'p', key: 'k' }, async (url, o) => { sent.push([url, JSON.parse(o.body), o.headers]); return { ok: true, json: async () => ({}) }; });
  await s.send(pack(stroke(0.1)));
  const [[url, { writes: [w] }, headers]] = sent;
  assert.match(url, /^https:\/\/firestore\.googleapis\.com\/v1\/projects\/p\/.*:commit\?key=k$/);
  assert.match(w.update.name, /\/waiting\/[\w-]+$/);
  assert.deepEqual(Object.keys(w.update.fields), ['drawing']);
  assert.equal(headers.Authorization, undefined);
  await assert.rejects(s.send([['#d8261c', 35, ...Array.from({ length: LARGEST }, () => 1)]]));
  assert.equal(sent.length, 1);
});

test('the rules and the code agree on what a drawing is', () => {
  assert.ok(rules.includes(`size() <= ${LARGEST}`) && rules.includes(`limit <= ${MOST}`));
  const pattern = new RegExp(rules.match(/matches\('(.*)'\)/)[1].replaceAll('\\\\', '\\'));
  assert.ok(pattern.test(JSON.stringify(pack([...stroke(-0.01), ...stroke(0.3)]))));
  for (const bad of ['[["#d8261c",1,1,1],["hello world"]]', '"text"', '[["#d8261c",1,"<b>"]]', '[]']) assert.ok(!pattern.test(bad), bad);
});

test('the own drawing comes first, others take turns, and nobody is there twice', () => {
  const others = [1, 2, 3, 4, 5].map((n) => pack(stroke(n / 10)));
  const m = createMemory(null, [...others, 'junk']);
  assert.equal(m.places(4, 0).length, 4);
  m.keep(stroke(0.1)); // the same as one that is shared already
  const x = (round) => m.places(4, round).map((d) => d[0].points[0][0]);
  assert.deepEqual(x(0), [0.1, 0.2, 0.3, 0.4]);
  assert.deepEqual(x(1), [0.1, 0.5, 0.2, 0.3]);
  assert.equal(createMemory(null).places(4, 3).length, 0);
});
