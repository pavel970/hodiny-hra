import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NUMBERS_LEVEL, generateRound } from '../src/core/levels.js';
import { numberSentence } from '../src/core/phrase.js';
import { lessonSteps } from '../src/core/explain.js';
import { judge } from '../src/core/parse.js';

test('úroveň s čísly: pět různých čísel od 1 do 12', () => {
  assert.equal(NUMBERS_LEVEL, 0);
  for (let i = 0; i < 20; i++) {
    const q = generateRound(NUMBERS_LEVEL);
    assert.equal(q.length, 5);
    assert.equal(new Set(q.map((t) => t.h)).size, 5);
    assert.ok(q.every((t) => t.h >= 1 && t.h <= 12 && t.m === 0));
  }
});

test('věta o čísle', () => {
  assert.equal(numberSentence(3), 'To je číslo tři');
  assert.equal(numberSentence(12, 'en'), 'This is number twelve');
});

test('lekce čísel odpočítá jedna až dvanáct a ručičky nezmiňuje', () => {
  for (const lang of ['cs', 'en']) {
    const steps = lessonSteps(NUMBERS_LEVEL, { intro: true, lang });
    assert.equal(steps.length, 13);
    assert.deepEqual(steps.slice(1).map((s) => s.number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    assert.ok(steps.every((s) => !/ručič|hand/i.test(s.text)));
  }
  assert.equal(lessonSteps(NUMBERS_LEVEL)[3].text, 'Tři.');
  assert.equal(lessonSteps(NUMBERS_LEVEL, { lang: 'en' })[3].text, 'Three.');
});

test('číslo se pozná ze slova i z číslice', () => {
  assert.equal(judge(['tři'], { h: 3, m: 0 }), 'correct');
  assert.equal(judge(['3'], { h: 3, m: 0 }), 'correct');
  assert.equal(judge(['dvanáct'], { h: 12, m: 0 }), 'correct');
  assert.equal(judge(['pět'], { h: 3, m: 0 }), 'wrong');
  assert.equal(judge(['seven'], { h: 7, m: 0 }, 'en'), 'correct');
});
