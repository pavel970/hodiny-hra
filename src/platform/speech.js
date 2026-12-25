// Mluvení a poslech. Jediné místo, které sahá na hlasové funkce prohlížeče;
// při zabalení do Android aplikace se vymění jen tento soubor.

const LANG = 'cs-CZ';
const Recognition = () => window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = () => window.speechSynthesis;

let active = null; // běžící poslech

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

export function stopSpeaking() {
  synth()?.cancel();
}

export function speak(text) {
  const s = synth();
  if (!s || !text) return Promise.resolve();
  s.cancel();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LANG;
    u.rate = 0.9;
    const voice = czechVoice();
    if (voice) u.voice = voice;
    let finished = false;
    const done = () => { if (!finished) { finished = true; clearTimeout(guard); resolve(); } };
    // pojistka: některé prohlížeče událost konce neodešlou
    const guard = setTimeout(done, 3000 + text.length * 120);
    u.onend = done;
    u.onerror = done;
    s.speak(u);
  });
}

export function stopListening() {
  try { active?.abort(); } catch { /* už neběží */ }
}

export function listen() {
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
    rec.onresult = (e) => {
      const last = e.results[e.results.length - 1];
      result = { alternatives: Array.from(last, (a) => a.transcript) };
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') result = { error: 'denied' };
      else if (e.error === 'network') result = { error: 'network' };
      else if (e.error === 'no-speech' || e.error === 'aborted') result = { alternatives: [] };
      else result = { error: 'other' };
    };
    rec.onend = () => { active = null; resolve(result); };
    active = rec;
    try {
      rec.start();
    } catch {
      active = null;
      resolve({ error: 'other' });
    }
  });
}
