// Mluvení a poslech. Jediné místo, které sahá na hlasové funkce prohlížeče;
// při zabalení do Android aplikace se vymění jen tento soubor.

const LANG = 'cs-CZ';
const Recognition = () => window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = () => window.speechSynthesis;

let active = null;      // běžící poslech: { rec, settle }
let speaking = null;    // právě mluvená věta: { utterance, done }
                        // (odkaz se drží schválně: Chrome jinak větu uklidí a neohlásí její konec)

function czechVoice() {
  return synth()?.getVoices().find((v) => v.lang?.toLowerCase().replace('_', '-').startsWith('cs')) ?? null;
}

export function support() {
  return { listen: Boolean(Recognition()), speak: Boolean(synth()) };
}

// Hlasy se načítají se zpožděním. Vrací true/false, nebo null, když to nejde zjistit.
export function hasCzechVoice(timeoutMs = 2000) {
  const s = synth();
  if (!s) return Promise.resolve(false);
  const check = () => (s.getVoices().length ? Boolean(czechVoice()) : null);
  if (check() !== null) return Promise.resolve(check());
  return new Promise((resolve) => {
    const done = () => { s.removeEventListener?.('voiceschanged', done); resolve(check()); };
    s.addEventListener?.('voiceschanged', done);
    setTimeout(done, timeoutMs);
  });
}

// Umlčí hru a hned ukončí čekání na domluvení (nespoléhá na událost z prohlížeče).
export function stopSpeaking() {
  const current = speaking;
  speaking = null;
  synth()?.cancel();
  current?.done();
}

export function speak(text) {
  const s = synth();
  if (!s || !text) return Promise.resolve();
  stopSpeaking();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LANG;
    u.rate = 0.9;
    const voice = czechVoice();
    if (voice) u.voice = voice;
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      clearTimeout(guard);
      if (speaking?.utterance === u) speaking = null;
      resolve();
    };
    // pojistka: některé prohlížeče událost konce neodešlou
    const guard = setTimeout(done, 1500 + text.length * 90);
    u.onend = done;
    u.onerror = done;
    speaking = { utterance: u, done };
    s.speak(u);
  });
}

// Ukončí poslech; když prohlížeč konec neohlásí, uvolní mikrofon po krátké lhůtě sám.
export function stopListening(graceMs = 400) {
  const current = active;
  if (!current) return;
  try { current.rec.abort(); } catch { /* už neběží */ }
  setTimeout(() => current.settle(), graceMs);
}

export function listen(timeoutMs = 12000) {
  if (active) return Promise.resolve({ error: 'busy' });
  const R = Recognition();
  if (!R) return Promise.resolve({ error: 'other' });
  stopSpeaking();
  return new Promise((resolve) => {
    const rec = new R();
    rec.lang = LANG;
    rec.maxAlternatives = 5;
    rec.interimResults = false;
    rec.continuous = false;
    let result = { alternatives: [] };
    let settled = false;
    const settle = () => {
      if (settled) return;
      settled = true;
      clearTimeout(watchdog);
      if (active?.rec === rec) active = null;
      resolve(result);
    };
    // hlídač: bez něj by mikrofon zůstal zablokovaný, kdyby prohlížeč neohlásil konec
    const watchdog = setTimeout(() => {
      try { rec.abort(); } catch { /* už neběží */ }
      settle();
    }, timeoutMs);

    rec.onresult = (e) => {
      const last = e.results[e.results.length - 1];
      result = { alternatives: Array.from(last, (a) => a.transcript) };
    };
    rec.onerror = (e) => {
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
      if (e.error === 'network' || (e.error === 'service-not-allowed' && offline)) result = { error: 'network' };
      else if (e.error === 'not-allowed' || e.error === 'service-not-allowed') result = { error: 'denied' };
      else if (e.error === 'no-speech' || e.error === 'aborted') result = { alternatives: [] };
      else result = { error: 'other' };
    };
    rec.onend = settle;
    active = { rec, settle };
    try {
      rec.start();
    } catch {
      result = { error: 'other' };
      settle();
    }
  });
}
