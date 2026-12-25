// Vysvětlení pro malé dítě: co která ručička ukazuje.
// Každý krok říká, kterou ručičku zvýraznit (hand), které číslo na ciferníku
// rozsvítit (number) a co k tomu říct (text).

import { timeToSentence } from './phrase.js';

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
