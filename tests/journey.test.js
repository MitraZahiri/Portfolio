import test from 'node:test';
import assert from 'node:assert/strict';
import { createJourney } from '../src/journey.js';

const run = (j, seconds) => { for (let t = 0; t < seconds; t += 1 / 60) j.update(1 / 60); };

test('the gate stays shut until the room is ready', () => {
  const j = createJourney(0.5);
  for (let i = 0; i < 40; i++) j.wheel(100);
  run(j, 5);
  assert.equal(j.at, 0.5);
  assert.ok(j.waiting);
  j.unlock();
  for (let i = 0; i < 40; i++) j.wheel(100);
  run(j, 5);
  assert.ok(j.done);
});

test('the wheel can turn back, but never past the start', () => {
  const j = createJourney();
  j.wheel(300);
  run(j, 4);
  assert.ok(j.at > 0.2);
  for (let i = 0; i < 9; i++) j.wheel(-100);
  run(j, 4);
  assert.equal(j.at, 0);
});

test('lines and pixels go about as far', () => {
  const a = createJourney();
  const b = createJourney();
  a.wheel(100, 0);
  b.wheel(3, 1);
  run(a, 4);
  run(b, 4);
  assert.ok(Math.abs(a.at - b.at) < 0.01);
});

test('one press goes the whole way, waiting at the gate if it must', () => {
  const j = createJourney();
  j.glide();
  run(j, 8);
  assert.ok(j.waiting);
  j.unlock();
  run(j, 8);
  assert.ok(j.done);
});

test('the way out runs by itself, and then the wheel leads back in', () => {
  const j = createJourney();
  j.unlock();
  j.jump();
  assert.ok(j.done);
  j.leave();
  assert.ok(!j.done);
  run(j, 1);
  j.wheel(300); // someone still holds a key: it does not stop the ride
  assert.ok(j.leaving);
  run(j, 10);
  assert.equal(j.at, 0);
  assert.ok(!j.leaving);
  for (let i = 0; i < 20; i++) j.wheel(100);
  run(j, 5);
  assert.ok(j.done);
});
