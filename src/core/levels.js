// Levely a výběr časů pro kolo.

export const LEVELS = [
  { id: 1, minutes: [0] },
  { id: 2, minutes: [30] },
  { id: 3, minutes: [15] },
  { id: 4, minutes: [45] },
  { id: 5, minutes: [0, 15, 30, 45] },
  // bez mluvení: najít správné hodiny ze tří a nastavit ručičky
  { id: 6, minutes: [0, 15, 30, 45], kind: 'pick' },
  { id: 7, minutes: [0, 15, 30, 45], kind: 'set' },
];

// Úvodní úroveň před hodinami: dítě jen poznává čísla na ciferníku.
export const NUMBERS_LEVEL = 0;

// Druhá úvodní úroveň: celá, půlka, čtvrtka a tři čtvrtě na pizze a koláči.
export const FRACTIONS_LEVEL = -1;

export const ROUND_LENGTH = 5;

function shuffle(items, rng) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function generateRound(levelId, rng = Math.random) {
  if (levelId === FRACTIONS_LEVEL) {
    // každý díl aspoň jednou; h jen střídá pizzu (1) a koláč (2)
    const parts = shuffle([0, 15, 30, 45], rng);
    parts.push(parts[Math.floor(rng() * 3)]);
    return parts.map((m, i) => ({ h: (i % 2) + 1, m }));
  }
  if (levelId === NUMBERS_LEVEL) {
    return shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], rng).slice(0, ROUND_LENGTH).map((h) => ({ h, m: 0 }));
  }
  const { minutes } = LEVELS[levelId - 1];
  // každý typ minut aspoň jednou, zbytek náhodně; hodiny se v kole neopakují
  const kinds = shuffle(minutes, rng);
  while (kinds.length < ROUND_LENGTH) kinds.push(minutes[Math.floor(rng() * minutes.length)]);
  const hours = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], rng).slice(0, ROUND_LENGTH);
  return shuffle(kinds, rng).map((m, i) => ({ h: hours[i], m }));
}

export function demoTimes(levelId) {
  if (levelId === NUMBERS_LEVEL || levelId === FRACTIONS_LEVEL) return [];
  const { minutes } = LEVELS[levelId - 1];
  if (minutes.length !== 1) return [];
  return [3, 8].map((h) => ({ h, m: minutes[0] }));
}

