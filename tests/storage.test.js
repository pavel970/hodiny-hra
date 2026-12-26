import test from 'node:test';
import assert from 'node:assert/strict';
import { loadState, saveState, addStars, unlockNext } from '../src/core/storage.js';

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
test('hvězdičky se přičítají hned a nikdy neubývají', () => {
  assert.deepEqual(addStars({ stars: 3, unlocked: 2 }, 2), { stars: 5, unlocked: 2 });
  assert.deepEqual(addStars({ stars: 3, unlocked: 2 }, 0), { stars: 3, unlocked: 2 });
  assert.deepEqual(addStars({ stars: 3, unlocked: 2 }, -4), { stars: 3, unlocked: 2 });
});
test('unlockNext odemyká po úspěšném kole, nejvýš do poslední úrovně, a hvězdičky nemění', () => {
  const passed = { stars: 10, firstTry: 4 }, failed = { stars: 4, firstTry: 3 };
  assert.deepEqual(unlockNext({ stars: 3, unlocked: 1 }, 1, passed), { stars: 3, unlocked: 2 });
  assert.deepEqual(unlockNext({ stars: 3, unlocked: 1 }, 1, failed), { stars: 3, unlocked: 1 });
  assert.deepEqual(unlockNext({ stars: 0, unlocked: 7 }, 7, passed), { stars: 0, unlocked: 7 });
  assert.deepEqual(unlockNext({ stars: 0, unlocked: 4 }, 1, passed), { stars: 0, unlocked: 4 });
});
