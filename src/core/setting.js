// Úrovně bez mluvení: výběr správných hodin ze tří a nastavování ručiček.

const to12 = (h) => (((h - 1) % 12) + 12) % 12 + 1;
const same = (a, b) => a.h === b.h && a.m === b.m;

// Tři hodiny na výběr: správné a dvě nejčastější chyby.
// U čtvrt, půl a tři čtvrtě je první chybou hodina, která ve větě zazní
// („čtvrt na osm" není po osmé), u celé hodiny prohozené ručičky.
export function pickOptions(q, rng = Math.random) {
  const next = to12(q.h + 1);
  const wrong = q.m === 0
    ? [{ h: 12, m: (q.h % 12) * 5 }, { h: q.h, m: 30 }]
    : [{ h: next, m: q.m }, { h: q.h, m: q.m === 30 ? 0 : 60 - q.m }];
  // prohozené ručičky jdou ukázat jen tam, kde velká skončí na čtvrtině ciferníku
  if (q.m === 0 && (wrong[0].m % 15 !== 0 || same(wrong[0], q))) wrong[0] = { h: next, m: 0 };
  const options = [q, ...wrong].map(({ h, m }) => ({ h, m }));
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

const norm = (angle) => ((angle % 360) + 360) % 360;

// Tažení malé ručičky: obě ručičky se nastaví podle jejího úhlu, po čtvrthodinách.
export function dragHour(angle) {
  const quarters = Math.round(norm(angle) / 7.5) % 48;
  return { h: to12(Math.floor(quarters / 4)), m: (quarters % 4) * 15 };
}

// Tažení velké ručičky: skáče po čtvrtinách; přes dvanáctku se posune i hodina.
export function dragMinute(time, angle) {
  const m = (Math.round(norm(angle) / 90) % 4) * 15;
  let h = time.h;
  if (time.m === 45 && m === 0) h = to12(h + 1);
  if (time.m === 0 && m === 45) h = to12(h - 1);
  return { h, m };
}

// Kterou ručičku dítě chytilo: tu, která je úhlem blíž (při shodě velkou).
export function nearestHand(time, angle) {
  const gap = (a) => { const d = Math.abs(norm(angle) - norm(a)); return Math.min(d, 360 - d); };
  const hour = gap((time.h % 12) * 30 + time.m * 0.5);
  const minute = gap(time.m * 6);
  return hour < minute ? 'hour' : 'minute';
}
