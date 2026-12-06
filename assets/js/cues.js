// Spoken timer cues for timed work in the Kite Club members' area (mock tests and timed homework):
// "Ready? Start now!", "One minute left." and "Time's up! Pencils down." Every cue is also shown on screen,
// so timing still works with the sound off or in a browser that can't speak. Uses the browser's own voice (Web Speech API).
import { forSpeech } from './pronounce.js';
import { speakText, sayAs, stopOwnVoice } from './voices.js';
const KEY = 'kp-cue-sound';
const speech = typeof speechSynthesis !== 'undefined';
let voice = null;
const pickVoice = () => { const vs = speechSynthesis.getVoices(); voice = vs.find(v => /en-GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null; };
if (speech) { pickVoice(); speechSynthesis.addEventListener?.('voiceschanged', pickVoice); }

export const canSpeak = () => speech;
export function soundOn() { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } }
export function setSound(on) { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* fine */ } if (!on) { stopOwnVoice(); if (speech) speechSynthesis.cancel(); } }
export function speak(text) {
  if (!speech || !soundOn()) return;
  speechSynthesis.cancel(); const t = forSpeech(text); sayAs('pip', t, { rate: .95, device: () => speakText(t, { voice, rate: .95 }) });
}
export const CUE = { start: 'Ready? Start now!', minute: 'One minute left.', end: 'Time’s up! Pencils down.' };

/**
 * Cues for one timed session. show(text) puts the cue on screen.
 * Call start() once, tick(secondsLeft) as the clock runs, and end() when time runs out.
 * The one-minute cue is only given when the session is longer than 90 seconds.
 */
export function timerCues(limitSec, show = () => {}) {
  let warned = limitSec <= 90, ended = false;
  const cue = k => { show(CUE[k]); speak(CUE[k]); };
  return {
    start: () => cue('start'),
    tick: left => { if (!warned && left <= 60 && left > 0) { warned = true; cue('minute'); } },
    end: () => { if (!ended) { ended = true; cue('end'); } },
  };
}
