// Character voices: each tutor has one fixed ElevenLabs voice, the key never leaves the server, and every line is made
// once and saved, so it sounds the same every time. Uses a fake ElevenLabs API; nothing is sent anywhere.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✓ ' + m); };
const dir = mkdtempSync(join(tmpdir(), 'kp-voice-'));
process.env.VOICE_CACHE_DIR = dir; delete process.env.ELEVENLABS_API_KEY;
for (const w of ['PIP', 'AMARA', 'KAI', 'AISHA', 'ROSA']) delete process.env['ELEVENLABS_VOICE_' + w];
const V = await import('../server/voice.js');
const { CREW_ORDER } = await import('../assets/js/crew.js');

const calls = []; const fake = async (url, init) => { calls.push({ url, init, body: JSON.parse(init.body) }); return { ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode('MP3:' + url + '|' + init.body).buffer }; };
const fails = async () => ({ ok: false, status: 500, arrayBuffer: async () => new ArrayBuffer(0) });
const err = async p => { try { await p; return null; } catch (e) { return e; } };

ok(CREW_ORDER.every(w => V.CAST[w]) && Object.keys(V.CAST).length === CREW_ORDER.length, 'every tutor has a place in the voice cast');
ok(!V.voiceStatus().enabled && Object.values(V.voiceStatus().cast).every(x => !x), 'without a key, no tutor uses ElevenLabs (the device voice is used)');
ok((await err(V.speech('pip', 'Hello', { fetchImpl: fake })))?.status === 503 && !calls.length, 'nothing is requested before the voices are set up');

process.env.ELEVENLABS_API_KEY = 'xi_test_secret'; process.env.ELEVENLABS_VOICE_PIP = 'voicePip123'; process.env.ELEVENLABS_VOICE_AMARA = 'voiceAmara456';
const st = V.voiceStatus(); ok(st.enabled && st.cast.pip && st.cast.amara && !st.cast.kai, 'tutors with a voice ID speak with it; the others keep the device voice');
ok(!JSON.stringify(st).includes('xi_test_secret') && !JSON.stringify(V.voiceLog()).includes('xi_test_secret'), 'the API key is never in what the browser or the admin page receives');

const a = await V.speech('pip', 'Let’s  plan   today.', { fetchImpl: fake }); const c0 = calls[0];
ok(c0.url.includes('/text-to-speech/voicePip123') && c0.init.headers['xi-api-key'] === 'xi_test_secret', 'Pip’s line is made with Pip’s voice, using the key on the server');
ok(c0.body.model_id === V.MODEL && c0.body.seed === V.CAST.pip.seed && JSON.stringify(c0.body.voice_settings) === JSON.stringify(V.CAST.pip.settings), 'the model, seed and every voice setting are the fixed ones from the cast');
ok(c0.body.text === 'Let’s plan today.' && !a.cached, 'the text is tidied the same way every time');
const b = await V.speech('pip', 'Let’s plan today.', { fetchImpl: fake });
ok(b.cached && calls.length === 1 && b.audio.equals(a.audio), 'the same line again is the saved recording: identical audio, no new request');
const am = await V.speech('amara', 'Let’s plan today.', { fetchImpl: fake });
ok(calls.length === 2 && calls[1].url.includes('voiceAmara456') && !am.audio.equals(a.audio), 'each tutor has their own voice for the same words');
await Promise.all([V.speech('pip', 'Twice at once', { fetchImpl: fake }), V.speech('pip', 'Twice at once', { fetchImpl: fake })]);
ok(calls.length === 3, 'two requests for the same new line at once make it only once');

let guarded = 0; const g = () => { guarded++; };
await V.speech('pip', 'Let’s plan today.', { fetchImpl: fake, guard: g }); await V.speech('pip', 'A brand new line', { fetchImpl: fake, guard: g });
ok(guarded === 1, 'only new lines count towards the hourly limit; saved lines are free');
ok((await err(V.speech('kai', 'Hello', { fetchImpl: fake })))?.status === 503, 'a tutor without a voice ID is refused (so the device voice is used)');
ok((await err(V.speech('pip', 'x'.repeat(V.MAX_CHARS + 1), { fetchImpl: fake })))?.status === 400 && (await err(V.speech('nobody', 'Hi', { fetchImpl: fake })))?.status === 400, 'very long text and unknown tutors are refused');
ok((await err(V.speech('pip', 'Service down line', { fetchImpl: fails })))?.status === 502 && (await err(V.speech('pip', 'Service down line', { fetchImpl: fake }))) === null, 'a failed request saves nothing, so the next try works');

const fp = V.fingerprint('pip'); const log = V.voiceLog(); const pip = log.cast.find(c => c.id === 'pip');
ok(pip.voiceId === 'voicePip123' && pip.fingerprint === fp && pip.lines === 4 && pip.ready, 'the voice log shows each tutor’s voice, version and saved lines');
process.env.ELEVENLABS_VOICE_PIP = 'aDifferentVoice'; const fp2 = V.fingerprint('pip');
const c = calls.length; const again = await V.speech('pip', 'Let’s plan today.', { fetchImpl: fake });
ok(fp2 !== fp && !again.cached && calls.length === c + 1 && V.voiceLog().cast.find(x => x.id === 'pip').lines === 1, 'changing a tutor’s voice starts a new version; old recordings are never mixed in');
process.env.ELEVENLABS_VOICE_PIP = 'voicePip123'; ok(V.fingerprint('pip') === fp && (await V.speech('pip', 'Let’s plan today.', { fetchImpl: fake })).cached, 'switching back finds the original recordings unchanged');

rmSync(dir, { recursive: true, force: true });
console.log(`\n${passed} voice checks passed`);
