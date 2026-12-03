// Shared helpers (pure — usable in the browser and in Node tests)
export const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = n => Number(n).toLocaleString('en-GB', { maximumFractionDigits: 3 });
export const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
export const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
export const norm = s => String(s).toLowerCase().replace(/[£%,\s]/g, '').replace(/\.$/, '').replace(/^0+(?=\d)/, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
export const uid = (p = '') => p + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
/** Daily coin limit for games. `tally` is { d: day key, n: coins given that day } and is updated in place. */
export function capDaily(tally, day, want, cap) {
  if (tally.d !== day) { tally.d = day; tally.n = 0; delete tally.told; }
  const coins = Math.max(0, Math.min(want, cap - tally.n)); tally.n += coins;
  return { coins, left: cap - tally.n, capped: tally.n >= cap };
}
export const sample = (a, n) => shuffle(a).slice(0, n);
export const strip = s => String(s).replace(/<\/?(p|div|li|h\d|tr|br)\b[^>]*>/gi, ' ').replace(/<[^>]*>/g, '').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();

export const ckey = s => /^[\d£.,%\s/°p-]+$/.test(String(s)) ? norm(s) : String(s).trim().toLowerCase();

/** Multiple-choice: correct answer + unique distractors, shuffled. Returns {choices, answer}. */
export function mc(answer, distractors, n = 5) {
  const out = [String(answer)];
  for (const d of distractors) {
    const s = String(d);
    if (out.length >= n) break;
    if (s === '' || s === 'NaN' || s === 'undefined' || s.startsWith('-')) continue;
    if (!out.some(o => ckey(o) === ckey(s))) out.push(s);
  }
  return { choices: shuffle(out), answer: String(answer) };
}

/** Seeded PRNG for deterministic cohort data */
export function seeded(seed) {
  let h = 2166136261;
  for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
