// Which device voice each tutor speaks with. Shared by the lessons (tutor.js) and the Skills Studio checks (skills-page.js),
// so a tutor sounds the same everywhere: Kai and Pip get a male voice, Amara, Aisha and Rosa a female one.
// Device voices differ (Windows/Edge has natural "Online" voices, Apple has "Premium"/"Enhanced" ones, Chrome has Google's).
// We rank them and use the best match. A family can choose one voice for every tutor (saved on this device).
import { CREW } from './crew.js';

export const VOICE_KEY = 'studywise:voice';
export const PITCH = 1.05; // natural pitch; each tutor nudges it slightly (crew.js)
const FEMALE = /Female|Sonia|Libby|Maisie|Serena|Kate|Martha|Stephanie|Hazel|Susan|Fiona|Moira|Tessa|Samantha|Karen|Emma|Amy|Bella|Zira|Jenny|Aria|Ava\b|Allison|Joanna|Natasha|Clara|Sara\b|Victoria|Veena|Nicky|Abbi|Bethany|Hollie|Olivia|Sienna/i;
const MALE = /\bMale|Ryan|Thomas|Daniel|Arthur|Oliver|George|Alfie|Elliot|Noah|Guy|Brian|Rishi|Aaron|Alex\b|Tom\b|James|William|Jamie|Nathan|Evan|Christopher|Eric|Andrew|Ethan|Mark\b|David\b|Lee\b|Gordon|Malcolm|Ollie|Harry/i;
const NOVELTY = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Good News|Hysterical|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Pipe Organ|Grandma|Grandpa|Eddy|Flo|Reed|Rocko|Sandy|Shelley|Junior|Ralph|Fred|Kathy|Princess/i;
const GOOD = /Sonia|Libby|Ryan|Thomas|Maisie|Serena|Kate|Daniel|Arthur|Martha|Stephanie|Oliver|Google UK English/i;

export const loadPrefs = () => { try { return JSON.parse(localStorage.getItem(VOICE_KEY)) || {}; } catch (e) { return {}; } };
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
