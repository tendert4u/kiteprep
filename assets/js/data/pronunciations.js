// How the tutors should SAY things. The device voice (Web Speech) reads the text it's given, and it gets some things
// wrong: a word in capitals for emphasis ("IS") is read as letters ("I S"), "11+" loses the "plus", and so on.
// Fixes here change only the audio: what's written on screen (and the captions) stays exactly as it is.
//
// TO FIX A WORD: add a line to SAY_AS below:  ['how it is written', 'how it should sound'],
// Write the "sounds like" version in plain spelling, with hyphens or spaces to split syllables, e.g. ['Aisha', 'Ayeesha'].
// Matching is exact (capitals count) and only matches whole words. Then run `npm test` and listen to it in a lesson.

/** Whole words (or short phrases) and how to say them. Checked before everything else. */
export const SAY_AS = [
  // Tutor names. Aisha is "ah-EE-sha": spelled this way, the voices say it properly (not "AY-sha" or "EYE-sha").
  ['Aisha', 'Ayeesha'],
  ['11+', 'eleven plus'],
  ['KS1', 'key stage one'], ['KS2', 'key stage two'], ['KS3', 'key stage three'],
  ['SATs', 'sats'], ['SATS', 'sats'],
  ['e.g.', 'for example'], ['i.e.', 'that is'], ['etc.', 'et cetera'], ['vs', 'versus'], ['vs.', 'versus'],
  ['Mr', 'mister'], ['Mrs', 'missus'], ['Dr', 'doctor'],
  ['a.m.', 'A M'], ['p.m.', 'P M'],
  // Memory words from the lessons, said as words rather than spelled out.
  ['BIDMAS', 'bid mass'], ['RUCSAC', 'ruck sack'],
];

/** Units straight after a number ("5 km", "30cm"). Only changed after a digit, so words like "cm" elsewhere are left alone. */
export const UNITS = [['mm', 'millimetres'], ['cm', 'centimetres'], ['km', 'kilometres'], ['m', 'metres'], ['kg', 'kilograms'],
  ['g', 'grams'], ['ml', 'millilitres'], ['cm²', 'square centimetres'], ['m²', 'square metres'], ['cm³', 'cubic centimetres']];

/** Ordinary words that lessons write in CAPITALS for emphasis ("one thing IS another", "which is NOT..."). Many voices
 *  read a word in capitals as separate letters ("I S"), so these are said as normal words. Other capitals are left
 *  alone on purpose: letter codes in verbal reasoning (CAT → DBU) and abbreviations (UK, PE) must stay as letters.
 *  If a tutor spells out a word that should be said normally, add it here. */
export const EMPHASIS_WORDS = ['IS', 'ISN\'T', 'NOT', 'ARE', 'AREN\'T', 'WAS', 'WERE', 'AND', 'OR', 'BUT', 'ALL', 'NONE', 'NO', 'YES',
  'NEVER', 'ALWAYS', 'ONLY', 'ALSO', 'BOTH', 'EACH', 'EVERY', 'ANY', 'MUST', 'CAN', 'CAN\'T', 'DO', 'DOES', 'DON\'T', 'DOESN\'T',
  'WILL', 'WON\'T', 'HAS', 'HAVE', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'TEN', 'FIRST', 'LAST', 'NEXT', 'BEFORE', 'AFTER',
  'MORE', 'LESS', 'MOST', 'LEAST', 'SAME', 'DIFFERENT', 'OPPOSITE', 'SIMILAR', 'ODD', 'EVEN', 'TRUE', 'FALSE', 'CORRECT',
  'WRONG', 'MISSING', 'EXACTLY', 'TOTAL', 'WHOLE', 'HALF', 'ABOVE', 'BELOW', 'INSIDE', 'OUTSIDE', 'BETWEEN', 'WITHOUT',
  'THIS', 'THAT', 'THESE', 'THOSE', 'WHY', 'HOW', 'WHAT', 'WHICH', 'WHEN', 'WHERE', 'CHECK', 'STOP', 'REMEMBER', 'TIP',
  'START', 'END', 'MIDDLE', 'PLUS', 'MINUS', 'TIMES', 'EQUALS', 'BIGGER', 'SMALLER', 'LARGER', 'GREATER', 'FEWER', 'HIGHEST', 'LOWEST'];
