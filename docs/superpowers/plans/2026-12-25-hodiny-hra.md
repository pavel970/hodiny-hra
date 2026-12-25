# Hra na učení hodin – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Webová hra pro pětileté děti: ciferník, odpověď hlasem česky, 5 levelů, hvězdičky.

**Architecture:** Statický web bez sestavovacího kroku, ES moduly. Čistá herní logika v `src/core` (bez přístupu k prohlížeči, testovaná v Node), mluvení a poslech za jedním rozhraním v `src/platform`, obrazovky v `src/ui`.

**Tech Stack:** HTML, CSS, JavaScript (ES moduly), SVG, Web Speech API (`SpeechRecognition`, `speechSynthesis`), `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-25-hodiny-hra-design.md`

## Global Constraints

- Kořen projektu: `/Users/pavelmatejka/Desktop/Analýza účtu/hodiny-hra`, vlastní git repozitář (`git init` v úkolu 1).
- Žádné závislosti z npm, žádný build. `package.json` jen s `"type": "module"` a `"test": "node --test"`.
- `src/core/*` nesmí sahat na `window`, `document`, `localStorage` ani Web Speech API.
- Dítě nic nečte: na herních obrazovkách žádný text kromě čísel. Text smí být jen v hláškách pro rodiče.
- Jazyk řeči `cs-CZ`. Hodiny 1–12, minuty jen 0, 15, 30, 45.
- Hvězdičky nikdy neubývají. „Nerozuměl" se nepočítá jako pokus.
- Kolo má 5 otázek, časy se v kole neopakují.
- Nic se nezveřejňuje (žádný `git push`, žádné GitHub Pages) bez Pavlova výslovného souhlasu – úkol 6.
- Commit message končí řádkem `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.

## Review Focus

1. Rozpoznávač vrací číslice místo slov („3:30", „půl 4", „čtvrt na 4", „15:30") → musí se uznat stejně jako slova. Test v úkolu 2.
2. Dvanáctka: 12:30 je „půl jedné", 12:15 „čtvrt na jednu", 12:45 „tři čtvrtě na jednu" – při mluvení i rozpoznání. Testy v úkolech 1 a 2.
3. „tři čtvrtě na čtyři" se nesmí přečíst jako 3:00 ani 3:15; „půl čtvrté" se nesmí splést s „čtvrt". Test v úkolu 2.
4. Poškozený nebo chybějící uložený stav → hra začne od nuly, nespadne. Test v úkolu 3.
5. Zamítnutý mikrofon, výpadek internetu, dvojí ťuknutí na mikrofon během poslechu → hláška pro rodiče nebo nic, nikdy započtený pokus. Ověření v úkolech 4 a 5.

---

### Task 1: Kostra projektu a převod času na větu

**Files:**
- Create: `package.json`, `.gitignore`, `src/core/phrase.js`
- Test: `tests/phrase.test.js`

**Interfaces:**
- Produces: `timeToPhrase(h: number, m: 0|15|30|45): string` – tradiční česká věta bez úvodního „je".

- [ ] **Step 1: `git init`, `package.json`, `.gitignore` (`node_modules`, `.DS_Store`)**

- [ ] **Step 2: Napsat padající test**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { timeToPhrase } from '../src/core/phrase.js';

test('celé hodiny se správným tvarem slova hodina', () => {
  assert.equal(timeToPhrase(1, 0), 'jedna hodina');
  assert.equal(timeToPhrase(2, 0), 'dvě hodiny');
  assert.equal(timeToPhrase(4, 0), 'čtyři hodiny');
  assert.equal(timeToPhrase(5, 0), 'pět hodin');
  assert.equal(timeToPhrase(12, 0), 'dvanáct hodin');
});
test('půl říká následující hodinu', () => {
  assert.equal(timeToPhrase(3, 30), 'půl čtvrté');
  assert.equal(timeToPhrase(1, 30), 'půl druhé');
  assert.equal(timeToPhrase(12, 30), 'půl jedné');
});
test('čtvrt a tři čtvrtě', () => {
  assert.equal(timeToPhrase(3, 15), 'čtvrt na čtyři');
  assert.equal(timeToPhrase(12, 15), 'čtvrt na jednu');
  assert.equal(timeToPhrase(3, 45), 'tři čtvrtě na čtyři');
  assert.equal(timeToPhrase(12, 45), 'tři čtvrtě na jednu');
});
```

- [ ] **Step 3: `npm test` → FAIL (modul neexistuje)**
- [ ] **Step 4: Implementovat `timeToPhrase` v `src/core/phrase.js`**

Tvary po „půl": jedné, druhé, třetí, čtvrté, páté, šesté, sedmé, osmé, deváté, desáté, jedenácté, dvanácté. Tvary po „na": jednu, dvě, tři, čtyři, … dvanáct.

- [ ] **Step 5: `npm test` → PASS**
- [ ] **Step 6: Commit** `feat: kostra projektu a převod času na českou větu`

---

### Task 2: Rozpoznání času z přepsané řeči

**Files:**
- Create: `src/core/parse.js`
- Test: `tests/parse.test.js`

**Interfaces:**
- Produces:
  - `parseTimes(text: string): Array<{h: number, m: number}>` – všechny časy nalezené v textu, `h` v 1–12 (13–23 se převede odečtením 12, 0 → 12).
  - `judge(alternatives: string[], target: {h, m}): 'correct' | 'wrong' | 'unclear'` – `correct`, když kterákoli alternativa obsahuje cílový čas; `unclear`, když žádná alternativa neobsahuje žádný čas; jinak `wrong`.

- [ ] **Step 1: Napsat padající testy**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTimes, judge } from '../src/core/parse.js';

const has = (text, h, m) =>
  assert.ok(parseTimes(text).some(t => t.h === h && t.m === m), `${text} → ${h}:${m}`);
const hasNot = (text, h, m) =>
  assert.ok(!parseTimes(text).some(t => t.h === h && t.m === m), `${text} nemá být ${h}:${m}`);

test('celé hodiny', () => {
  has('tři hodiny', 3, 0); has('Jsou tři hodiny', 3, 0); has('tři', 3, 0);
  has('jedna hodina', 1, 0); has('3 hodiny', 3, 0); has('3:00', 3, 0);
  has('dvanáct hodin', 12, 0); has('patnáct hodin', 3, 0); has('15:00', 3, 0);
});
test('půl', () => {
  has('půl čtvrté', 3, 30); has('je půl čtvrté', 3, 30); has('půl 4', 3, 30);
  has('půl jedné', 12, 30); has('půl druhé', 1, 30);
  has('tři třicet', 3, 30); has('3:30', 3, 30); has('15:30', 3, 30);
  has('tři hodiny třicet minut', 3, 30);
  hasNot('půl čtvrté', 4, 0); hasNot('půl čtvrté', 3, 15);
});
test('čtvrt', () => {
  has('čtvrt na čtyři', 3, 15); has('čtvrt na 4', 3, 15); has('čtvrt na jednu', 12, 15);
  has('tři patnáct', 3, 15); has('3:15', 3, 15);
  hasNot('čtvrt na čtyři', 4, 0);
});
test('tři čtvrtě', () => {
  has('tři čtvrtě na čtyři', 3, 45); has('třičtvrtě na čtyři', 3, 45);
  has('3/4 na 4', 3, 45); has('tři čtvrtě na jednu', 12, 45);
  has('tři čtyřicet pět', 3, 45); has('3:45', 3, 45);
  hasNot('tři čtvrtě na čtyři', 3, 0); hasNot('tři čtvrtě na čtyři', 3, 15);
  hasNot('tři čtvrtě na čtyři', 4, 0);
});
test('velikost písmen a interpunkce nevadí', () => {
  has('Půl čtvrté.', 3, 30); has('ČTVRT NA ČTYŘI!', 3, 15);
});
test('text bez času', () => {
  assert.deepEqual(parseTimes('nevím'), []);
  assert.deepEqual(parseTimes(''), []);
});
test('judge', () => {
  assert.equal(judge(['pult čtvrté', 'půl čtvrté'], { h: 3, m: 30 }), 'correct');
  assert.equal(judge(['pět hodin'], { h: 3, m: 0 }), 'wrong');
  assert.equal(judge(['nevím', 'ahoj'], { h: 3, m: 0 }), 'unclear');
  assert.equal(judge([], { h: 3, m: 0 }), 'unclear');
  assert.equal(judge(['je tři ne čtyři hodiny'], { h: 4, m: 0 }), 'correct');
});
```

- [ ] **Step 2: `npm test` → FAIL**
- [ ] **Step 3: Implementovat `parseTimes` a `judge`**

Postup: text na malá písmena, interpunkce kromě `:` a `/` pryč, diakritiku zachovat (bez ní splyne „čtvrté" a „čtvrtě"). Hledat vzory od nejdelšího a nalezený úsek z textu spotřebovat, aby se jeho slova nepočítala znovu: (1) tři čtvrtě / třičtvrtě / 3/4 + na + hodina, (2) čtvrt + na + hodina, (3) půl + hodina (tvar po „půl" i číslice), (4) `H:MM`, (5) hodina + [hodin/y/a] + minuty slovem nebo číslicí (15, 30, 45, „čtyřicet pět") + [minut], (6) samotná hodina + [hodin/y/a] → celá. Hodina = slovo v 1. pádě, ve tvaru po „půl", ve tvaru po „na", nebo číslice 0–23.

- [ ] **Step 4: `npm test` → PASS**
- [ ] **Step 5: Commit** `feat: rozpoznání času z přepsané řeči`

---

### Task 3: Levely, pravidla kola, ukládání

**Files:**
- Create: `src/core/levels.js`, `src/core/game.js`, `src/core/storage.js`
- Test: `tests/levels.test.js`, `tests/game.test.js`, `tests/storage.test.js`

**Interfaces:**
- Produces:
  - `LEVELS: Array<{id: 1..5, minutes: number[]}>` – 1: `[0]`, 2: `[30]`, 3: `[15]`, 4: `[45]`, 5: `[0, 15, 30, 45]`.
  - `generateRound(levelId: number, rng: () => number = Math.random): Array<{h, m}>` – 5 různých časů; level 5 obsahuje každý typ minut aspoň jednou.
  - `demoTimes(levelId: number): Array<{h, m}>` – 3 časy pro ukázku (levely 1–4), level 5 `[]`.
  - `createRound(questions): Round`, kde `Round = {questions, index: number, phase: 'first'|'second'|'repeat', stars: number, firstTry: number, done: boolean}`.
  - `answer(round: Round, outcome: 'correct'|'wrong'|'unclear'|'parent'): {round: Round, event: 'correct'|'retry'|'reveal'|'again'|'skip', starsWon: number}` – čistá funkce, vrací nový `Round`.
  - `roundPassed(round: Round): boolean` – `firstTry >= 4`.
  - `loadState(storage): {stars: number, unlocked: number}`, `saveState(storage, state): void`, `applyRound(state, levelId, round): state` – klíč `hodiny-hra-v1`; `storage` má `getItem`/`setItem`.

Pravidla `answer` (ze specifikace):

| phase | outcome | event | hvězdičky | dál |
|---|---|---|---|---|
| first | correct / parent | correct | 2, `firstTry+1` | další otázka |
| first | wrong | retry | 0 | phase `second` |
| second | correct / parent | correct | 1 | další otázka |
| second | wrong | reveal | 0 | phase `repeat` |
| repeat | correct / parent | correct | 1 | další otázka |
| repeat | wrong | skip | 0 | další otázka |
| kterákoli | unclear | again | 0 | beze změny |

Po páté otázce `done: true`. `applyRound` přičte `round.stars` a při `roundPassed` nastaví `unlocked = max(unlocked, levelId + 1)`, nejvýš 5.

- [ ] **Step 1: Napsat padající testy**

```js
// tests/levels.test.js
test('kolo má 5 různých časů správného typu', () => {
  for (const id of [1, 2, 3, 4]) {
    const q = generateRound(id);
    assert.equal(q.length, 5);
    assert.equal(new Set(q.map(t => `${t.h}:${t.m}`)).size, 5);
    assert.ok(q.every(t => t.h >= 1 && t.h <= 12 && LEVELS[id - 1].minutes.includes(t.m)));
  }
});
test('level 5 má každý typ aspoň jednou', () => {
  for (let i = 0; i < 50; i++) {
    const mins = new Set(generateRound(5).map(t => t.m));
    assert.deepEqual([...mins].sort((a, b) => a - b), [0, 15, 30, 45]);
  }
});
test('ukázka', () => {
  assert.equal(demoTimes(2).length, 3);
  assert.ok(demoTimes(2).every(t => t.m === 30));
  assert.deepEqual(demoTimes(5), []);
});

// tests/game.test.js
const Q = [1, 2, 3, 4, 5].map(h => ({ h, m: 0 }));
const play = (outcomes) => outcomes.reduce((r, o) => answer(r, o).round, createRound(Q));

test('správně napoprvé dává 2 hvězdičky', () => {
  const { round, event, starsWon } = answer(createRound(Q), 'correct');
  assert.deepEqual([event, starsWon, round.index, round.firstTry], ['correct', 2, 1, 1]);
});
test('druhý pokus dává 1 hvězdičku a nepočítá se jako napoprvé', () => {
  const r = play(['wrong', 'correct']);
  assert.deepEqual([r.stars, r.firstTry, r.index, r.phase], [1, 0, 1, 'first']);
});
test('dvakrát špatně odhalí odpověď, zopakování dává 1', () => {
  assert.equal(answer(play(['wrong']), 'wrong').event, 'reveal');
  const r = play(['wrong', 'wrong', 'correct']);
  assert.deepEqual([r.stars, r.index], [1, 1]);
});
test('špatné zopakování jde dál bez hvězdiček', () => {
  const res = answer(play(['wrong', 'wrong']), 'wrong');
  assert.deepEqual([res.event, res.starsWon, res.round.index], ['skip', 0, 1]);
});
test('nerozuměl nic nemění', () => {
  const before = play(['wrong']);
  const res = answer(before, 'unclear');
  assert.equal(res.event, 'again');
  assert.deepEqual(res.round, before);
});
test('uznání rodičem platí jako správně', () => {
  assert.equal(play(['parent']).firstTry, 1);
});
test('konec kola a odemčení', () => {
  const r = play(['correct', 'correct', 'correct', 'correct', 'wrong', 'correct']);
  assert.ok(r.done); assert.equal(r.stars, 9); assert.ok(roundPassed(r));
  const r2 = play(['correct', 'correct', 'correct', 'wrong', 'correct', 'wrong', 'correct']);
  assert.ok(r2.done); assert.ok(!roundPassed(r2));
});
test('answer nemění vstup', () => {
  const r = createRound(Q); answer(r, 'correct');
  assert.equal(r.index, 0);
});

// tests/storage.test.js
const mem = (init = {}) => ({ d: { ...init }, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } });
test('výchozí stav', () => assert.deepEqual(loadState(mem()), { stars: 0, unlocked: 1 }));
test('poškozený stav se nahradí výchozím', () => {
  assert.deepEqual(loadState(mem({ 'hodiny-hra-v1': '{nesmysl' })), { stars: 0, unlocked: 1 });
  assert.deepEqual(loadState(mem({ 'hodiny-hra-v1': '{"stars":"x","unlocked":99}' })), { stars: 0, unlocked: 1 });
});
test('uložení a načtení', () => {
  const s = mem(); saveState(s, { stars: 7, unlocked: 2 });
  assert.deepEqual(loadState(s), { stars: 7, unlocked: 2 });
});
test('applyRound přičítá a odemyká nejvýš do 5', () => {
  const passed = { stars: 10, firstTry: 5 }, failed = { stars: 4, firstTry: 2 };
  assert.deepEqual(applyRound({ stars: 3, unlocked: 1 }, 1, passed), { stars: 13, unlocked: 2 });
  assert.deepEqual(applyRound({ stars: 3, unlocked: 1 }, 1, failed), { stars: 7, unlocked: 1 });
  assert.deepEqual(applyRound({ stars: 0, unlocked: 5 }, 5, passed), { stars: 10, unlocked: 5 });
  assert.deepEqual(applyRound({ stars: 0, unlocked: 4 }, 1, passed), { stars: 10, unlocked: 4 });
});
```

- [ ] **Step 2: `npm test` → FAIL**
- [ ] **Step 3: Implementovat tři moduly podle Interfaces a tabulky pravidel**
- [ ] **Step 4: `npm test` → PASS**
- [ ] **Step 5: Commit** `feat: levely, pravidla kola a ukládání stavu`

---

### Task 4: Ciferník a hlasové rozhraní

**Files:**
- Create: `src/ui/clock.js`, `src/platform/speech.js`
- Test: `tests/clock.test.js`

**Interfaces:**
- Produces:
  - `handAngles(h, m): {hour: number, minute: number}` – stupně od dvanáctky po směru hodin; `hour = (h % 12) * 30 + m * 0.5`, `minute = m * 6`.
  - `renderClock(svg: SVGElement, h, m, {animate?: boolean}): void` – čísla 1–12, čárky po pěti minutách, krátká silná hodinová ručička a dlouhá tenká minutová, každá jinou barvou.
  - `speech.support(): {listen: boolean, speak: boolean, czechVoice: boolean}`
  - `speech.speak(text: string): Promise<void>` – `cs-CZ`, o něco pomaleji (`rate` 0.9); vyřeší se po domluvení i při chybě.
  - `speech.listen(): Promise<{alternatives: string[]} | {error: 'denied'|'network'|'busy'|'other'}>` – `lang: 'cs-CZ'`, `maxAlternatives: 5`, `interimResults: false`. Ticho (`no-speech`, konec bez výsledku) vrací `{alternatives: []}`. Volání během běžícího poslechu vrací `{error: 'busy'}`. Před poslechem zruší probíhající mluvení.

- [ ] **Step 1: Padající test úhlů**

```js
test('úhly ručiček', () => {
  assert.deepEqual(handAngles(3, 0), { hour: 90, minute: 0 });
  assert.deepEqual(handAngles(3, 30), { hour: 105, minute: 180 });
  assert.deepEqual(handAngles(12, 15), { hour: 7.5, minute: 90 });
  assert.deepEqual(handAngles(12, 45), { hour: 22.5, minute: 270 });
});
```

- [ ] **Step 2: `npm test` → FAIL**
- [ ] **Step 3: Implementovat `clock.js`** (`handAngles` bez přístupu k DOM, aby šel testovat v Node)
- [ ] **Step 4: Implementovat `speech.js`** nad `window.SpeechRecognition || window.webkitSpeechRecognition` a `speechSynthesis`; hlasy se načítají asynchronně (`voiceschanged`).
- [ ] **Step 5: `npm test` → PASS**
- [ ] **Step 6: Commit** `feat: ciferník a hlasové rozhraní`

---

### Task 5: Obrazovky a propojení hry

**Files:**
- Create: `index.html`, `styles.css`, `src/ui/app.js`, `manifest.webmanifest`, `icon.svg`

**Interfaces:**
- Consumes: vše z úkolů 1–4.

Chování:
- **Mapa:** 5 dlaždic s čísly, zamčené se zámkem a neklikací, nahoře počet hvězdiček.
- **Start levelu:** u levelů 1–4 ukázka z `demoTimes` – ručičky se přesunou, hra řekne `timeToPhrase`. Ukázka jde přeskočit ťuknutím.
- **Otázka:** `renderClock`, hra řekne „Kolik je hodin?". Mikrofon → `speech.listen()` → `judge` → `answer`. Během poslechu je mikrofon vizuálně aktivní a další ťuknutí nic nedělá.
- **Události:** `correct` → radostná animace a zvuk, hra řekne „Výborně!" a čas; `retry` → „Zkus to ještě jednou."; `reveal` → hra řekne čas a „Řekni to po mně."; `again` → „Neslyšela jsem tě, řekni to znovu."; `skip` → hra řekne čas a jde dál.
- **Chyby poslechu:** `denied` a `network` ukážou hlášku pro rodiče (text smí být), pokus se nepočítá; `busy` se ignoruje.
- **Reproduktor:** zopakuje aktuální pokyn. Ve fázi `repeat` řekne i čas.
- **Tlačítko pro rodiče:** malé, v rohu, reaguje až na podržení 1 s → `answer(round, 'parent')`.
- **Konec kola:** získané hvězdičky, `applyRound` + `saveState`, tlačítka znovu a mapa jako obrázky.
- **Při spuštění:** když `support().listen` je false → hláška „Otevřete hru v Chromu"; když chybí český hlas → hláška, hra jde hrát dál.
- **Vzhled:** na výšku, vše se vejde na obrazovku telefonu bez posouvání, dotykové plochy aspoň 64 px, veselé kontrastní barvy. Zvuky efektů přes Web Audio (krátké tóny), bez zvukových souborů.
- **Manifest:** `display: standalone`, `orientation: portrait`, `lang: cs`, ikona SVG.

- [ ] **Step 1: Napsat `index.html`, `styles.css`, `app.js`, manifest a ikonu**
- [ ] **Step 2: Spustit lokálně** `npx serve` nebo `python3 -m http.server` v kořeni projektu a otevřít v prohlížeči na `localhost`
- [ ] **Step 3: Ověřit v prohlížeči při šířce telefonu**
  - mapa ukazuje level 1 odemčený, 2–5 zamčené;
  - ukázka levelu 1 proběhne a jde přeskočit;
  - tlačítkem pro rodiče projít celé kolo → konec kola ukáže 10 hvězdiček, level 2 se odemkne, po obnovení stránky stav zůstane;
  - konzole bez chyb;
  - s ručně poškozeným `localStorage['hodiny-hra-v1']` hra naběhne od nuly.
- [ ] **Step 4: Ověřit vyhodnocení bez mikrofonu** – v konzoli podvrhnout `speech.listen` hodnotami `{alternatives: ['půl čtvrté']}`, `{alternatives: []}`, `{error: 'denied'}` a zkontrolovat reakce `correct` / `again` / hláška.
- [ ] **Step 5: `npm test` → PASS, commit** `feat: obrazovky a propojení hry`

---

### Task 6: Zveřejnění (jen po Pavlově souhlasu)

- [ ] **Step 1: Zeptat se Pavla**, zda smí vzniknout veřejný repozitář `hodiny-hra` pod účtem `pavel970` s GitHub Pages, a zda souhlas platí i pro další úpravy.
- [ ] **Step 2: Po souhlasu** `gh repo create hodiny-hra --public --source=. --push`, zapnout Pages z větve `main`, kořen `/`.
- [ ] **Step 3: Ověřit**, že `https://pavel970.github.io/hodiny-hra/` vrací hru, a poslat Pavlovi adresu s návodem „přidat na plochu".
- [ ] **Step 4: Pavel zkouší v telefonu s dítětem** – mikrofon, český hlas, srozumitelnost; zpětná vazba určí další úpravy.
