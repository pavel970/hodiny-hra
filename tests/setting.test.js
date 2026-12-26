import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickOptions, dragHour, dragMinute, nearestHand } from '../src/core/setting.js';
import { LEVELS, generateRound } from '../src/core/levels.js';
import { unlockNext, loadState } from '../src/core/storage.js';

const key = (t) => `${t.h}:${t.m}`;

test('výběr: tři různé hodiny, správné mezi nimi', () => {
  for (let h = 1; h <= 12; h++) {
    for (const m of [0, 15, 30, 45]) {
      const options = pickOptions({ h, m });
      assert.equal(options.length, 3);
      assert.equal(new Set(options.map(key)).size, 3, `${h}:${m}`);
      assert.ok(options.some((t) => t.h === h && t.m === m));
      assert.ok(options.every((t) => t.h >= 1 && t.h <= 12 && [0, 15, 30, 45].includes(t.m)));
    }
  }
});

test('výběr nabízí častou chybu: čtvrt na osm není po osmé', () => {
  assert.ok(pickOptions({ h: 7, m: 15 }).some((t) => t.h === 8 && t.m === 15));
  assert.ok(pickOptions({ h: 12, m: 45 }).some((t) => t.h === 1 && t.m === 45));
  // u celé hodiny prohozené ručičky: tři hodiny × čtvrt na jednu
  assert.ok(pickOptions({ h: 3, m: 0 }).some((t) => t.h === 12 && t.m === 15));
});

test('tažení malé ručičky nastaví čas po čtvrthodinách', () => {
  assert.deepEqual(dragHour(90), { h: 3, m: 0 });
  assert.deepEqual(dragHour(105), { h: 3, m: 30 });
  assert.deepEqual(dragHour(98), { h: 3, m: 15 });
  assert.deepEqual(dragHour(0), { h: 12, m: 0 });
  assert.deepEqual(dragHour(359), { h: 12, m: 0 });
  assert.deepEqual(dragHour(-30), { h: 11, m: 0 });
});

test('tažení velké ručičky skáče po čtvrtinách a přes dvanáctku mění hodinu', () => {
  assert.deepEqual(dragMinute({ h: 3, m: 0 }, 92), { h: 3, m: 15 });
  assert.deepEqual(dragMinute({ h: 3, m: 15 }, 175), { h: 3, m: 30 });
  assert.deepEqual(dragMinute({ h: 3, m: 45 }, 355), { h: 4, m: 0 });
  assert.deepEqual(dragMinute({ h: 3, m: 0 }, 268), { h: 2, m: 45 });
  assert.deepEqual(dragMinute({ h: 12, m: 45 }, 2), { h: 1, m: 0 });
  assert.deepEqual(dragMinute({ h: 1, m: 0 }, 270), { h: 12, m: 45 });
});

test('pozná, kterou ručičku dítě chytilo', () => {
  assert.equal(nearestHand({ h: 3, m: 0 }, 85), 'hour');
  assert.equal(nearestHand({ h: 3, m: 0 }, 10), 'minute');
  assert.equal(nearestHand({ h: 12, m: 0 }, 0), 'minute');
});

test('nové úrovně 6 a 7 navazují na hodiny a odemykají se', () => {
  assert.deepEqual(LEVELS.slice(5).map((l) => [l.id, l.kind]), [[6, 'pick'], [7, 'set']]);
  assert.equal(generateRound(7).length, 5);
  const passed = { firstTry: 5 };
  assert.equal(unlockNext({ stars: 0, unlocked: 5 }, 5, passed).unlocked, 6);
  assert.equal(unlockNext({ stars: 0, unlocked: 7 }, 7, passed).unlocked, 7);
  const stored = { getItem: () => JSON.stringify({ stars: 3, unlocked: 7 }) };
  assert.equal(loadState(stored).unlocked, 7);
});
