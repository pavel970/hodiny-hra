// Angličtina: věty o čase a rozpoznání anglické odpovědi.

export const HOURS_EN = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

const nextHour = (h) => (h % 12) + 1;
const to12 = (h) => (h % 12) || 12;

export function timeToPhraseEn(h, m) {
  switch (m) {
    case 0: return `${HOURS_EN[h - 1]} o'clock`;
    case 15: return `quarter past ${HOURS_EN[h - 1]}`;
    case 30: return `half past ${HOURS_EN[h - 1]}`;
    case 45: return `quarter to ${HOURS_EN[nextHour(h) - 1]}`;
    default: throw new RangeError(`Unsupported minutes: ${m}`);
  }
}

export const timeToSentenceEn = (h, m) => `It is ${timeToPhraseEn(h, m)}`;

// --- rozpoznání -----------------------------------------------------------

const HOUR_WORDS = new Map(HOURS_EN.map((w, i) => [w, i + 1]));
// po „past / to" se uznají i slova, která rozpoznávač s číslem plete
const SOUND_ALIKE = new Map([...HOUR_WORDS, ['won', 1], ['too', 2], ['to', 2], ['tree', 3], ['for', 4], ['fore', 4], ['ate', 8]]);
const MINUTE_WORDS = new Map([['fifteen', 15], ['thirty', 30], ['forty', 40], ['fortyfive', 45]]);
const PAST = new Set(['past', 'after']);
const TO = new Set(['to', 'till', 'til', 'until', 'of', 'too', '2', 'two']);
const OCLOCK = new Set(['oclock', 'o']);

function tokenize(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9:]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

function hourFrom(token, table) {
  if (token === undefined) return null;
  if (/^\d{1,2}$/.test(token)) {
    const n = Number(token);
    return n >= 1 && n <= 23 ? n : null;
  }
  return table.get(token) ?? null;
}

export function parseTimesEn(text) {
  const t = tokenize(text);
  const found = [];
  let broken = false; // zaznělo „quarter / half" bez hodiny
  let i = 0;

  while (i < t.length) {
    const tok = t[i];

    if (tok === 'quarter' || tok === 'half') {
      const minutes = tok === 'half' ? 30 : 15;
      let j = i + 1;
      let before = false;
      if (PAST.has(t[j])) j++;
      else if (tok === 'quarter' && TO.has(t[j]) && hourFrom(t[j + 1], SOUND_ALIKE) !== null) { before = true; j++; }
      else if (tok === 'quarter') { broken = true; i++; continue; }
      const h = hourFrom(t[j], SOUND_ALIKE);
      if (h === null) { broken = true; i++; continue; }
      found.push(before ? { h: to12(h + 11), m: 45 } : { h: to12(h), m: minutes });
      i = j + 1; continue;
    }

    // samotné „past three" je zbytek useknuté odpovědi
    if (PAST.has(tok) && hourFrom(t[i + 1], SOUND_ALIKE) !== null) { i += 2; continue; }

    const clock = /^(\d{1,2}):(\d{2})$/.exec(tok) ?? /^(\d{1,2})(\d{2})$/.exec(tok);
    if (clock) {
      const h = Number(clock[1]), m = Number(clock[2]);
      if (h >= 1 && h <= 23 && m <= 59) found.push({ h: to12(h), m });
      i++; continue;
    }

    const h = hourFrom(tok, HOUR_WORDS);
    if (h !== null) {
      let j = i + 1;
      let m = 0;
      if (/^\d{2}$/.test(t[j] ?? '') && Number(t[j]) <= 59) {
        m = Number(t[j]); j++;
      } else if (MINUTE_WORDS.has(t[j])) {
        m = MINUTE_WORDS.get(t[j]); j++;
        if (m === 40 && (t[j] === 'five' || t[j] === '5')) { m = 45; j++; }
      } else if (OCLOCK.has(t[j])) {
        j++;
        if (t[j] === 'clock') j++;
      }
      found.push({ h: to12(h), m });
      i = j; continue;
    }

    i++;
  }
  return broken ? [] : found;
}
