// Rozpoznání času z textu, který vrátilo rozpoznávání řeči.
// Diakritika se zachovává: bez ní by splynulo „čtvrté" (hodina) a „čtvrtě".

import { NOMINATIVE, AFTER_HALF, AFTER_TO } from './phrase.js';
import { parseTimesEn } from './en.js';

const numbered = (words) => words.map((w, i) => [w, i + 1]);

// hodina řečená samostatně: „tři", „tři hodiny"
const BARE_HOURS = new Map([
  ...numbered(NOMINATIVE),
  ['jeden', 1], ['jedno', 1], ['dva', 2], ['čtyry', 4],
  ['třináct', 13], ['čtrnáct', 14], ['patnáct', 15], ['šestnáct', 16],
  ['sedmnáct', 17], ['osmnáct', 18], ['devatenáct', 19], ['dvacet', 20],
]);
// po „půl" a „na" se uznává jakýkoli tvar hodiny, i hovorový („půl čtvrtý", „půl čtvrtej")
const COLLOQUIAL = ['jedný', 'druhý', 'třetí', 'čtvrtý', 'pátý', 'šestý', 'sedmý', 'osmý', 'devátý', 'desátý', 'jedenáctý', 'dvanáctý'];
const INFLECTED_HOURS = new Map([
  ...BARE_HOURS,
  ...numbered(AFTER_HALF),
  ...numbered(AFTER_TO),
  ...numbered(COLLOQUIAL),
  ...numbered(COLLOQUIAL.map((w) => w.replace(/[ýí]$/, 'ej'))),
  ...numbered(COLLOQUIAL.map((w) => w.replace(/[ýí]$/, 'ou'))),
]);
const MINUTE_WORDS = new Map([['patnáct', 15], ['třicet', 30], ['čtyřicet', 40], ['čtyřicetpět', 45]]);
const HOUR_NOUNS = new Set(['hodina', 'hodiny', 'hodin', 'hodinu', 'hod', 'h']);
const MINUTE_NOUNS = new Set(['minut', 'minuty', 'minuta', 'min']);
const HALF = new Set(['půl', 'pul', '1/2', '½']);
const QUARTER = new Set(['čtvrt', '1/4', '¼']);
const THREE_QUARTERS = new Set(['třičtvrtě', 'třičtvrti', '3/4', '¾']);
// „čtvrté" po „tři" je častý omyl rozpoznávače
const QUARTERS_WORD = new Set(['čtvrtě', 'čtvrti', 'čtvrté']);

const to12 = (h) => (h % 12) || 12;
const previous = (h) => to12(h + 11);

function tokenize(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}:/]+/gu, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

function hourFrom(token, table) {
  if (token === undefined) return null;
  if (/^\d{1,2}$/.test(token)) {
    const n = Number(token);
    return n <= 23 ? n : null;
  }
  return table.get(token) ?? null;
}

export function parseTimes(text, lang = 'cs') {
  if (lang === 'en') return parseTimesEn(text);
  const t = tokenize(text);
  const found = [];
  let broken = false; // zaznělo „půl/čtvrt" bez hodiny: přepis je useknutý nebo zkomolený
  let i = 0;

  // „[na] hodina" po čtvrt / tři čtvrtě / půl; vrací index za spotřebovanými slovy
  const relative = (start, minutes) => {
    let j = start;
    if (t[j] === 'na') j++;
    const h = hourFrom(t[j], INFLECTED_HOURS);
    if (h === null) { broken = true; return start; }
    j++;
    if (HOUR_NOUNS.has(t[j])) j++;
    found.push({ h: previous(to12(h)), m: minutes });
    return j;
  };

  while (i < t.length) {
    const tok = t[i];

    if (THREE_QUARTERS.has(tok)) { i = relative(i + 1, 45); continue; }
    if ((tok === 'tři' || tok === '3') && QUARTERS_WORD.has(t[i + 1])) { i = relative(i + 2, 45); continue; }
    if (QUARTER.has(tok)) { i = relative(i + 1, 15); continue; }
    if (HALF.has(tok)) { i = relative(i + 1, 30); continue; }

    // samotné „na čtyři" je zbytek useknutého „čtvrt na čtyři", ne odpověď
    if (tok === 'na' && hourFrom(t[i + 1], INFLECTED_HOURS) !== null) { i += 2; continue; }

    const clock = /^(\d{1,2}):(\d{2})$/.exec(tok) ?? /^(\d{1,2})(\d{2})$/.exec(tok);
    if (clock) {
      const h = Number(clock[1]), m = Number(clock[2]);
      if (h <= 23 && m <= 59) found.push({ h: to12(h), m });
      i++; continue;
    }

    const h = hourFrom(tok, BARE_HOURS);
    if (h !== null) {
      let j = i + 1;
      if (HOUR_NOUNS.has(t[j])) j++;
      if (t[j] === 'a') j++;
      let m = null;
      if (/^\d{2}$/.test(t[j] ?? '') && Number(t[j]) <= 59) {
        m = Number(t[j]); j++;
      } else if (MINUTE_WORDS.has(t[j])) {
        m = MINUTE_WORDS.get(t[j]); j++;
        if (m === 40 && (t[j] === 'pět' || t[j] === '5')) { m = 45; j++; }
      } else if (HALF.has(t[j]) && hourFrom(t[j + 1], INFLECTED_HOURS) === null) {
        m = 30; j++; // „tři a půl"
      }
      if (m === null) {
        m = 0;
        j = i + 1 + (HOUR_NOUNS.has(t[i + 1]) ? 1 : 0);
      } else if (MINUTE_NOUNS.has(t[j])) {
        j++;
      }
      found.push({ h: to12(h), m });
      i = j; continue;
    }

    i++;
  }
  return broken ? [] : found;
}

export function judge(alternatives, target, lang = 'cs') {
  let heardTime = false;
  for (const alt of alternatives ?? []) {
    const times = parseTimes(alt, lang);
    if (times.some((x) => x.h === target.h && x.m === target.m)) return 'correct';
    if (times.length) heardTime = true;
  }
  return heardTime ? 'wrong' : 'unclear';
}
