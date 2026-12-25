import test from 'node:test';
import assert from 'node:assert/strict';
import { handAngles } from '../src/ui/clock.js';

test('úhly ručiček', () => {
  assert.deepEqual(handAngles(3, 0), { hour: 90, minute: 0 });
  assert.deepEqual(handAngles(3, 30), { hour: 105, minute: 180 });
  assert.deepEqual(handAngles(12, 15), { hour: 7.5, minute: 90 });
  assert.deepEqual(handAngles(12, 45), { hour: 22.5, minute: 270 });
});
