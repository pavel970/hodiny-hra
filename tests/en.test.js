import { test } from 'node:test';
import assert from 'node:assert/strict';
import { timeToPhrase, timeToSentence } from '../src/core/phrase.js';
import { parseTimes, judge } from '../src/core/parse.js';
import { explainTime, lessonSteps, introSteps } from '../src/core/explain.js';

test('anglické věty o čase', () => {
  assert.equal(timeToPhrase(3, 0, 'en'), "three o'clock");
  assert.equal(timeToPhrase(3, 15, 'en'), 'quarter past three');
  assert.equal(timeToPhrase(3, 30, 'en'), 'half past three');
  assert.equal(timeToPhrase(3, 45, 'en'), 'quarter to four');
  assert.equal(timeToPhrase(12, 45, 'en'), 'quarter to one');
  assert.equal(timeToSentence(12, 0, 'en'), "It is twelve o'clock");
});

test('čeština zůstává výchozí', () => {
  assert.equal(timeToPhrase(3, 30), 'půl čtvrté');
  assert.deepEqual(parseTimes('půl čtvrté'), [{ h: 3, m: 30 }]);
});

const en = (text) => parseTimes(text, 'en');

test('anglické odpovědi: tradiční tvary', () => {
  assert.deepEqual(en("three o'clock"), [{ h: 3, m: 0 }]);
  assert.deepEqual(en("It's 3 o'clock"), [{ h: 3, m: 0 }]);
  assert.deepEqual(en('three'), [{ h: 3, m: 0 }]);
  assert.deepEqual(en('half past three'), [{ h: 3, m: 30 }]);
  assert.deepEqual(en('half three'), [{ h: 3, m: 30 }]);
  assert.deepEqual(en('a quarter past 3'), [{ h: 3, m: 15 }]);
  assert.deepEqual(en('quarter after three'), [{ h: 3, m: 15 }]);
  assert.deepEqual(en('quarter to four'), [{ h: 3, m: 45 }]);
  assert.deepEqual(en('quarter to one'), [{ h: 12, m: 45 }]);
  assert.deepEqual(en('it is a quarter till 4'), [{ h: 3, m: 45 }]);
});

test('anglické odpovědi: číselné tvary', () => {
  assert.deepEqual(en('3:30'), [{ h: 3, m: 30 }]);
  assert.deepEqual(en('three thirty'), [{ h: 3, m: 30 }]);
  assert.deepEqual(en('three fifteen'), [{ h: 3, m: 15 }]);
  assert.deepEqual(en('three forty-five'), [{ h: 3, m: 45 }]);
  assert.deepEqual(en('3 45'), [{ h: 3, m: 45 }]);
  assert.deepEqual(en('345'), [{ h: 3, m: 45 }]);
});

test('anglické odpovědi: záměny rozpoznávače a useknuté přepisy', () => {
  assert.deepEqual(en('quarter to for'), [{ h: 3, m: 45 }]);
  assert.deepEqual(en('quarter 2 4'), [{ h: 3, m: 45 }]);
  assert.deepEqual(en('half past ate'), [{ h: 8, m: 30 }]);
  assert.deepEqual(en('quarter past'), []);
  assert.deepEqual(en('half past'), []);
  assert.deepEqual(en('past three'), []);
  assert.deepEqual(en('hello there'), []);
});

test('judge v angličtině', () => {
  assert.equal(judge(['half past three'], { h: 3, m: 30 }, 'en'), 'correct');
  assert.equal(judge(['half past four'], { h: 3, m: 30 }, 'en'), 'wrong');
  assert.equal(judge(['banana'], { h: 3, m: 30 }, 'en'), 'unclear');
});

test('anglické vysvětlení', () => {
  assert.equal(introSteps('en').length, 3);
  const half = explainTime(3, 30, 'en');
  assert.equal(half[0].number, 6);
  assert.match(half[0].text, /half past/);
  assert.equal(half[1].number, 3);
  assert.equal(half[2].text, 'It is half past three.');
  const to = explainTime(3, 45, 'en');
  assert.equal(to[1].number, 4);
  assert.equal(to[2].text, 'It is quarter to four.');
  const l1 = lessonSteps(1, { intro: true, lang: 'en' });
  assert.equal(l1.at(-1).text, "Twelve o'clock.");
  assert.ok(lessonSteps(5, { lang: 'en' }).every((s) => !/[áčěířšžůú]/.test(s.text)));
});
