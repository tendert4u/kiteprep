// The voice cast: one fixed ElevenLabs voice set-up per tutor. Shared by the server (server/voice.js), which makes and keeps
// the audio, and the admin Voices page, which shows this log. No secrets here: the API key and the chosen voice IDs are
// server settings (ELEVENLABS_API_KEY, ELEVENLABS_VOICE_<TUTOR>).
export const MODEL = 'eleven_multilingual_v2'; // never changed silently: a new model would change how every tutor sounds
export const FORMAT = 'mp3_44100_128';
/** The cast. Changing a voice or a setting here starts a new "version" of that tutor; lines already made keep their audio. */
export const CAST = {
  pip:   { name: 'Pip',   role: 'Your guide',              brief: 'Young, warm, cheerful British boy-next-door; upbeat but calm.', settings: { stability: 0.6, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true, speed: 1.0 }, seed: 1101 },
  amara: { name: 'Amara', role: 'Maths',                   brief: 'Bright, clear, encouraging young British woman; precise.',     settings: { stability: 0.65, similarity_boost: 0.8, style: 0.1, use_speaker_boost: true, speed: 1.0 }, seed: 1102 },
  kai:   { name: 'Kai',   role: 'English',                 brief: 'Friendly, expressive young British man; loves words.',         settings: { stability: 0.55, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true, speed: 1.0 }, seed: 1103 },
  aisha: { name: 'Aisha', role: 'Verbal reasoning',        brief: 'Quick, playful, kind young British woman; puzzle-lover.',      settings: { stability: 0.6, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true, speed: 1.0 }, seed: 1104 },
  rosa:  { name: 'Rosa',  role: 'Non-verbal reasoning',    brief: 'Calm, thoughtful, gentle young British woman; patient.',       settings: { stability: 0.7, similarity_boost: 0.8, style: 0.1, use_speaker_boost: true, speed: 0.97 }, seed: 1105 }
};
