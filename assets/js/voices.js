// Which device voice each tutor speaks with. Shared by the lessons (tutor.js) and the Skills Studio checks (skills-page.js),
// so a tutor sounds the same everywhere: Kai and Pip get a male voice, Amara, Aisha and Rosa a female one.
// Device voices differ (Windows/Edge has natural "Online" voices, Apple has "Premium"/"Enhanced" ones, Chrome has Google's).
// We rank them and use the best match. Families can't change the voices: only the KitePrep admin can, on the server.
import { CREW } from './crew.js';

export const VOICE_KEY = 'studywise:voice';
export const PITCH = 1.05; // natural pitch; each tutor nudges it slightly (crew.js)
const FEMALE = /Female|Sonia|Libby|Maisie|Serena|Kate|Martha|Stephanie|Hazel|Susan|Fiona|Moira|Tessa|Samantha|Karen|Emma|Amy|Bella|Zira|Jenny|Aria|Ava\b|Allison|Joanna|Natasha|Clara|Sara\b|Victoria|Veena|Nicky|Abbi|Bethany|Hollie|Olivia|Sienna/i;
const MALE = /\bMale|Ryan|Thomas|Daniel|Arthur|Oliver|George|Alfie|Elliot|Noah|Guy|Brian|Rishi|Aaron|Alex\b|Tom\b|James|William|Jamie|Nathan|Evan|Christopher|Eric|Andrew|Ethan|Mark\b|David\b|Lee\b|Gordon|Malcolm|Ollie|Harry/i;
const NOVELTY = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Good News|Hysterical|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Pipe Organ|Grandma|Grandpa|Eddy|Flo|Reed|Rocko|Sandy|Shelley|Junior|Ralph|Fred|Kathy|Princess/i;
const GOOD = /Sonia|Libby|Ryan|Thomas|Maisie|Serena|Kate|Daniel|Arthur|Martha|Stephanie|Oliver|Google UK English/i;

// Older versions let families pick a voice and speed on their device. That choice is now ignored and cleared.
try { if (typeof localStorage !== 'undefined') localStorage.removeItem(VOICE_KEY); } catch (e) { /* private mode */ }
export const loadPrefs = () => ({});
export const voiceRate = () => +(loadPrefs().rate || 1);
export function rankVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const score = v => (v.lang.replace('_', '-') === 'en-GB' ? 40 : v.lang.startsWith('en') ? 10 : -100) + (/Natural|Neural|Online/i.test(v.name) ? 30 : 0) + (/Premium|Enhanced/i.test(v.name) ? 25 : 0) + (GOOD.test(v.name) ? 15 : 0) - (NOVELTY.test(v.name) ? 200 : 0) - (/Compact/i.test(v.name) ? 5 : 0);
  return speechSynthesis.getVoices().map(v => ({ v, s: score(v) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).map(x => x.v);
}
/** The family's chosen voice, or the best voice on this device. */
export function bestVoice() { const ranked = rankVoices(); if (!ranked.length) return null; const want = loadPrefs().name; return (want && ranked.find(v => v.name === want)) || ranked[0]; }
const sheFor = who => !!CREW[who]?.she;
/** The voice for one tutor: a voice that matches them (male for Kai and Pip, female for Amara, Aisha and Rosa), never one that clearly doesn't, if the device has a choice. */
export function voiceFor(who = 'pip') {
  const ranked = rankVoices(); if (!ranked.length) return null; const want = loadPrefs().name;
  if (want) return ranked.find(v => v.name === want) || ranked[0];
  const [match, other] = sheFor(who) ? [FEMALE, MALE] : [MALE, FEMALE];
  return ranked.find(v => match.test(v.name)) || ranked.find(v => !other.test(v.name)) || ranked[0];
}
/** Pitch for a tutor. If the device only has a voice of the other kind, the pitch is moved so the tutor still sounds like themselves. */
export function pitchFor(who = 'pip', v = null) {
  const base = CREW[who]?.pitch || PITCH; if (!v) return base;
  const she = sheFor(who);
  if (!she && FEMALE.test(v.name) && !MALE.test(v.name)) return +(base * .8).toFixed(2);
  if (she && MALE.test(v.name) && !FEMALE.test(v.name)) return +(base * 1.2).toFixed(2);
  return base;
}

/* ---------- speaking long text without it being cut off ---------- */
// Some browsers (notably Chrome) stop a single long utterance after about 15 seconds, so the end of a long question or
// instruction was lost. Text is split at sentence ends (then commas) into short pieces that are queued one after another.
export function chunksOf(text, max = 160) {
  const parts = String(text ?? '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?;:])\s+(?=\S)/).filter(Boolean);
  const small = []; // break any piece that is still too long at commas, then at spaces
  for (const p of parts) {
    if (p.length <= max) { small.push(p); continue; }
    const bits = p.split(/(?<=,)\s+/).flatMap(x => x.length <= max ? [x] : x.split(/\s+/));
    let cur = ''; for (const w of bits) { if (cur && (cur + ' ' + w).length > max) { small.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; } if (cur) small.push(cur);
  }
  const out = []; for (const p of small) { if (out.length && (out.at(-1) + ' ' + p).length <= max) out[out.length - 1] += ' ' + p; else out.push(p); }
  return out;
}
let speechGen = 0;
/** Speak text as a queue of short pieces. onstart fires once at the start, onend once when it has all been said (or was stopped). */
export function speakText(text, { voice = null, pitch = 1, rate = 1, lang = 'en-GB', onstart, onend } = {}) {
  const my = ++speechGen; const parts = chunksOf(text); let i = 0, started = false, finished = false;
  const fin = () => { if (finished) return; finished = true; onend?.(); };
  const next = () => {
    if (my !== speechGen || i >= parts.length) return fin();
    const u = new SpeechSynthesisUtterance(parts[i++]); if (voice) u.voice = voice; u.pitch = pitch; u.rate = rate; u.lang = voice?.lang || lang;
    u.onstart = () => { if (!started) { started = true; onstart?.(); } };
    u.onend = next; u.onerror = e => (e?.error === 'interrupted' || e?.error === 'canceled') ? fin() : next();
    speechSynthesis.speak(u);
  };
  next();
  return { parts: parts.length, stop: () => { speechGen++; fin(); } };
}
/** A rough idea of how long text takes to say, for safety timers (about 2.3 words a second at normal speed). */
export const speechMs = (text, rate = 1) => Math.max(2500, String(text ?? '').split(/\s+/).length / 2.3 * 1000 / (rate || 1));

/* ---------- each tutor's own ElevenLabs voice (when the server has one), the device voice otherwise ---------- */
// The server holds the API key and the fixed voice cast (server/voice.js), and keeps every line it has made, so a tutor
// always sounds the same. Here we only ask the server for a line and play it. Any problem: the device voice takes over.
let cloud = null; const made = new Map(); let playing = null;
function cloudStatus() {
  if (cloud) return cloud;
  cloud = (typeof fetch === 'undefined' || typeof Audio === 'undefined') ? Promise.resolve({ enabled: false, cast: {} })
    : fetch('/api/voice', { credentials: 'same-origin' }).then(r => r.ok ? r.json() : { enabled: false, cast: {} }).catch(() => ({ enabled: false, cast: {} }));
  return cloud;
}
/** Forget what the server said (after logging in or out). */
export const resetCharacterVoices = () => { cloud = null; };
/** Does this tutor have their own recorded voice right now? */
export const hasOwnVoice = async who => !!(await cloudStatus()).cast?.[who];
async function lineUrl(who, text) {
  const k = who + '\n' + text; if (made.has(k)) return made.get(k);
  const r = await fetch('/api/voice', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ who, text }) });
  if (!r.ok) throw new Error('voice ' + r.status);
  const url = URL.createObjectURL(await r.blob()); made.set(k, url);
  if (made.size > 150) { const [old, u] = made.entries().next().value; made.delete(old); URL.revokeObjectURL(u); }
  return url;
}
/** Stop any tutor line that is playing. */
export function stopOwnVoice() { if (playing) { const p = playing; playing = null; p.stop(); } }
/**
 * Say text as one tutor. Uses their own ElevenLabs voice when there is one, otherwise device(), which should start
 * the device voice. onstart/onend fire once. Returns { stop }.
 */
export function sayAs(who, text, { rate = 1, onstart, onend, device } = {}) {
  stopOwnVoice(); let stopped = false, ended = false, audio = null;
  const fin = () => { if (ended) return; ended = true; onend?.(); };
  const handle = { stop: () => { stopped = true; if (audio) { audio.pause(); audio.src = ''; } fin(); } };
  playing = handle;
  const fallback = () => { if (stopped) return; if (playing === handle) playing = null; device ? device() : fin(); };
  (async () => {
    if (!(await hasOwnVoice(who))) return fallback();
    const url = await lineUrl(who, String(text)); if (stopped) return;
    audio = new Audio(url); audio.playbackRate = rate || 1; audio.preservesPitch = true;
    audio.onplaying = () => onstart?.(); audio.onended = () => { if (playing === handle) playing = null; fin(); };
    audio.onerror = fallback;
    await audio.play();
  })().catch(fallback);
  return handle;
}
