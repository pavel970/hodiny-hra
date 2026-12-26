// Úvodní úroveň s jídlem: celá, půlka, čtvrtka a tři čtvrtě na pizze a koláči.
// Díl se zapisuje stejně jako minuty na hodinách: 0 = celá, 15 = čtvrtka,
// 30 = půlka, 45 = tři čtvrtě. Tak na něj později navážou hodiny.

export const FOODS = ['pizza', 'cake'];
export const foodOf = (q) => FOODS[(q.h - 1) % FOODS.length];

const SENTENCES = {
  cs: {
    pizza: { 0: 'To je celá pizza', 15: 'To je čtvrtka pizzy', 30: 'To je půlka pizzy', 45: 'To jsou tři čtvrtě pizzy' },
    cake: { 0: 'To je celý koláč', 15: 'To je čtvrtka koláče', 30: 'To je půlka koláče', 45: 'To jsou tři čtvrtě koláče' },
  },
  en: {
    pizza: { 0: 'This is a whole pizza', 15: 'This is a quarter of the pizza', 30: 'This is half of the pizza', 45: 'This is three quarters of the pizza' },
    cake: { 0: 'This is a whole cake', 15: 'This is a quarter of the cake', 30: 'This is half of the cake', 45: 'This is three quarters of the cake' },
  },
};
const QUESTIONS = {
  cs: { pizza: 'Kolik je tu pizzy?', cake: 'Kolik je tu koláče?' },
  en: { pizza: 'How much pizza is here?', cake: 'How much cake is here?' },
};

export const foodSentence = (q, lang = 'cs') => SENTENCES[lang === 'en' ? 'en' : 'cs'][foodOf(q)][q.m];
export const foodQuestion = (q, lang = 'cs') => QUESTIONS[lang === 'en' ? 'en' : 'cs'][foodOf(q)];

// Lekce: jídlo se postupně krájí. Každý krok říká, co ukázat (food, m) a co říct.
export function fractionLesson(lang = 'cs') {
  const en = lang === 'en';
  const step = (food, m, text) => ({ at: { h: 12, m: 0 }, hand: 'both', number: null, quick: false, food, m, text });
  return [
    step('pizza', 0, en ? 'This is a whole pizza.' : 'Tohle je celá pizza.'),
    step('pizza', 30, en ? 'Cut it in two and you get a half.' : 'Když ji rozkrojíme napůl, je z ní půlka.'),
    step('pizza', 15, en ? 'Cut the half again and you get a quarter.' : 'Když půlku rozkrojíme ještě jednou, je z ní čtvrtka.'),
    step('pizza', 45, en ? 'Three of those pieces are three quarters.' : 'Tři takové kousky jsou tři čtvrtě.'),
    step('cake', 0, en ? 'And this is a whole cake.' : 'A tohle je celý koláč.'),
    step('cake', 30, en ? 'Half of the cake.' : 'Půlka koláče.'),
    step('cake', 15, en ? 'A quarter of the cake.' : 'Čtvrtka koláče.'),
    step('cake', 45, en ? 'Three quarters of the cake.' : 'Tři čtvrtě koláče.'),
  ];
}

// --- rozpoznání odpovědi --------------------------------------------------

const CS = [
  // tři čtvrtě se musí hledat dřív než čtvrt
  [45, /(tři|3)\s*(čtvrt|ctvrt)|3\/4|¾/],
  [30, /půl|pul|polovin|1\/2|½/],
  [15, /čtvrt|ctvrt|1\/4|¼/],
  [0, /\bcel|všechn|vsechn/],
];
const EN = [
  [45, /(three|3)\s*(quarter|fourth)|3\/4|¾/],
  [30, /\bhal(f|ves)|1\/2|½/],
  [15, /quarter|fourth|1\/4|¼/],
  [0, /\bwhole\b|\ball\b|everything|\bfull\b/],
];

// Vrátí díl, který v textu zazněl (0, 15, 30, 45), nebo null.
export function parseFraction(text, lang = 'cs') {
  const t = String(text ?? '').toLowerCase().normalize('NFC');
  for (const [m, pattern] of lang === 'en' ? EN : CS) if (pattern.test(t)) return m;
  return null;
}

export function judgeFraction(alternatives, target, lang = 'cs') {
  let heard = false;
  for (const alt of alternatives ?? []) {
    const m = parseFraction(alt, lang);
    if (m === target.m) return 'correct';
    if (m !== null) heard = true;
  }
  return heard ? 'wrong' : 'unclear';
}
