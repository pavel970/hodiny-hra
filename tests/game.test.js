import test from 'node:test';
import assert from 'node:assert/strict';
import { createRound, answer, roundPassed } from '../src/core/game.js';

const Q = [1, 2, 3, 4, 5].map(h => ({ h, m: 0 }));
const play = (outcomes) => outcomes.reduce((r, o) => answer(r, o).round, createRound(Q));

test('správně napoprvé dává 2 hvězdičky', () => {
  const { round, event, starsWon } = answer(createRound(Q), 'correct');
  assert.deepEqual([event, starsWon, round.index, round.firstTry], ['correct', 2, 1, 1]);
});
test('druhý pokus dává 1 hvězdičku a nepočítá se jako napoprvé', () => {
  const r = play(['wrong', 'correct']);
  assert.deepEqual([r.stars, r.firstTry, r.index, r.phase], [1, 0, 1, 'first']);
});
test('dvakrát špatně odhalí odpověď, zopakování dává 1', () => {
  assert.equal(answer(play(['wrong']), 'wrong').event, 'reveal');
  const r = play(['wrong', 'wrong', 'correct']);
  assert.deepEqual([r.stars, r.index], [1, 1]);
});
test('špatné zopakování jde dál bez hvězdiček', () => {
  const res = answer(play(['wrong', 'wrong']), 'wrong');
  assert.deepEqual([res.event, res.starsWon, res.round.index], ['skip', 0, 1]);
});
test('nerozuměl nic nemění', () => {
  const before = play(['wrong']);
  const res = answer(before, 'unclear');
  assert.equal(res.event, 'again');
  assert.deepEqual(res.round, before);
});
test('uznání rodičem platí jako správně', () => {
  assert.equal(play(['parent']).firstTry, 1);
});
test('konec kola a odemčení', () => {
  const r = play(['correct', 'correct', 'correct', 'correct', 'wrong', 'correct']);
  assert.ok(r.done); assert.equal(r.stars, 9); assert.ok(roundPassed(r));
  const r2 = play(['correct', 'correct', 'correct', 'wrong', 'correct', 'wrong', 'correct']);
  assert.ok(r2.done); assert.ok(!roundPassed(r2));
});
test('answer nemění vstup', () => {
  const r = createRound(Q); answer(r, 'correct');
  assert.equal(r.index, 0);
});
test('po konci kola už odpověď nic nemění', () => {
  const r = play(['correct', 'correct', 'correct', 'correct', 'correct']);
  const res = answer(r, 'correct');
  assert.equal(res.starsWon, 0);
  assert.equal(res.round.stars, 10);
});
