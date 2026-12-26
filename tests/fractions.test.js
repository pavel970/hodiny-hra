import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRACTIONS_LEVEL, generateRound } from '../src/core/levels.js';
import { parseFraction, judgeFraction, foodSentence, foodQuestion, fractionLesson, foodOf } from '../src/core/fractions.js';
import { lessonSteps, explainTime } from '../src/core/explain.js';

test('kolo s jídlem: každý díl aspoň jednou', () => {
  for (let i = 0; i < 20; i++) {
    const q = generateRound(FRACTIONS_LEVEL);
    assert.equal(q.length, 5);
    assert.deepEqual([...new Set(q.map((t) => t.m))].sort((a, b) => a - b), [0, 15, 30, 45]);
    assert.ok(q.every((t) => ['pizza', 'cake'].includes(foodOf(t))));
  }
});

test('české odpovědi', () => {
  assert.equal(parseFraction('půlka'), 30);
  assert.equal(parseFraction('půl pizzy'), 30);
  assert.equal(parseFraction('polovina'), 30);
  assert.equal(parseFraction('čtvrtka koláče'), 15);
  assert.equal(parseFraction('čtvrtina'), 15);
  assert.equal(parseFraction('tři čtvrtě'), 45);
  assert.equal(parseFraction('tři čtvrtiny pizzy'), 45);
  assert.equal(parseFraction('3/4'), 45);
  assert.equal(parseFraction('celá pizza'), 0);
  assert.equal(parseFraction('celý'), 0);
  assert.equal(parseFraction('banán'), null);
});

test('anglické odpovědi', () => {
  assert.equal(parseFraction('a half', 'en'), 30);
  assert.equal(parseFraction('half of the pizza', 'en'), 30);
  assert.equal(parseFraction('a quarter', 'en'), 15);
  assert.equal(parseFraction('three quarters', 'en'), 45);
  assert.equal(parseFraction('the whole cake', 'en'), 0);
  assert.equal(parseFraction('banana', 'en'), null);
});

test('vyhodnocení odpovědi', () => {
  assert.equal(judgeFraction(['půlka'], { h: 1, m: 30 }), 'correct');
  assert.equal(judgeFraction(['čtvrtka'], { h: 1, m: 30 }), 'wrong');
  assert.equal(judgeFraction(['tři čtvrtě'], { h: 1, m: 15 }), 'wrong');
  assert.equal(judgeFraction(['ahoj'], { h: 1, m: 30 }), 'unclear');
  assert.equal(judgeFraction(['three quarters'], { h: 2, m: 45 }, 'en'), 'correct');
});

test('věty a otázky o jídle', () => {
  assert.equal(foodSentence({ h: 1, m: 30 }), 'To je půlka pizzy');
  assert.equal(foodSentence({ h: 2, m: 45 }), 'To jsou tři čtvrtě koláče');
  assert.equal(foodSentence({ h: 2, m: 0 }, 'en'), 'This is a whole cake');
  assert.equal(foodQuestion({ h: 1, m: 15 }), 'Kolik je tu pizzy?');
  assert.equal(foodQuestion({ h: 2, m: 15 }, 'en'), 'How much cake is here?');
});

test('lekce ukáže celou, půlku, čtvrtku a tři čtvrtě', () => {
  assert.deepEqual(fractionLesson().slice(0, 4).map((s) => s.m), [0, 30, 15, 45]);
  assert.deepEqual(lessonSteps(FRACTIONS_LEVEL, { intro: true }), fractionLesson());
  assert.ok(fractionLesson('en').every((s) => !/[áčěířšžůú]/.test(s.text)));
});

test('vysvětlení hodin ukazuje díl na ciferníku', () => {
  assert.equal(explainTime(3, 30)[0].slice, 30);
  assert.equal(explainTime(3, 15)[0].slice, 15);
  assert.equal(explainTime(3, 45, 'en')[0].slice, 45);
  assert.equal(explainTime(3, 0)[0].slice ?? null, null);
});
