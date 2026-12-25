// Levely a výběr časů pro kolo.

export const LEVELS = [
  { id: 1, minutes: [0] },
  { id: 2, minutes: [30] },
  { id: 3, minutes: [15] },
  { id: 4, minutes: [45] },
  { id: 5, minutes: [0, 15, 30, 45] },
];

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
  const { minutes } = LEVELS[levelId - 1];
  // každý typ minut aspoň jednou, zbytek náhodně; hodiny se v kole neopakují
  const kinds = shuffle(minutes, rng);
  while (kinds.length < ROUND_LENGTH) kinds.push(minutes[Math.floor(rng() * minutes.length)]);
  const hours = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], rng).slice(0, ROUND_LENGTH);
  return shuffle(kinds, rng).map((m, i) => ({ h: hours[i], m }));
}

export function demoTimes(levelId) {
  const { minutes } = LEVELS[levelId - 1];
  if (minutes.length !== 1) return [];
  return [3, 8].map((h) => ({ h, m: minutes[0] }));
}

// Příklady pro tlačítko nápovědy; v levelu 5 po jednom od každého typu.
export function helpTimes(levelId) {
  const demo = demoTimes(levelId);
  return demo.length ? demo : [0, 30, 15, 45].map((m) => ({ h: 3, m }));
}
