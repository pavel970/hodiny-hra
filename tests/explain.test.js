import test from 'node:test';
import assert from 'node:assert/strict';
import { introSteps, explainTime, lessonSteps } from '../src/core/explain.js';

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
    { hand: 'minute', number: 6, slice: 30, text: 'Velká modrá ručička ukazuje dolů na šestku. To je půl.' },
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

const at = (steps) => steps.map((s) => `${s.at.h}:${s.at.m}`);

test('lekce 1: úvod a pak hodiny oběhnou všech dvanáct celých hodin', () => {
  const steps = lessonSteps(1, { intro: true });
  assert.equal(steps.length, 3 + 1 + 12);
  assert.deepEqual(at(steps.slice(0, 3)), ['10:10', '10:10', '10:10']);
  assert.deepEqual(steps[3], { at: { h: 12, m: 0 }, hand: 'minute', number: 12, quick: false,
    text: 'Když velká modrá ručička ukazuje nahoru na dvanáctku, je celá hodina.' });
  const count = steps.slice(4);
  assert.deepEqual(count.map((s) => s.number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(at(count), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => `${h}:0`));
  assert.ok(count.every((s) => s.hand === 'hour' && s.quick));
  assert.equal(count[0].text, 'Jedna hodina.');
  assert.equal(count[2].text, 'Tři hodiny.');
  assert.equal(count[11].text, 'Dvanáct hodin.');
});
test('lekce bez úvodu úvod vynechá', () => {
  assert.equal(lessonSteps(1).length, 1 + 12);
});
test('lekce 2 až 4: velká ručička vyjede z celé hodiny', () => {
  const steps = lessonSteps(2);
  assert.equal(steps.length, 2 * 4);
  assert.deepEqual(at(steps.slice(0, 4)), ['3:0', '3:30', '3:30', '3:30']);
  assert.equal(steps[0].text, 'Jsou tři hodiny. Velká ručička teď pojede dál.');
  assert.equal(steps[1].text, 'Velká modrá ručička ukazuje dolů na šestku. To je půl.');
  assert.equal(steps[3].text, 'Je půl čtvrté.');
  assert.deepEqual(at(lessonSteps(4).slice(4, 6)), ['8:0', '8:45']);
});
test('lekce 5: jedna hodina v kuse od celé přes čtvrt, půl a tři čtvrtě k další celé', () => {
  const steps = lessonSteps(5);
  assert.deepEqual([...new Set(at(steps))], ['3:0', '3:15', '3:30', '3:45', '4:0']);
  assert.equal(steps.at(-1).text, 'Jsou čtyři hodiny.');
});
