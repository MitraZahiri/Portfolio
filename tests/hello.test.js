import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HELLO, schedule, screenAt, SHOWN } from '../src/hello.js';

test('every hello is typed, answered, and then the head comes', () => {
  const { starts, typed, dreamt, round } = schedule();
  assert.equal(starts.length, HELLO.length);
  assert.deepEqual([...starts].sort((a, b) => a - b), starts);
  for (const [i, [, code, answer]] of HELLO.entries()) {
    const end = (starts[i + 1] ?? typed) - 0.01;
    const { lines, head } = screenAt(end);
    assert.equal(head, 0);
    assert.equal(lines.at(-1).text, answer);
    assert.equal(lines.at(-2).text, code);
  }
  assert.equal(screenAt(dreamt - 0.01).head, 1);
  assert.equal(screenAt(dreamt + 0.01).picture, 0);
  assert.equal(screenAt(round - 0.01).picture, SHOWN.length - 1); // and pictures that are made of code
  assert.equal(screenAt(round + 0.01).head, 0);
});

test('the screen never holds more lines than fit', () => {
  for (let t = 0; t < schedule().round; t += 0.1) assert.ok(screenAt(t).lines.length <= 9);
});
