// Character voices from ElevenLabs. Each tutor has ONE voice, fixed here (the "voice cast"): the voice, the model and every
// setting are locked, and each line is generated once and kept on disk, so a line always sounds exactly the same.
// The API key stays on the server (ELEVENLABS_API_KEY) and is never sent to the browser. Without it, the app uses the
// device's own voices, as before.
//
// INCOMPLETE INTEGRATION: the voice IDs are not chosen yet. Pick a voice for each tutor in the ElevenLabs voice library and
// set ELEVENLABS_VOICE_PIP, _AMARA, _KAI, _AISHA and _ROSA. A tutor without a voice ID keeps the device voice.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, statSync, renameSync } from 'node:fs';
import { join } from 'node:path';

import { CAST, MODEL, FORMAT } from '../assets/js/voice-cast.js';
export { CAST, MODEL, FORMAT };
const overrides = {}; // set from the admin dashboard (saved in the settings table)
export const setVoiceOverride = (who, id) => { if (id) overrides[who] = id; else delete overrides[who]; };
export const voiceIdFor = who => overrides[who] || (process.env['ELEVENLABS_VOICE_' + String(who).toUpperCase()] || '').trim() || null;
export const voiceSource = who => overrides[who] ? 'admin' : (process.env['ELEVENLABS_VOICE_' + String(who).toUpperCase()] || '').trim() ? 'env' : null;
export const voiceEnabled = () => !!process.env.ELEVENLABS_API_KEY;
export const cacheDir = () => process.env.VOICE_CACHE_DIR || 'data/voice-cache';
export const MAX_CHARS = 800;

/** The fingerprint of a tutor's voice: voice + model + settings. Shown in the admin voice log; part of every cache key. */
export const fingerprint = who => { const c = CAST[who]; return createHash('sha256').update(JSON.stringify([voiceIdFor(who), MODEL, FORMAT, c.settings, c.seed])).digest('hex').slice(0, 12); };
const keyFor = (who, text) => createHash('sha256').update(fingerprint(who) + '\n' + text).digest('hex');
export const cleanText = t => String(t ?? '').replace(/\s+/g, ' ').trim();

/** Who can speak with their own ElevenLabs voice right now. */
export function voiceStatus() {
  const on = voiceEnabled();
  return { enabled: on, model: MODEL, cast: Object.fromEntries(Object.keys(CAST).map(w => [w, on && !!voiceIdFor(w)])) };
}

/** The voice log for the admin page: each tutor, their locked voice and settings, and how many lines are saved. */
export function voiceLog() {
  const dir = cacheDir(); const counts = {}; let bytes = 0;
  if (existsSync(dir)) for (const w of readdirSync(dir)) { const d = join(dir, w); try { for (const f of readdirSync(d)) if (f.endsWith('.mp3')) { counts[w] = (counts[w] || 0) + 1; bytes += statSync(join(d, f)).size; } } catch (e) { /* not a folder */ } }
  return { enabled: voiceEnabled(), model: MODEL, format: FORMAT, cacheMB: +(bytes / 1048576).toFixed(1),
    cast: Object.entries(CAST).map(([id, c]) => ({ id, name: c.name, role: c.role, brief: c.brief, voiceId: voiceIdFor(id), source: voiceSource(id), settings: c.settings, seed: c.seed, fingerprint: fingerprint(id), lines: counts[id + '-' + fingerprint(id)] || 0, ready: voiceEnabled() && !!voiceIdFor(id) })) };
}

const inflight = new Map();
/** The audio for one line, from the saved copy or made once by ElevenLabs. Returns a Buffer (MP3). */
export async function speech(who, text, { fetchImpl = fetch, guard = () => {} } = {}) {
  const c = CAST[who]; if (!c) throw Object.assign(new Error('Unknown tutor'), { status: 400 });
  const t = cleanText(text); if (!t) throw Object.assign(new Error('Nothing to say'), { status: 400 }); if (t.length > MAX_CHARS) throw Object.assign(new Error('Too long'), { status: 400 });
  const vid = voiceIdFor(who); if (!voiceEnabled() || !vid) throw Object.assign(new Error('This tutor has no voice set up yet.'), { status: 503 });
  const dir = join(cacheDir(), who + '-' + fingerprint(who)); const file = join(dir, keyFor(who, t) + '.mp3');
  if (existsSync(file)) return { audio: readFileSync(file), cached: true };
  const k = file; if (inflight.has(k)) return inflight.get(k);
  guard();
  const job = (async () => {
    const r = await fetchImpl(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(vid)}?output_format=${FORMAT}`, {
      method: 'POST', headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text: t, model_id: MODEL, voice_settings: c.settings, seed: c.seed })
    });
    if (!r.ok) throw Object.assign(new Error('The voice service is unavailable (' + r.status + ').'), { status: 502 });
    const audio = Buffer.from(await r.arrayBuffer()); if (!audio.length) throw Object.assign(new Error('No audio came back.'), { status: 502 });
    mkdirSync(dir, { recursive: true }); const tmp = file + '.tmp'; writeFileSync(tmp, audio); renameSync(tmp, file);
    return { audio, cached: false };
  })();
  inflight.set(k, job); try { return await job; } finally { inflight.delete(k); }
}
