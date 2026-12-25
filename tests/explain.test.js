import test from 'node:test';
import assert from 'node:assert/strict';
import { introSteps, explainTime } from '../src/core/explain.js';

test('úvod představí obě ručičky podle velikosti a barvy', () => {
  const steps = introSteps();
  assert.deepEqual(steps.map((s) => s.hand), ['both', 'hour', 'minute']);
  assert.match(steps[1].text, /Malá červená ručička/);
  assert.match(steps[2].text, /Velká modrá ručička/);
});
test('celá hodina: velká na dvanáctce, malá na čísle hodiny', () => {
  assert.deepEqual(explainTime(3, 0), [
    { hand: 'minute', number: 12, text: 'Velká modrá ručička ukazuje nahoru na dvanáctku. To je celá hodina.' },
    { hand: 'hour', number: 3, text: 'Malá červená ručička ukazuje na trojku.' },
    { hand: 'both', number: null, text: 'Jsou tři hodiny.' },
  ]);
});
test('půl: velká na šestce, malá jde k další hodině', () => {
  assert.deepEqual(explainTime(3, 30), [
    { hand: 'minute', number: 6, text: 'Velká modrá ručička ukazuje dolů na šestku. To je půl.' },
    { hand: 'hour', number: 4, text: 'Malá červená ručička jde ke čtyřce. Je v půlce cesty.' },
    { hand: 'both', number: null, text: 'Je půl čtvrté.' },
  ]);
});
test('čtvrt a tři čtvrtě', () => {
  const q = explainTime(3, 15);
  assert.deepEqual([q[0].number, q[1].number], [3, 4]);
  assert.equal(q[0].text, 'Velká modrá ručička ukazuje doprava na trojku. To je čtvrt.');
  assert.equal(q[1].text, 'Malá červená ručička jde ke čtyřce. Ušla jen kousek.');
  assert.equal(q[2].text, 'Je čtvrt na čtyři.');
  const t = explainTime(3, 45);
  assert.deepEqual([t[0].number, t[1].number], [9, 4]);
  assert.equal(t[0].text, 'Velká modrá ručička ukazuje doleva na devítku. To je tři čtvrtě.');
  assert.equal(t[1].text, 'Malá červená ručička jde ke čtyřce. Už je skoro tam.');
});
test('přes dvanáctku se jde k jedničce', () => {
  const s = explainTime(12, 30);
  assert.equal(s[1].number, 1);
  assert.equal(s[1].text, 'Malá červená ručička jde k jedničce. Je v půlce cesty.');
  assert.equal(explainTime(11, 45)[1].text, 'Malá červená ručička jde ke dvanáctce. Už je skoro tam.');
});
