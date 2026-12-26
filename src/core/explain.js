// Vysvětlení pro malé dítě: co která ručička ukazuje.
// Každý krok říká, kterou ručičku zvýraznit (hand), které číslo na ciferníku
// rozsvítit (number) a co k tomu říct (text).

import { timeToPhrase, timeToSentence, NOMINATIVE } from './phrase.js';
import { demoTimes, NUMBERS_LEVEL, FRACTIONS_LEVEL } from './levels.js';
import { fractionLesson } from './fractions.js';
import { HOURS_EN } from './en.js';

// „ukazuje na trojku"
const ONTO = ['jedničku', 'dvojku', 'trojku', 'čtyřku', 'pětku', 'šestku', 'sedmičku', 'osmičku', 'devítku', 'desítku', 'jedenáctku', 'dvanáctku'];
// „jde ke čtyřce"
const TOWARDS = ['k jedničce', 'ke dvojce', 'k trojce', 'ke čtyřce', 'k pětce', 'k šestce', 'k sedmičce', 'k osmičce', 'k devítce', 'k desítce', 'k jedenáctce', 'ke dvanáctce'];

const BIG = 'Velká modrá ručička';
const SMALL = 'Malá červená ručička';

const MINUTE_HAND = {
  0: { number: 12, text: `${BIG} ukazuje nahoru na dvanáctku. To je celá hodina.` },
  15: { number: 3, slice: 15, text: `${BIG} ukazuje doprava na trojku. To je čtvrt.` },
  30: { number: 6, slice: 30, text: `${BIG} ukazuje dolů na šestku. To je půl.` },
  45: { number: 9, slice: 45, text: `${BIG} ukazuje doleva na devítku. To je tři čtvrtě.` },
};
const HOW_FAR = { 15: 'Ušla jen kousek.', 30: 'Je v půlce cesty.', 45: 'Už je skoro tam.' };

// --- angličtina ---------------------------------------------------------------
const BIG_EN = 'The big blue hand';
const SMALL_EN = 'The little red hand';
const MINUTE_HAND_EN = {
  0: { number: 12, text: `${BIG_EN} points up at twelve. That means o'clock.` },
  15: { number: 3, slice: 15, text: `${BIG_EN} points right at three. That means quarter past.` },
  30: { number: 6, slice: 30, text: `${BIG_EN} points down at six. That means half past.` },
  45: { number: 9, slice: 45, text: `${BIG_EN} points left at nine. That means quarter to.` },
};

// v angličtině se „past" vztahuje k hodině, kterou malá ručička už minula
function hourStepEn(h, m) {
  const here = HOURS_EN[h - 1];
  const next = (h % 12) + 1;
  const there = HOURS_EN[next - 1];
  if (m === 0) return { hand: 'hour', number: h, text: `${SMALL_EN} points at ${here}.` };
  if (m === 15) return { hand: 'hour', number: h, text: `${SMALL_EN} has just passed ${here}.` };
  if (m === 30) return { hand: 'hour', number: h, text: `${SMALL_EN} is halfway between ${here} and ${there}.` };
  return { hand: 'hour', number: next, text: `${SMALL_EN} is almost at ${there}.` };
}

export function introSteps(lang = 'cs') {
  if (lang === 'en') {
    return [
      { hand: 'both', number: null, text: 'A clock has two hands.' },
      { hand: 'hour', number: null, text: `${SMALL_EN} shows the hours.` },
      { hand: 'minute', number: null, text: `${BIG_EN} shows the minutes.` },
    ];
  }
  return [
    { hand: 'both', number: null, text: 'Hodiny mají dvě ručičky.' },
    { hand: 'hour', number: null, text: `${SMALL} ukazuje hodiny.` },
    { hand: 'minute', number: null, text: `${BIG} ukazuje minuty.` },
  ];
}

export function explainTime(h, m, lang = 'cs') {
  if (lang === 'en') {
    return [
      { hand: 'minute', ...MINUTE_HAND_EN[m] },
      hourStepEn(h, m),
      { hand: 'both', number: null, text: `${timeToSentence(h, m, 'en')}.` },
    ];
  }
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
function countHours(lang) {
  const start = {
    at: { h: 12, m: 0 }, hand: 'minute', number: 12, quick: false,
    text: lang === 'en'
      ? "When the big blue hand points up at twelve, it is o'clock."
      : `Když ${BIG.toLowerCase()} ukazuje nahoru na dvanáctku, je celá hodina.`,
  };
  const hours = Array.from({ length: 12 }, (_, i) => i + 1).map((h) => ({
    at: { h, m: 0 }, hand: 'hour', number: h, quick: true, text: `${capital(timeToPhrase(h, 0, lang))}.`,
  }));
  return [start, ...hours];
}

// velká ručička vyjede z celé hodiny a dojede na místo
function fromWholeHour({ h, m }, lang) {
  const moveOn = lang === 'en' ? 'Now the big hand moves on.' : 'Velká ručička teď pojede dál.';
  return [
    { at: { h, m: 0 }, hand: 'both', number: null, quick: false, text: `${timeToSentence(h, 0, lang)}. ${moveOn}` },
    ...placed({ h, m }, explainTime(h, m, lang)),
  ];
}

// jedna hodina v kuse: celá, čtvrt, půl, tři čtvrtě a další celá
function wholeJourney(h, lang) {
  const stops = [0, 15, 30, 45].map((m) => ({ h, m })).concat({ h: (h % 12) + 1, m: 0 });
  return stops.flatMap((t) => placed(t, explainTime(t.h, t.m, lang)));
}

// úvodní úroveň: čísla na ciferníku jedno po druhém
function countNumbers(lang) {
  const at = { h: 12, m: 0 };
  const words = lang === 'en' ? HOURS_EN : NOMINATIVE;
  const start = {
    at, hand: 'both', number: null, quick: false,
    text: lang === 'en' ? 'A clock has numbers from one to twelve.' : 'Na hodinách jsou čísla od jedné do dvanácti.',
  };
  return [start, ...words.map((w, i) => ({ at, hand: 'both', number: i + 1, quick: true, text: `${capital(w)}.` }))];
}

export function lessonSteps(levelId, { intro = false, lang = 'cs' } = {}) {
  if (levelId === NUMBERS_LEVEL) return countNumbers(lang);
  if (levelId === FRACTIONS_LEVEL) return fractionLesson(lang);
  const opening = intro ? placed({ h: 10, m: 10 }, introSteps(lang)) : [];
  const times = demoTimes(levelId);
  let body;
  if (levelId === 1) body = countHours(lang);
  else if (times.length) body = times.flatMap((t) => fromWholeHour(t, lang));
  else body = wholeJourney(3, lang);
  return [...opening, ...body];
}
