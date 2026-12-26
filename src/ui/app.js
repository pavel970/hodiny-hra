// Obrazovky a propojení hry.

import { timeToSentence, numberSentence } from '../core/phrase.js';
import { judge } from '../core/parse.js';
import { LEVELS, NUMBERS_LEVEL, FRACTIONS_LEVEL, generateRound } from '../core/levels.js';
import { judgeFraction, foodSentence, foodQuestion, foodOf } from '../core/fractions.js';
import { renderFood } from './food.js';
import { pickOptions, dragHour, dragMinute, nearestHand } from '../core/setting.js';
import { createRound, currentQuestion, answer, roundPassed } from '../core/game.js';
import { loadState, saveState, addStars, unlockNext } from '../core/storage.js';
import { explainTime, lessonSteps } from '../core/explain.js';
import { renderClock, focusClock, setNumbersMode, showNumber } from './clock.js';
import * as speech from '../platform/speech.js';
import { createAvatar, setPose, setTalking } from './avatar.js';

const $ = (id) => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';

// --- stav ---------------------------------------------------------------

const storage = (() => {
  try { return window.localStorage; } catch { return { getItem: () => null, setItem() {} }; }
})();

let state = loadState(storage);
const LANG_KEY = 'hodiny-hra-lang';
let lang = (() => { try { return storage.getItem(LANG_KEY) === 'en' ? 'en' : 'cs'; } catch { return 'cs'; } })();

// Všechno, co hra říká nebo píše mimo samotné vysvětlování hodin.
const TEXTS = {
  cs: {
    greeting: 'Ahoj, já jsem Ema. Naučím tě hodiny.',
    look: 'Podívej se a poslouchej.',
    ask: 'Kolik je hodin?',
    askNumber: 'Jaké je to číslo?',
    find: 'Najdi hodiny.',
    tapIt: 'Ukaž je.',
    set: 'Nastav hodiny.',
    setToo: 'Teď je nastav ty.',
    repeat: 'Řekni to po mně.',
    praise: 'Výborně!',
    retry: 'Zkus to ještě jednou.',
    again: 'Neslyšela jsem tě. Řekni to znovu.',
    done: (n) => (n > 0 ? `Hotovo! Máš ${starsWord(n)}.` : 'Hotovo! Zkusíme to znovu.'),
    unlocked: 'Otevřela se ti další úroveň.',
    parents: 'Pro rodiče',
    ok: 'Rozumím',
    denied: 'Hra potřebuje mikrofon. Povolte ho prosím v nastavení prohlížeče pro tuto stránku.',
    network: 'Rozpoznávání hlasu potřebuje internet. Zkontrolujte prosím připojení.',
    other: 'Poslech se nepodařilo spustit. Zkuste to prosím znovu.',
    noListen: 'Odpovídání hlasem funguje jen v prohlížeči Chrome. Otevřete prosím hru v Chromu.',
    noVoice: 'V telefonu chybí český hlas, hra proto nemusí mluvit česky. Doinstalujete ho v nastavení telefonu (Převod textu na řeč).',
  },
  en: {
    greeting: "Hi, I'm Ema. I will teach you the clock.",
    look: 'Watch and listen.',
    ask: 'What time is it?',
    askNumber: 'What number is this?',
    find: 'Find the clock.',
    tapIt: 'Tap it.',
    set: 'Set the clock.',
    setToo: 'Now you set it.',
    repeat: 'Say it after me.',
    praise: 'Well done!',
    retry: 'Try once more.',
    again: "I didn't hear you. Say it again.",
    done: (n) => (n > 0 ? `Done! You have ${n} ${n === 1 ? 'star' : 'stars'}.` : "Done! Let's try again."),
    unlocked: 'A new level is open.',
    parents: 'For parents',
    ok: 'OK',
    denied: 'The game needs the microphone. Please allow it for this page in the browser settings.',
    network: 'Speech recognition needs the internet. Please check the connection.',
    other: 'Listening could not start. Please try again.',
    noListen: 'Answering by voice works only in Chrome. Please open the game in Chrome.',
    noVoice: 'This phone has no English voice, so the game may not speak English. You can install one in the phone settings (Text-to-speech).',
  },
};
const T = () => TEXTS[lang];
let levelId = 1;
let round = null;
let flow = 0;        // mění se při každém přechodu; staré asynchronní kroky podle něj poznají, že mají skončit
let turn = 0;        // mění se při každé vyhodnocené odpovědi
let busy = false;    // hra právě mluví nebo vyhodnocuje
let listening = false;
let demoRunning = false;
let demoSkipped = false;
let freshLevel = null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Ema při každé větě hýbe pusou.
async function say(text) {
  setTalking(true);
  try { await speech.speak(text); } finally { setTalking(false); }
}

function icon(name) {
  const svg = document.createElementNS(SVG, 'svg');
  const use = document.createElementNS(SVG, 'use');
  use.setAttribute('href', `#${name}`);
  svg.append(use);
  return svg;
}

// --- zvuky --------------------------------------------------------------

let audio = null;
function tone(freq, start, length, volume = 0.18) {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const t = audio.currentTime + start;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + length + 0.05);
  } catch { /* bez zvuku se dá hrát */ }
}
const sfx = {
  success() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.28)); },
  soft() { tone(330, 0, 0.25, 0.1); },
  fanfare() { [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.35)); },
};

// --- hlášky pro rodiče --------------------------------------------------

function notice(text) {
  $('notice-text').textContent = text;
  $('notice').hidden = false;
  $('notice-ok').focus();
}
$('notice-ok').addEventListener('click', () => { $('notice').hidden = true; });

// --- obrazovky ----------------------------------------------------------

function show(name) {
  for (const s of ['map', 'play', 'end']) $(`screen-${s}`).hidden = s !== name;
}

function leave() {
  flow++;
  busy = false;
  demoRunning = false;
  speech.stopSpeaking();
  speech.stopListening();
  $('screen-play').classList.remove('demo');
  focusClock($('clock'));
  setPose('idle');
}

const EXAMPLE = { 0: [12, 0], 1: [3, 0], 2: [3, 30], 3: [3, 15], 4: [3, 45], 5: [10, 15], 6: [7, 15], 7: [5, 45] };

// způsob odpovídání v úrovni: 'pick' = výběr ze tří hodin, 'set' = nastavování, jinak hlasem
const kindOf = (id) => LEVELS.find((l) => l.id === id)?.kind ?? 'voice';
let setTime = { h: 12, m: 0 }; // co má dítě právě nastaveno

function showMap() {
  leave();
  $('map-stars').textContent = state.stars;
  const box = $('levels');
  box.replaceChildren();
  // dvě úvodní úrovně (čísla a díly) jsou vždy otevřené, pak hodiny
  const order = [NUMBERS_LEVEL, FRACTIONS_LEVEL, ...LEVELS.map((l) => l.id)];
  for (const [position, id] of order.entries()) {
    const locked = id > state.unlocked;
    const btn = document.createElement('button');
    btn.className = 'level';
    btn.disabled = locked;
    // úrovně se dítěti číslují od jedničky, úvodní čísla jsou první
    btn.setAttribute('aria-label', locked ? `Úroveň ${position + 1}, zamčeno` : `Úroveň ${position + 1}`);
    if (id === freshLevel) btn.classList.add('fresh');

    const mini = document.createElementNS(SVG, 'svg');
    mini.setAttribute('viewBox', '-100 -100 200 200');
    mini.classList.add('clock');
    if (id === FRACTIONS_LEVEL) {
      mini.classList.replace('clock', 'food');
      renderFood(mini, 'pizza', 45);
    } else {
      renderClock(mini, ...EXAMPLE[id], { numbers: id === NUMBERS_LEVEL });
      if (id === NUMBERS_LEVEL) setNumbersMode(mini, true);
    }

    const number = document.createElement('span');
    number.className = 'level-number';
    number.textContent = position + 1;

    btn.append(mini, number);
    if (locked) {
      const lock = icon('i-lock');
      lock.classList.add('level-lock');
      btn.append(lock);
    } else {
      btn.addEventListener('click', () => startLevel(id, true));
    }
    box.append(btn);
  }
  box.append(createAvatar());
  setPose('wave');
  freshLevel = null;
  show('map');
}

function renderDots() {
  const dots = $('dots');
  if (dots.children.length !== round.questions.length) {
    dots.replaceChildren(...round.questions.map(() => {
      const d = document.createElement('span');
      d.className = 'dot';
      return d;
    }));
  }
  [...dots.children].forEach((d, i) => d.classList.toggle('current', !round.done && i === round.index));
}
function markDot(index, kind) {
  $('dots').children[index]?.classList.add(kind);
}
function resetDots() {
  $('dots').replaceChildren();
}

function updateStars() {
  $('play-stars').textContent = state.stars;
}

function burst(count) {
  const box = $('burst');
  for (let i = 0; i < count * 3; i++) {
    const star = icon('i-star');
    const angle = Math.random() * Math.PI * 2;
    const dist = 90 + Math.random() * 90;
    star.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    star.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
    star.style.animationDelay = `${i * 40}ms`;
    box.append(star);
    setTimeout(() => star.remove(), 1400);
  }
}

function wobble() {
  const wrap = $('clock-wrap');
  wrap.classList.remove('wobble');
  void wrap.offsetWidth;
  wrap.classList.add('wobble');
}

function setWaiting(on) {
  busy = on;
  $('btn-mic').classList.toggle('waiting', on);
}

// --- průběh hry ---------------------------------------------------------

async function startLevel(id, withDemo) {
  leave();
  const f = flow;
  levelId = id;
  round = createRound(generateRound(id));
  resetDots();
  renderDots();
  updateStars();
  renderClock($('clock'), 12, 0);
  setNumbersMode($('clock'), id === NUMBERS_LEVEL);
  // u SVG vlastnost hidden nefunguje, musí se nastavit atribut
  $('clock').toggleAttribute('hidden', id === FRACTIONS_LEVEL);
  $('food').toggleAttribute('hidden', id !== FRACTIONS_LEVEL);
  const kind = kindOf(id);
  $('clock').toggleAttribute('hidden', id === FRACTIONS_LEVEL || kind === 'pick');
  $('options').hidden = kind !== 'pick';
  $('options').replaceChildren();
  $('screen-play').classList.toggle('mode-pick', kind === 'pick');
  $('screen-play').classList.toggle('mode-set', kind === 'set');
  if (id === FRACTIONS_LEVEL) renderFood($('food'), 'pizza', 0);
  show('play');

  // level 5 jen opakuje, ukázku má až na vyžádání pod žárovkou
  if (withDemo && id < 5) {
    await runDemo(lessonSteps(id, { intro: id === 1, lang }), f, id <= 1 ? T().greeting : '');
    if (f !== flow) return;
  }
  ask(f);
}

// Přehraje lekci krok za krokem: přesune ručičky, zvýrazní a řekne větu.
async function runDemo(steps, f, greeting = '') {
  if (!steps.length) return;
  demoRunning = true;
  demoSkipped = false;
  const clock = $('clock');
  $('screen-play').classList.add('demo');
  // při výběru ze tří hodin se na dobu ukázky vrátí jeden velký ciferník
  const picking = kindOf(levelId) === 'pick';
  if (picking) { $('options').hidden = true; clock.removeAttribute('hidden'); }
  clock.style.setProperty('--sweep', '1.4s'); // ručičky jedou pomaleji, aby je dítě stihlo sledovat
  renderClock(clock, steps[0].at.h, steps[0].at.m);
  const running = () => f === flow && !demoSkipped;
  // čekání, které skončí hned, jakmile se ukázka přeskočí
  const pause = async (ms) => {
    for (let waited = 0; waited < ms && running(); waited += 50) await sleep(50);
  };
  setPose('point');
  await say(`${greeting} ${T().look}`.trim());
  let shown = steps[0].at;
  for (const step of steps) {
    if (!running()) break;
    if (step.at.h !== shown.h || step.at.m !== shown.m) {
      focusClock(clock);
      renderClock(clock, step.at.h, step.at.m, { animate: true });
      shown = step.at;
      await pause(step.quick ? 700 : 1500);
      if (!running()) break;
    }
    focusClock(clock, step);
    if (levelId === NUMBERS_LEVEL) showNumber(clock, step.number);
    if (step.food) renderFood($('food'), step.food, step.m);
    await say(step.text);
    await pause(step.quick ? 150 : 350);
  }
  focusClock(clock);
  clock.style.removeProperty('--sweep');
  if (f !== flow) return;
  if (picking) { $('options').hidden = false; clock.setAttribute('hidden', ''); }
  setPose('idle');
  demoRunning = false;
  $('screen-play').classList.remove('demo');
}

// ťuknutí na hodiny ukázku přeskočí
$('clock-wrap').addEventListener('click', () => {
  if (demoRunning) {
    demoSkipped = true;
    speech.stopSpeaking(); // ukončí i čekání na domluvení, ukázka hned skončí
  }
});

// co se o otázce říká: v úrovni s čísly číslo, jinak čas
function sentenceFor(q) {
  if (levelId === FRACTIONS_LEVEL) return foodSentence(q, lang);
  return levelId === NUMBERS_LEVEL ? numberSentence(q.h, lang) : timeToSentence(q.h, q.m, lang);
}

function promptText() {
  const q = currentQuestion(round);
  if (!q) return '';
  if (round.phase === 'repeat') {
    const closing = { pick: T().tapIt, set: T().setToo }[kindOf(levelId)] ?? T().repeat;
    return `${sentenceFor(q)}. ${closing}`;
  }
  if (levelId === FRACTIONS_LEVEL) return foodQuestion(q, lang);
  if (kindOf(levelId) === 'pick') return `${T().find} ${sentenceFor(q)}.`;
  if (kindOf(levelId) === 'set') return `${T().set} ${sentenceFor(q)}.`;
  return levelId === NUMBERS_LEVEL ? T().askNumber : T().ask;
}

// Tři hodiny na výběr; ťuknutí je odpověď.
function renderOptions(q) {
  const box = $('options');
  box.replaceChildren(...pickOptions(q).map((t) => {
    const btn = document.createElement('button');
    btn.className = 'option';
    btn.dataset.right = String(t.h === q.h && t.m === q.m);
    const mini = document.createElementNS(SVG, 'svg');
    mini.setAttribute('viewBox', '-100 -100 200 200');
    mini.classList.add('clock');
    renderClock(mini, t.h, t.m);
    btn.append(mini);
    btn.addEventListener('click', () => {
      if (busy || demoRunning || !round || round.done) return;
      const right = btn.dataset.right === 'true';
      if (!right) btn.classList.add('wrong');
      handle(right ? 'correct' : 'wrong');
    });
    return btn;
  }));
}

// Nastavování začíná vždy od dvanácti hodin.
function resetSetting() {
  setTime = { h: 12, m: 0 };
  renderClock($('clock'), 12, 0, { animate: true });
}

// tažení ručiček v úrovni s nastavováním
{
  const clock = $('clock');
  let hand = null;
  const angleOf = (e) => {
    const box = clock.getBoundingClientRect();
    const dx = e.clientX - (box.left + box.width / 2);
    const dy = e.clientY - (box.top + box.height / 2);
    return (Math.atan2(dx, -dy) * 180) / Math.PI;
  };
  const move = (e) => {
    if (!hand) return;
    const next = hand === 'hour' ? dragHour(angleOf(e)) : dragMinute(setTime, angleOf(e));
    if (next.h === setTime.h && next.m === setTime.m) return;
    setTime = next;
    renderClock(clock, next.h, next.m);
  };
  clock.addEventListener('pointerdown', (e) => {
    if (kindOf(levelId) !== 'set' || busy || demoRunning || !round || round.done) return;
    e.preventDefault();
    hand = nearestHand(setTime, angleOf(e));
    clock.setPointerCapture?.(e.pointerId);
    move(e);
  });
  clock.addEventListener('pointermove', move);
  for (const type of ['pointerup', 'pointercancel']) clock.addEventListener(type, () => { hand = null; });
}

async function ask(f) {
  const q = currentQuestion(round);
  if (!q) return;
  renderDots();
  if (levelId === FRACTIONS_LEVEL) renderFood($('food'), foodOf(q), q.m);
  else if (levelId === NUMBERS_LEVEL) showNumber($('clock'), q.h);
  else if (kindOf(levelId) === 'pick') renderOptions(q);
  else if (kindOf(levelId) === 'set') resetSetting();
  else renderClock($('clock'), q.h, q.m, { animate: true });
  setWaiting(false);
  setPose('idle');
  await say(promptText());
}

async function handle(outcome) {
  const q = currentQuestion(round);
  if (!q || busy) return;
  const f = flow;
  turn++;
  const index = round.index;
  const result = answer(round, outcome);
  round = result.round;
  const sentence = sentenceFor(q);
  setWaiting(true);

  // Postup se ukládá hned, ještě před hláškou: odchod z kola nesmí nic vzít.
  state = addStars(state, result.starsWon);
  if (round.done) {
    const before = state.unlocked;
    if (levelId >= 1) state = unlockNext(state, levelId, round); // úvodní úrovně nic neodemykají
    if (state.unlocked > before) freshLevel = state.unlocked;
  }
  saveState(storage, state);

  switch (result.event) {
    case 'correct':
      sfx.success();
      setPose('happy');
      burst(result.starsWon);
      markDot(index, result.starsWon === 2 ? 'gold' : 'ok');
      updateStars();
      await say(`${T().praise} ${sentence}.`);
      break;
    case 'retry':
      sfx.soft();
      wobble();
      setPose('oops');
      await say(T().retry);
      break;
    case 'reveal':
      sfx.soft();
      setPose('point');
      // ukáže, podle čeho se to pozná, a teprve pak řekne odpověď
      // při výběru zvýrazní správné hodiny, při nastavování je nastaví sama
      $('options').querySelector('[data-right="true"]')?.classList.add('hint');
      if (kindOf(levelId) === 'set') renderClock($('clock'), q.h, q.m, { animate: true });
      for (const step of levelId < 1 ? [] : explainTime(q.h, q.m, lang).slice(0, 2)) {
        if (f !== flow) break;
        focusClock($('clock'), step);
        await say(step.text);
      }
      if (f !== flow) break;
      focusClock($('clock'));
      if (levelId === NUMBERS_LEVEL) showNumber($('clock'), q.h);
      await say(promptText());
      if (f === flow && kindOf(levelId) === 'set') resetSetting();
      break;
    case 'skip':
      markDot(index, 'miss');
      await say(`${sentence}.`);
      break;
    default: // again
      setPose('oops');
      await say(T().again);
  }

  if (f !== flow) return;
  setPose('idle');
  setWaiting(false);
  if (round.done) return finish();
  if (result.event === 'correct' || result.event === 'skip') ask(f);
}

const LISTEN_ERRORS = ['denied', 'network', 'other'];

async function onMic() {
  if (listening || busy || demoRunning || !round || round.done) return;
  const f = flow;
  const t = turn;
  listening = true;
  $('btn-mic').classList.add('listening');
  setPose('listen');
  const result = await speech.listen();
  listening = false;
  $('btn-mic').classList.remove('listening');
  // mezitím se odešlo z obrazovky, nebo odpověď uznal rodič
  if (f !== flow || t !== turn) return;
  setPose('idle');
  if (result.error) {
    if (LISTEN_ERRORS.includes(result.error)) notice(T()[result.error]);
    return;
  }
  const q = currentQuestion(round);
  handle(levelId === FRACTIONS_LEVEL ? judgeFraction(result.alternatives, q, lang) : judge(result.alternatives, q, lang));
}

function starsWord(n) {
  if (n === 1) return 'jednu hvězdičku';
  if (n >= 2 && n <= 4) return `${n} hvězdičky`;
  return `${n} hvězdiček`;
}

function finish() {
  const box = $('end-stars');
  box.replaceChildren();
  for (let i = 0; i < round.stars; i++) {
    const star = icon('i-star');
    star.style.animationDelay = `${i * 90}ms`;
    box.append(star);
  }
  show('end');
  setPose('happy');
  sfx.fanfare();
  const earned = T().done(round.stars);
  say(roundPassed(round) && freshLevel ? `${earned} ${T().unlocked}` : earned);
}

// --- ovládání -----------------------------------------------------------

$('btn-mic').addEventListener('click', onMic);
$('btn-check').addEventListener('click', () => {
  const q = round && currentQuestion(round);
  if (!q || busy || demoRunning || kindOf(levelId) !== 'set') return;
  handle(setTime.h === q.h && setTime.m === q.m ? 'correct' : 'wrong');
});
$('btn-say').addEventListener('click', () => {
  if (listening || busy || demoRunning) return;
  say(promptText());
});
// žárovka: znovu vysvětlí ručičky na příkladech a vrátí se k otázce
$('btn-help').addEventListener('click', async () => {
  if (listening || busy || demoRunning || !round || round.done) return;
  const f = flow;
  speech.stopSpeaking();
  await runDemo(lessonSteps(levelId, { intro: true, lang }), f);
  if (f !== flow) return;
  ask(f);
});
$('btn-home').addEventListener('click', showMap);
$('btn-map').addEventListener('click', showMap);
$('btn-again').addEventListener('click', () => startLevel(levelId, false));

// tlačítko pro rodiče: uzná odpověď až po podržení
{
  const btn = $('btn-parent');
  let timer = null;
  const cancel = () => { clearTimeout(timer); timer = null; btn.classList.remove('holding'); };
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (busy || demoRunning || !round || round.done) return;
    btn.classList.add('holding');
    const f = flow;
    const index = round.index;
    timer = setTimeout(() => {
      cancel();
      // mezitím se mohlo odejít nebo přejít na další otázku
      if (f !== flow || busy || demoRunning || !round || round.done || round.index !== index) return;
      turn++; // právě běžící poslech se zahodí
      speech.stopListening();
      handle('parent');
    }, 1000);
  });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(type, cancel);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
}

$('clock-wrap').append(createAvatar('guide'));
$('screen-end').prepend(createAvatar('big'));

// --- start --------------------------------------------------------------

// Přepne jazyk celé hry: mluvení, poslech i texty pro rodiče.
function applyLang(next, { check = true } = {}) {
  lang = next === 'en' ? 'en' : 'cs';
  try { storage.setItem(LANG_KEY, lang); } catch { /* jazyk se jen nezapamatuje */ }
  speech.stopSpeaking();
  speech.setLanguage(lang);
  document.documentElement.lang = lang;
  $('notice-label').textContent = T().parents;
  $('notice-ok').textContent = T().ok;
  for (const btn of $('lang').children) btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
  if (!check || !speech.support().listen) return;
  const asked = lang;
  speech.hasCzechVoice().then((ok) => {
    if (ok === false && asked === lang && $('notice').hidden) notice(T().noVoice);
  });
}
for (const btn of $('lang').children) {
  btn.addEventListener('click', () => { if (btn.dataset.lang !== lang) applyLang(btn.dataset.lang); });
}

applyLang(lang, { check: false });
showMap();

if (!speech.support().listen) notice(T().noListen);
else applyLang(lang);
