// Vysvětlení pro malé dítě: co která ručička ukazuje.
// Každý krok říká, kterou ručičku zvýraznit (hand), které číslo na ciferníku
// rozsvítit (number) a co k tomu říct (text).

import { timeToPhrase, timeToSentence } from './phrase.js';
import { demoTimes } from './levels.js';

// „ukazuje na trojku"
const ONTO = ['jedničku', 'dvojku', 'trojku', 'čtyřku', 'pětku', 'šestku', 'sedmičku', 'osmičku', 'devítku', 'desítku', 'jedenáctku', 'dvanáctku'];
// „jde ke čtyřce"
const TOWARDS = ['k jedničce', 'ke dvojce', 'k trojce', 'ke čtyřce', 'k pětce', 'k šestce', 'k sedmičce', 'k osmičce', 'k devítce', 'k desítce', 'k jedenáctce', 'ke dvanáctce'];

const BIG = 'Velká modrá ručička';
const SMALL = 'Malá červená ručička';

const MINUTE_HAND = {
  0: { number: 12, text: `${BIG} ukazuje nahoru na dvanáctku. To je celá hodina.` },
  15: { number: 3, text: `${BIG} ukazuje doprava na trojku. To je čtvrt.` },
  30: { number: 6, text: `${BIG} ukazuje dolů na šestku. To je půl.` },
  45: { number: 9, text: `${BIG} ukazuje doleva na devítku. To je tři čtvrtě.` },
};
const HOW_FAR = { 15: 'Ušla jen kousek.', 30: 'Je v půlce cesty.', 45: 'Už je skoro tam.' };

export function introSteps() {
  return [
    { hand: 'both', number: null, text: 'Hodiny mají dvě ručičky.' },
    { hand: 'hour', number: null, text: `${SMALL} ukazuje hodiny.` },
    { hand: 'minute', number: null, text: `${BIG} ukazuje minuty.` },
  ];
}

export function explainTime(h, m) {
  const next = (h % 12) + 1;
  const hourStep = m === 0
    ? { hand: 'hour', number: h, text: `${SMALL} ukazuje na ${ONTO[h - 1]}.` }
    : { hand: 'hour', number: next, text: `${SMALL} jde ${TOWARDS[next - 1]}. ${HOW_FAR[m]}` };
  return [
    { hand: 'minute', ...MINUTE_HAND[m] },
    hourStep,
    { hand: 'both', number: null, text: `${timeToSentence(h, m)}.` },
  ];
}

// --- lekce: ukázka na začátku levelu a po ťuknutí na žárovku ---------------
// Učí se pohybem: ručičky jedou dopředu a hra říká, co se děje.
// Každý krok má navíc `at` (čas, na který se mají ručičky přesunout)
// a `quick` (krátká pauza, při odpočítávání hodin).

const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const placed = (at, steps, quick = false) => steps.map((s) => ({ at, quick, ...s }));

// hodiny oběhnou všech dvanáct celých hodin
function countHours() {
  const start = {
    at: { h: 12, m: 0 }, hand: 'minute', number: 12, quick: false,
    text: `Když ${BIG.toLowerCase()} ukazuje nahoru na dvanáctku, je celá hodina.`,
  };
  const hours = Array.from({ length: 12 }, (_, i) => i + 1).map((h) => ({
    at: { h, m: 0 }, hand: 'hour', number: h, quick: true, text: `${capital(timeToPhrase(h, 0))}.`,
  }));
  return [start, ...hours];
}

// velká ručička vyjede z celé hodiny a dojede na místo
function fromWholeHour({ h, m }) {
  return [
    { at: { h, m: 0 }, hand: 'both', number: null, quick: false, text: `${timeToSentence(h, 0)}. Velká ručička teď pojede dál.` },
    ...placed({ h, m }, explainTime(h, m)),
  ];
}

// jedna hodina v kuse: celá, čtvrt, půl, tři čtvrtě a další celá
function wholeJourney(h) {
  const stops = [0, 15, 30, 45].map((m) => ({ h, m })).concat({ h: (h % 12) + 1, m: 0 });
  return stops.flatMap((t) => placed(t, explainTime(t.h, t.m)));
}

export function lessonSteps(levelId, { intro = false } = {}) {
  const opening = intro ? placed({ h: 10, m: 10 }, introSteps()) : [];
  const times = demoTimes(levelId);
  let body;
  if (levelId === 1) body = countHours();
  else if (times.length) body = times.flatMap(fromWholeHour);
  else body = wholeJourney(3);
  return [...opening, ...body];
}
