import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, generateRound, demoTimes } from '../src/core/levels.js';

test('kolo má 5 různých časů správného typu', () => {
  for (const id of [1, 2, 3, 4]) {
    const q = generateRound(id);
    assert.equal(q.length, 5);
    assert.equal(new Set(q.map(t => `${t.h}:${t.m}`)).size, 5);
    assert.ok(q.every(t => t.h >= 1 && t.h <= 12 && LEVELS[id - 1].minutes.includes(t.m)));
  }
});
test('level 5 má každý typ aspoň jednou', () => {
  for (let i = 0; i < 50; i++) {
    const q = generateRound(5);
    assert.equal(q.length, 5);
    assert.equal(new Set(q.map(t => `${t.h}:${t.m}`)).size, 5);
    const mins = new Set(q.map(t => t.m));
    assert.deepEqual([...mins].sort((a, b) => a - b), [0, 15, 30, 45]);
  }
});
test('ukázka', () => {
  assert.equal(demoTimes(2).length, 2);
  assert.ok(demoTimes(2).every(t => t.m === 30));
  assert.deepEqual(demoTimes(5), []);
});
