// Turns display text into what the voice should say (see data/pronunciations.js). Used by every place that speaks.
import { SAY_AS, EMPHASIS_WORDS, UNITS } from './data/pronunciations.js';

const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Whole-word match: not preceded or followed by a letter or digit. Longest first, so "vs." wins over "vs".
const RULES = [...SAY_AS].sort((a, b) => b[0].length - a[0].length)
  .map(([w, say]) => [new RegExp(`(^|[^A-Za-z0-9])${escRe(w)}(?![A-Za-z0-9])`, 'g'), say]);
const EMPH = new Set(EMPHASIS_WORDS);
const UNIT_RULES = [...UNITS].sort((a, b) => b[0].length - a[0].length)
  .map(([u, say]) => [new RegExp(`(\\d)\\s*${escRe(u)}(?![A-Za-z0-9²³])`, 'g'), say]);
// Symbols the voice skips or misreads. 2½ is "2 and a half"; a slash between words (division/multiplication) is "or".
const SYMBOLS = [[/(\d)\s*½/g, '$1 and a half'], [/(\d)\s*¼/g, '$1 and a quarter'], [/(\d)\s*¾/g, '$1 and three quarters'],
  [/½/g, 'a half'], [/¼/g, 'a quarter'], [/¾/g, 'three quarters'], [/\s&\s/g, ' and '], [/\s\+\s/g, ' plus '],
  [/([A-Za-z]{2,})\/([A-Za-z]{2,})/g, '$1 or $2']];

/** The text as it should be spoken. Leaves the meaning and the words alone; only fixes how they sound. */
export function forSpeech(text) {
  let s = String(text ?? '');
  for (const [re, say] of RULES) s = s.replace(re, (m, pre) => pre + say);
  for (const [re, say] of UNIT_RULES) s = s.replace(re, (m, d) => `${d} ${say}`);
  for (const [re, say] of SYMBOLS) s = s.replace(re, say);
  // A word in capitals for emphasis ("IS", "NOT") is read as letters by many voices: say it as a word instead.
  // Only listed words change, so letter codes (CAT → DBU) and abbreviations (UK) stay as letters.
  s = s.replace(/(?<![A-Za-z'])[A-Z]+(?:'[A-Z]+)?(?![A-Za-z'])/g, w => EMPH.has(w) ? w.toLowerCase() : w);
  return s;
}
