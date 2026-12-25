import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTimes, judge } from '../src/core/parse.js';

const has = (text, h, m) =>
  assert.ok(parseTimes(text).some(t => t.h === h && t.m === m), `${text} → ${h}:${m}`);
const hasNot = (text, h, m) =>
  assert.ok(!parseTimes(text).some(t => t.h === h && t.m === m), `${text} nemá být ${h}:${m}`);

test('celé hodiny', () => {
  has('tři hodiny', 3, 0); has('Jsou tři hodiny', 3, 0); has('tři', 3, 0);
  has('jedna hodina', 1, 0); has('3 hodiny', 3, 0); has('3:00', 3, 0);
  has('dvanáct hodin', 12, 0); has('patnáct hodin', 3, 0); has('15:00', 3, 0);
});
test('půl', () => {
  has('půl čtvrté', 3, 30); has('je půl čtvrté', 3, 30); has('půl 4', 3, 30);
  has('půl jedné', 12, 30); has('půl druhé', 1, 30);
  has('tři třicet', 3, 30); has('3:30', 3, 30); has('15:30', 3, 30);
  has('tři hodiny třicet minut', 3, 30);
  hasNot('půl čtvrté', 4, 0); hasNot('půl čtvrté', 3, 15);
});
test('čtvrt', () => {
  has('čtvrt na čtyři', 3, 15); has('čtvrt na 4', 3, 15); has('čtvrt na jednu', 12, 15);
  has('tři patnáct', 3, 15); has('3:15', 3, 15);
  hasNot('čtvrt na čtyři', 4, 0);
});
test('tři čtvrtě', () => {
  has('tři čtvrtě na čtyři', 3, 45); has('třičtvrtě na čtyři', 3, 45);
  has('3/4 na 4', 3, 45); has('tři čtvrtě na jednu', 12, 45);
  has('tři čtyřicet pět', 3, 45); has('3:45', 3, 45);
  hasNot('tři čtvrtě na čtyři', 3, 0); hasNot('tři čtvrtě na čtyři', 3, 15);
  hasNot('tři čtvrtě na čtyři', 4, 0);
});
test('velikost písmen a interpunkce nevadí', () => {
  has('Půl čtvrté.', 3, 30); has('ČTVRT NA ČTYŘI!', 3, 15);
});
test('text bez času', () => {
  assert.deepEqual(parseTimes('nevím'), []);
  assert.deepEqual(parseTimes(''), []);
});
test('judge', () => {
  assert.equal(judge(['pult čtvrté', 'půl čtvrté'], { h: 3, m: 30 }), 'correct');
  assert.equal(judge(['pět hodin'], { h: 3, m: 0 }), 'wrong');
  assert.equal(judge(['nevím', 'ahoj'], { h: 3, m: 0 }), 'unclear');
  assert.equal(judge([], { h: 3, m: 0 }), 'unclear');
  assert.equal(judge(['je tři ne čtyři hodiny'], { h: 4, m: 0 }), 'correct');
});

const only = (text, h, m) => assert.deepEqual(parseTimes(text), [{ h, m }], text);

test('hovorové tvary hodin', () => {
  only('půl čtvrtý', 3, 30); only('půl jedný', 12, 30); only('půl čtvrtej', 3, 30);
  only('půl pátý', 4, 30); only('čtvrt na čtyry', 3, 15); only('tři čtvrtě na čtyry', 3, 45);
});
test('varianty tři čtvrtě', () => {
  only('tři čtvrti na čtyři', 3, 45); only('tři čtvrté na čtyři', 3, 45); only('3 čtvrti na 4', 3, 45);
});
test('zlomky místo slov', () => {
  only('1/2 4', 3, 30); only('½ 4', 3, 30); only('1/4 na 4', 3, 15); only('¼ na 4', 3, 15);
});
test('useknutý přepis není odpověď', () => {
  assert.deepEqual(parseTimes('čtvrt na'), []);
  assert.deepEqual(parseTimes('na čtyři'), []);
  assert.deepEqual(parseTimes('půl'), []);
  assert.deepEqual(parseTimes('půl hmm čtyři'), []);
  assert.equal(judge(['na čtyři'], { h: 3, m: 15 }), 'unclear');
});
test('slepené číslice a spojky', () => {
  only('330', 3, 30); only('315', 3, 15); only('345', 3, 45); only('1230', 12, 30); only('300', 3, 0);
  only('tři hodiny a třicet minut', 3, 30); only('3 h 30 min', 3, 30);
  only('tři čtyřicetpět', 3, 45); only('tři a půl', 3, 30);
});
