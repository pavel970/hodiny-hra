import test from 'node:test';
import assert from 'node:assert/strict';

// Falešný prohlížeč: jen to, na co speech.js sahá.
const utterances = [];
let lastRec = null;
class FakeRec {
  constructor() { lastRec = this; this.aborted = false; }
  start() {}
  abort() { this.aborted = true; }
}
globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
globalThis.window = {
  SpeechRecognition: FakeRec,
  speechSynthesis: { speaking: false, getVoices: () => [], cancel() {}, speak(u) { utterances.push(u); } },
};
const online = (value) => Object.defineProperty(globalThis, 'navigator', { value: { onLine: value }, configurable: true });
online(true);

const speech = await import('../src/platform/speech.js');
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));

test('poslech skončí sám, když prohlížeč neohlásí konec', async () => {
  const result = await speech.listen(30);
  assert.deepEqual(result, { alternatives: [] });
  assert.ok(lastRec.aborted);
  // a mikrofon jde použít znovu
  const again = speech.listen(30);
  lastRec.onend();
  assert.deepEqual(await again, { alternatives: [] });
});
test('souběžný poslech se odmítne', async () => {
  const first = speech.listen(1000);
  assert.deepEqual(await speech.listen(1000), { error: 'busy' });
  lastRec.onend();
  await first;
});
test('stopListening uvolní mikrofon i bez události konce', async () => {
  const pending = speech.listen(60000);
  speech.stopListening(20);
  assert.deepEqual(await pending, { alternatives: [] });
});
test('service-not-allowed bez internetu je chyba sítě', async () => {
  online(false);
  const pending = speech.listen(1000);
  lastRec.onerror({ error: 'service-not-allowed' }); lastRec.onend();
  assert.deepEqual(await pending, { error: 'network' });
  online(true);
  const pending2 = speech.listen(1000);
  lastRec.onerror({ error: 'not-allowed' }); lastRec.onend();
  assert.deepEqual(await pending2, { error: 'denied' });
});
test('stopSpeaking hned ukončí čekání na domluvení', async () => {
  let done = false;
  const pending = speech.speak('Podívej se a poslouchej.').then(() => { done = true; });
  await tick(5);
  assert.equal(done, false);
  speech.stopSpeaking();
  await pending;
  assert.equal(done, true);
});
test('nová věta ukončí čekání na předchozí', async () => {
  let first = false;
  speech.speak('První.').then(() => { first = true; });
  const second = speech.speak('Druhá.');
  await tick(5);
  assert.equal(first, true);
  utterances.at(-1).onend();
  await second;
});
