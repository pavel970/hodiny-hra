// Převod času na tradiční českou větu („půl čtvrté", „čtvrt na čtyři").

import { timeToPhraseEn, timeToSentenceEn } from './en.js';

export const NOMINATIVE = ['jedna', 'dvě', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět', 'deset', 'jedenáct', 'dvanáct'];
// tvar po „půl": půl jedné, půl druhé…
export const AFTER_HALF = ['jedné', 'druhé', 'třetí', 'čtvrté', 'páté', 'šesté', 'sedmé', 'osmé', 'deváté', 'desáté', 'jedenácté', 'dvanácté'];
// tvar po „na": čtvrt na jednu, čtvrt na dvě…
export const AFTER_TO = ['jednu', 'dvě', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět', 'deset', 'jedenáct', 'dvanáct'];

const nextHour = (h) => (h % 12) + 1;

function hourWord(h) {
  if (h === 1) return 'hodina';
  if (h >= 2 && h <= 4) return 'hodiny';
  return 'hodin';
}

// Celá věta: „Jsou tři hodiny", „Je půl čtvrté".
export function timeToSentence(h, m, lang = 'cs') {
  if (lang === 'en') return timeToSentenceEn(h, m);
  const verb = m === 0 && h >= 2 && h <= 4 ? 'Jsou' : 'Je';
  return `${verb} ${timeToPhrase(h, m)}`;
}

export function timeToPhrase(h, m, lang = 'cs') {
  if (lang === 'en') return timeToPhraseEn(h, m);
  const n = nextHour(h) - 1;
  switch (m) {
    case 0: return `${NOMINATIVE[h - 1]} ${hourWord(h)}`;
    case 15: return `čtvrt na ${AFTER_TO[n]}`;
    case 30: return `půl ${AFTER_HALF[n]}`;
    case 45: return `tři čtvrtě na ${AFTER_TO[n]}`;
    default: throw new RangeError(`Nepodporované minuty: ${m}`);
  }
}
