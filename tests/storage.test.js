import test from 'node:test';
import assert from 'node:assert/strict';
import { loadState, saveState, applyRound } from '../src/core/storage.js';

const mem = (init = {}) => ({
  d: { ...init },
  getItem(k) { return this.d[k] ?? null; },
  setItem(k, v) { this.d[k] = v; },
});

test('výchozí stav', () => assert.deepEqual(loadState(mem()), { stars: 0, unlocked: 1 }));
test('poškozený stav se nahradí výchozím', () => {
  assert.deepEqual(loadState(mem({ 'hodiny-hra-v1': '{nesmysl' })), { stars: 0, unlocked: 1 });
  assert.deepEqual(loadState(mem({ 'hodiny-hra-v1': '{"stars":"x","unlocked":99}' })), { stars: 0, unlocked: 1 });
  assert.deepEqual(loadState(mem({ 'hodiny-hra-v1': 'null' })), { stars: 0, unlocked: 1 });
});
test('úložiště, které hází chybu, hru neshodí', () => {
  const broken = { getItem() { throw new Error('zakázáno'); }, setItem() { throw new Error('plno'); } };
  assert.deepEqual(loadState(broken), { stars: 0, unlocked: 1 });
  assert.doesNotThrow(() => saveState(broken, { stars: 1, unlocked: 1 }));
});
test('uložení a načtení', () => {
  const s = mem(); saveState(s, { stars: 7, unlocked: 2 });
  assert.deepEqual(loadState(s), { stars: 7, unlocked: 2 });
});
test('applyRound přičítá a odemyká nejvýš do 5', () => {
  const passed = { stars: 10, firstTry: 5 }, failed = { stars: 4, firstTry: 2 };
  assert.deepEqual(applyRound({ stars: 3, unlocked: 1 }, 1, passed), { stars: 13, unlocked: 2 });
  assert.deepEqual(applyRound({ stars: 3, unlocked: 1 }, 1, failed), { stars: 7, unlocked: 1 });
  assert.deepEqual(applyRound({ stars: 0, unlocked: 5 }, 5, passed), { stars: 10, unlocked: 5 });
  assert.deepEqual(applyRound({ stars: 0, unlocked: 4 }, 1, passed), { stars: 10, unlocked: 4 });
});
