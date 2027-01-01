import assert from 'node:assert/strict';
import { test } from 'node:test';
import { forFingers, profile } from '../src/device.js';

test('a computer keeps everything it had', () => {
  assert.deepEqual(profile({ coarse: false, dpr: 2, memory: 4, cores: 2 }), { touch: false, small: false, sharp: 1.75, least: 0.75, lush: 1, sharpness: 8, shadow: 1024, patience: 90 });
});

test('a phone gets small pictures, and fewer pixels than its screen has', () => {
  const phone = profile({ coarse: true, dpr: 3 });
  assert.ok(phone.touch && phone.small);
  assert.ok(phone.sharp <= 1.5 && phone.sharp > phone.least);
});

test('a weak phone gets less than a strong one', () => {
  const [weak, strong] = [profile({ coarse: true, dpr: 3, memory: 2, cores: 8 }), profile({ coarse: true, dpr: 3, memory: 8, cores: 8 })];
  for (const x of ['sharp', 'least', 'lush']) assert.ok(weak[x] < strong[x], x);
});

test('an iPhone does not say how much memory it has, and still gets a phone', () => {
  assert.equal(profile({ coarse: true, dpr: 3, memory: undefined, cores: 6 }).small, true);
});

test('no key is named on a phone', () => {
  assert.equal(forFingers('Press E to lift the shutter, then run'), 'Tap to lift the shutter, then run');
  assert.equal(forFingers('Press E quickly to pull the chain'), 'Tap quickly to pull the chain');
  assert.equal(forFingers('Hold E to turn the valve'), 'Hold the button to turn the valve');
  assert.equal(forFingers('The duck is in your bag. Press its number to throw it.'), 'The duck is in your bag. Tap its picture to throw it.');
  assert.equal(forFingers('Press 1 to 4 to throw a toy from your bag.'), 'Tap its picture to throw a toy from your bag.');
  assert.equal(forFingers('The factory is awake.'), 'The factory is awake.');
});
