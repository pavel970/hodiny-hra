// Rozpoznání času z textu, který vrátilo rozpoznávání řeči.
// Diakritika se zachovává: bez ní by splynulo „čtvrté" (hodina) a „čtvrtě".

import { NOMINATIVE, AFTER_HALF, AFTER_TO } from './phrase.js';

const BARE_HOURS = new Map([
  ...NOMINATIVE.map((w, i) => [w, i + 1]),
  ['jeden', 1], ['jedno', 1], ['dva', 2],
  ['třináct', 13], ['čtrnáct', 14], ['patnáct', 15], ['šestnáct', 16],
  ['sedmnáct', 17], ['osmnáct', 18], ['devatenáct', 19], ['dvacet', 20],
]);
// po „půl" a „na" se uznává jakýkoli tvar hodiny
const INFLECTED_HOURS = new Map([
  ...BARE_HOURS,
  ...AFTER_HALF.map((w, i) => [w, i + 1]),
  ...AFTER_TO.map((w, i) => [w, i + 1]),
]);
const MINUTE_WORDS = new Map([['patnáct', 15], ['třicet', 30], ['čtyřicet', 40]]);
const HOUR_NOUNS = new Set(['hodina', 'hodiny', 'hodin', 'hodinu', 'hod']);
const MINUTE_NOUNS = new Set(['minut', 'minuty', 'minuta']);
const THREE_QUARTERS = new Set(['třičtvrtě', 'třičtvrtě', '3/4', '¾']);

const to12 = (h) => (h % 12) || 12;
const previous = (h) => to12(h + 11);

function tokenize(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}:/¾]+/gu, ' ')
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

export function parseTimes(text) {
  const t = tokenize(text);
  const found = [];
  let i = 0;

  // „[na] hodina" po čtvrt / tři čtvrtě / půl; vrací počet spotřebovaných slov
  const relative = (start, minutes) => {
    let j = start;
    if (t[j] === 'na') j++;
    const h = hourFrom(t[j], INFLECTED_HOURS);
    if (h === null) return start;
    found.push({ h: previous(to12(h)), m: minutes });
    return j + 1;
  };

  while (i < t.length) {
    const tok = t[i];

    if (THREE_QUARTERS.has(tok)) { i = relative(i + 1, 45); continue; }
    if ((tok === 'tři' || tok === '3') && (t[i + 1] === 'čtvrtě' || t[i + 1] === 'čtvrtě')) {
      i = relative(i + 2, 45); continue;
    }
    if (tok === 'čtvrt') { i = relative(i + 1, 15); continue; }
    if (tok === 'půl' || tok === 'pul') { i = relative(i + 1, 30); continue; }

    const clock = /^(\d{1,2}):(\d{2})$/.exec(tok);
    if (clock) {
      const h = Number(clock[1]), m = Number(clock[2]);
      if (h <= 23 && m <= 59) found.push({ h: to12(h), m });
      i++; continue;
    }

    const h = hourFrom(tok, BARE_HOURS);
    if (h !== null) {
      let j = i + 1;
      if (HOUR_NOUNS.has(t[j])) j++;
      let m = 0;
      if (/^\d{2}$/.test(t[j] ?? '') && Number(t[j]) <= 59) {
        m = Number(t[j]); j++;
      } else if (MINUTE_WORDS.has(t[j])) {
        m = MINUTE_WORDS.get(t[j]); j++;
        if (m === 40 && (t[j] === 'pět' || t[j] === '5')) { m = 45; j++; }
      } else {
        j = i + 1; // slovo „hodin" bez minut nechá další průchod přeskočit
      }
      if (MINUTE_NOUNS.has(t[j])) j++;
      found.push({ h: to12(h), m });
      i = j; continue;
    }

    i++;
  }
  return found;
}

export function judge(alternatives, target) {
  let heardTime = false;
  for (const alt of alternatives ?? []) {
    const times = parseTimes(alt);
    if (times.some((x) => x.h === target.h && x.m === target.m)) return 'correct';
    if (times.length) heardTime = true;
  }
  return heardTime ? 'wrong' : 'unclear';
}
