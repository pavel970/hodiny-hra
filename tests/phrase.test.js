import test from 'node:test';
import assert from 'node:assert/strict';
import { timeToPhrase, timeToSentence } from '../src/core/phrase.js';

test('celá věta má správné sloveso', () => {
  assert.equal(timeToSentence(1, 0), 'Je jedna hodina');
  assert.equal(timeToSentence(3, 0), 'Jsou tři hodiny');
  assert.equal(timeToSentence(5, 0), 'Je pět hodin');
  assert.equal(timeToSentence(3, 30), 'Je půl čtvrté');
  assert.equal(timeToSentence(3, 15), 'Je čtvrt na čtyři');
  assert.equal(timeToSentence(3, 45), 'Je tři čtvrtě na čtyři');
});

test('celé hodiny se správným tvarem slova hodina', () => {
  assert.equal(timeToPhrase(1, 0), 'jedna hodina');
  assert.equal(timeToPhrase(2, 0), 'dvě hodiny');
  assert.equal(timeToPhrase(4, 0), 'čtyři hodiny');
  assert.equal(timeToPhrase(5, 0), 'pět hodin');
  assert.equal(timeToPhrase(12, 0), 'dvanáct hodin');
});
test('půl říká následující hodinu', () => {
  assert.equal(timeToPhrase(3, 30), 'půl čtvrté');
  assert.equal(timeToPhrase(1, 30), 'půl druhé');
  assert.equal(timeToPhrase(12, 30), 'půl jedné');
});
test('čtvrt a tři čtvrtě', () => {
  assert.equal(timeToPhrase(3, 15), 'čtvrt na čtyři');
  assert.equal(timeToPhrase(12, 15), 'čtvrt na jednu');
  assert.equal(timeToPhrase(3, 45), 'tři čtvrtě na čtyři');
  assert.equal(timeToPhrase(12, 45), 'tři čtvrtě na jednu');
});
