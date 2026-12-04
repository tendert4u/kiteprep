// KS2 SATs standard check (Kite Club Studio, Years 5 and 6). A short, timed check at the end-of-Year-6 standard, set
// out like the KS2 tests: maths has an arithmetic and a reasoning section; English has reading, grammar and punctuation,
// and spelling. Questions are original and generated from a seed (skills.js calls satsSections with its seeded helpers).
// The result is an estimated scaled score range on the 80–120 scale, built from the Standards and Testing Agency's
// published conversion tables (see data/sats-bank.js). It is a snapshot from a short check, not a SATs result.
import { SATS_PASSAGES, SATS_GPS, SATS_SPELLING, SATS_CURVES, SATS_MARKS } from './data/sats-bank.js';

const MINUS = '−';
const fmt = n => Number(n).toLocaleString('en-GB', { maximumFractionDigits: 3 });
const signed = n => (n < 0 ? MINUS : '') + fmt(Math.abs(n));
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
/** A fraction in its simplest form, as a mixed number when it is more than 1: 17/12 → "1 5/12". */
const frac = (n, d) => { const k = gcd(n, d); n /= k; d /= k; if (d === 1) return String(n); const w = Math.floor(n / d); return w ? `${w} ${n - w * d}/${d}` : `${n}/${d}`; };
/** A numerator from 1 to d − 1 with no common factor with d, so the fraction is already in its simplest form. */
const prop = (R, d) => { let n; do n = R.R(1, d - 1); while (gcd(n, d) !== 1); return n; };

/** The value of a typed answer: whole numbers, decimals, negatives, fractions (3/4) and mixed numbers (1 3/4). */
export function numValue(s) {
  let t = String(s ?? '').trim().toLowerCase().replace(/[−–—]/g, '-').replace(/[£,]/g, '').replace(/\s*(°c|°|cm³|cm²|cm3|cm2|cm|mm|ml|kg|km|m|g|l|litres?|degrees?)$/, '').trim();
  if (!t.includes('/')) t = t.replace(/\s+/g, '');
  let m;
  if ((m = t.match(/^(-?)(\d+(?:\.\d+)?|\.\d+)$/))) return (m[1] ? -1 : 1) * Number(m[2]);
  if ((m = t.match(/^(-?)(\d+)\s*\/\s*(\d+)$/)) && +m[3]) return (m[1] ? -1 : 1) * m[2] / m[3];
  if ((m = t.match(/^(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/)) && +m[4]) return (m[1] ? -1 : 1) * (+m[2] + m[3] / m[4]);
  return NaN;
}

/* ---------- skills: what each one is and how to practise it ---------- */
export const SATS_SKILLS = {
  'sats-written': { area: 'maths', name: 'Written methods', why: 'The arithmetic paper rewards fast, accurate column addition and subtraction, long multiplication and long division. These are reliable marks once the methods are secure.',
    practice: ['Do two long multiplications (4-digit × 2-digit) on squared paper, one digit per square, and check each with an estimate.', 'Practise one long division a day, writing out the multiples of the divisor down the side first.', 'Check every subtraction by adding the answer back on, and every division by multiplying back.'] },
  'sats-mental': { area: 'maths', name: 'Mental calculation and place value', why: 'Order of operations, multiplying and dividing by 10, 100 and 1,000, and square and cube numbers come up in every arithmetic paper.',
    practice: ['Say the order of operations out loud before each calculation: brackets, then × and ÷, then + and −.', 'Use a place-value chart to show digits moving when you multiply or divide by 10, 100 and 1,000, including decimals.', 'Learn the square numbers to 12² and the cubes of 1 to 5 by heart, then quiz each other.'] },
  'sats-fractions': { area: 'maths', name: 'Fractions', why: 'Adding, subtracting, multiplying and dividing fractions is one of the biggest groups of marks in the arithmetic paper, and fractions appear in many reasoning problems.',
    practice: ['Practise finding a common denominator: list multiples of both denominators until they match.', 'Convert between mixed numbers and improper fractions both ways, five a day.', 'Draw bar models for “fraction of an amount” problems: divide by the denominator, then multiply by the numerator.'] },
  'sats-percent': { area: 'maths', name: 'Percentages and decimals', why: 'Percentages of amounts and calculations with decimals link fractions, place value and money.',
    practice: ['Find 10%, 5% and 1% of a number first, then build other percentages from them (35% = 10% + 10% + 10% + 5%).', 'Multiply decimals by whole numbers using the integer method: 3.47 × 6 is 347 × 6, then divide by 100.', 'Use shop prices and discounts for real-life percentage questions.'] },
  'sats-ratio': { area: 'maths', name: 'Ratio and proportion', why: 'Ratio problems ask children to share amounts and scale quantities, and need careful reading.',
    practice: ['Draw a bar for each part of the ratio (2 : 3 is five equal boxes) before calculating.', 'Scale recipes up and down together: a recipe for 4 people, now for 6.', 'Ask “what is one part worth?” first in every ratio problem.'] },
  'sats-algebra': { area: 'maths', name: 'Algebra', why: 'Simple equations and formulae appear in the reasoning papers and are the start of secondary-school algebra.',
    practice: ['Solve “think of a number” puzzles by working backwards with inverse operations.', 'Write equations as balance scales: whatever you do to one side, do to the other.', 'Substitute numbers into a formula (like 3n + 2) and make a table of results.'] },
  'sats-number': { area: 'maths', name: 'Negative numbers and rounding', why: 'Temperature changes, rounding large numbers and reading scales check understanding of the number system.',
    practice: ['Use a vertical number line (like a thermometer) for every negative-number problem.', 'Round the same number to the nearest 10, 100, 1,000 and 10,000, and talk about which digit decides.', 'Read and order numbers up to 10 million aloud.'] },
  'sats-measures': { area: 'maths', name: 'Measures and units', why: 'Converting units (litres and millilitres, kilometres and metres) is part of many reasoning questions.',
    practice: ['Learn the key facts: 1 litre = 1,000 ml, 1 kg = 1,000 g, 1 km = 1,000 m, 1 m = 100 cm.', 'Weigh and measure while cooking, converting each amount.', 'Underline the unit the question asks for, and convert everything into it first.'] },
  'sats-geometry': { area: 'maths', name: 'Shape, angles, area and volume', why: 'Missing angles, area and volume questions use known facts (angles in a triangle add up to 180°) and formulae.',
    practice: ['Learn the angle facts: 180° on a straight line and in a triangle, 360° round a point and in a quadrilateral.', 'Find the area of triangles and the volume of cuboids from real boxes and drawings, writing the units each time.', 'Sketch the shape and label every length and angle you know before calculating.'] },
  'sats-statistics': { area: 'maths', name: 'Statistics and the mean', why: 'Reading tables and charts and finding the mean appear in every set of reasoning papers.',
    practice: ['Find the mean of family heights, scores or prices: add them up, then divide by how many there are.', 'Read a bus or train timetable together and work out journey times.', 'Make a line graph of something you measure each day.'] },
  'sats-problems': { area: 'maths', name: 'Multi-step problems', why: 'Many reasoning marks come from problems with two or more steps, often with money, where children must plan the calculation.',
    practice: ['Read the problem twice, then write the steps in words before any numbers (“cost of pencils, add cost of rulers, take from £10”).', 'Show working: even when the final answer is wrong, the method can earn marks in the real test.', 'Make up shopping problems with change from £10 or £20.'] },
  'sats-retrieval': { area: 'english', name: 'Retrieving information', why: 'Finding and copying the right detail from the text is a large share of the reading marks.',
    practice: ['After reading a page, ask “where does it say that?” and point to the exact words.', 'Teach skimming for a key word, then reading the sentences around it carefully.', 'Time a “fact hunt” of three questions on a short article.'] },
  'sats-word-meaning': { area: 'english', name: 'Word meaning in context', why: 'Questions ask what a word means in the text, often a word children have not met before.',
    practice: ['When you meet a new word, cover it and ask “what word could go here instead?”', 'Keep a notebook of interesting words from reading, with a sentence for each.', 'Talk about how the same word can mean different things in different texts.'] },
  'sats-inference': { area: 'english', name: 'Inference', why: 'Inference questions (how a character feels, why something happened) carry many marks and need evidence from the text.',
    practice: ['Ask “how do you know?” after every answer about feelings or reasons, and find the clue words.', 'Use “I think… because the text says…” when talking about books.', 'Read a short scene and list what a character does, then what that shows about them.'] },
  'sats-summarise': { area: 'english', name: 'Summarising main ideas', why: 'Children are asked to sum up a paragraph or a whole text, picking out what matters most.',
    practice: ['After each chapter, sum it up in one sentence of no more than 15 words.', 'Give each paragraph of a non-fiction text a short heading.', 'Choose the best title for a text from three of your own.'] },
  'sats-prediction': { area: 'english', name: 'Prediction', why: 'Prediction questions ask what is likely to happen next, based on details in the text.',
    practice: ['Stop before the end of a chapter and predict what happens, giving a reason from the text.', 'Check predictions after reading on: what clue was most useful?', 'Use the cover, title and first page of a new book to predict the story.'] },
  'sats-structure': { area: 'english', name: 'How texts are organised', why: 'Questions ask why a writer used a short paragraph, a subheading or a change of mood.',
    practice: ['Find the shortest paragraph in a story and talk about why the writer kept it so short.', 'Compare how a story and an information text are laid out.', 'Map how the mood changes through a poem, verse by verse.'] },
  'sats-language': { area: 'english', name: 'Language for effect', why: 'Children explain what similes, metaphors and word choices show, and why the writer used them.',
    practice: ['Collect similes and metaphors from reading and explain what each one makes you imagine.', 'Swap a writer’s strong word for a weaker one and talk about the difference.', 'Ask “what does this tell us about the character or place?” for vivid descriptions.'] },
  'gps-word-classes': { area: 'english', name: 'Word classes', why: 'The grammar paper asks children to identify determiners, prepositions, pronouns, adverbs and conjunctions in sentences.',
    practice: ['Take a sentence from a book and label the word class of every word.', 'Learn the terms in pairs with examples: determiner (those, every), preposition (beneath, during).', 'Remember a word’s class depends on its job in the sentence: “fast” can be an adjective or an adverb.'] },
  'gps-clauses': { area: 'english', name: 'Clauses and sentence types', why: 'Questions ask about main and subordinate clauses, relative clauses and commands, questions, statements and exclamations.',
    practice: ['Join two sentences with who, which or that to make a relative clause.', 'Underline the main clause in sentences that start with although, when or because.', 'Write one of each sentence type about the same topic.'] },
  'gps-verbs': { area: 'english', name: 'Verb forms', why: 'The grammar paper tests the present perfect, progressive forms, modal verbs, the passive voice and the subjunctive.',
    practice: ['Turn active sentences into passive ones and back (“The dog chased the cat” → “The cat was chased by the dog”).', 'Rank modal verbs from certain to unlikely: will, should, might, could.', 'Practise “If I were…” sentences for the subjunctive.'] },
  'gps-punctuation': { area: 'english', name: 'Punctuation', why: 'Colons, semi-colons, dashes, brackets, hyphens, inverted commas and apostrophes are all tested.',
    practice: ['Learn one mark a week with three example sentences of your own.', 'Rewrite a paragraph adding brackets or dashes for extra information.', 'Spot the hyphen that changes the meaning: “man-eating shark” and “man eating shark”.'] },
  'gps-vocab': { area: 'english', name: 'Vocabulary and word structure', why: 'Questions cover prefixes, suffixes, word families, synonyms, antonyms and formal language.',
    practice: ['Build word families from one root: sign, signature, signal, design.', 'Find a synonym and an antonym for three new words a week.', 'Rewrite a chatty sentence formally, and talk about what changed.'] },
  'sats-spelling': { area: 'english', name: 'Spelling (Years 5 and 6)', why: 'The spelling paper is 20 of the 70 grammar, punctuation and spelling marks, mostly from the Year 5 and 6 word lists and spelling rules.',
    practice: ['Look, say, cover, write, check: five words from the Year 5 and 6 list a day.', 'Find the tricky part of each word and make a memory trick for it (“necessary: one collar, two sleeves”).', 'Learn the rule families together: -cious/-tious, -cial/-tial, -ant/-ance, -able/-ible.'] },
};

/* ---------- maths ---------- */
const num = (skill, prompt, answer, explain, extra = {}) => ({ skill, prompt, answer: String(answer), explain, num: true, ...extra });
function arithmetic(R) {
  const q = [];
  { const a = R.R(12000, 68000), b = R.R(1200, 9800); q.push(num('sats-written', `${fmt(a)} + ${fmt(b)} = ?`, fmt(a + b), `Line up the digits by place value and add each column from the right, carrying when a column makes 10 or more: ${fmt(a + b)}.`, { check: { type: 'add', a, b } })); }
  { const A = R.R(120, 480) * 10; let B = R.R(150, 990); if (B % 10 === 0) B++; const ans = (A - B) / 100; q.push(num('sats-written', `${(A / 100).toFixed(1)} − ${(B / 100).toFixed(2)} = ?`, fmt(ans), `Write ${(A / 100).toFixed(1)} as ${(A / 100).toFixed(2)} so both numbers have the same number of decimal places, line up the decimal points, then subtract: ${fmt(ans)}.`)); }
  { let m = R.R(13, 39); if (m % 10 === 0) m++; const a = R.R(1200, 4800); q.push(num('sats-written', `${fmt(a)} × ${m} = ?`, fmt(a * m), `Long multiplication: ${fmt(a)} × ${m % 10} = ${fmt(a * (m % 10))}, and ${fmt(a)} × ${m - m % 10} = ${fmt(a * (m - m % 10))}. Add them: ${fmt(a * m)}.`, { check: { type: 'mul', a, m } })); }
  { let m = R.R(23, 78); if (m % 10 === 0) m++; const a = R.R(124, 689); q.push(num('sats-written', `${a} × ${m} = ?`, fmt(a * m), `Long multiplication: ${a} × ${m % 10} = ${fmt(a * (m % 10))}, and ${a} × ${m - m % 10} = ${fmt(a * (m - m % 10))}. Add them: ${fmt(a * m)}.`, { check: { type: 'mul', a, m } })); }
  { const d = R.R(13, 36), x = R.R(105, Math.min(299, Math.floor(9999 / d))); q.push(num('sats-written', `${fmt(x * d)} ÷ ${d} = ?`, x, `Long division: work out how many ${d}s go into each part, writing the remainder down to the next digit. Check: ${x} × ${d} = ${fmt(x * d)}.`, { check: { type: 'div', a: x * d, d, q: x, r: 0 } })); }
  { const d = R.pick([3, 4, 6, 7, 8, 9]), x = R.R(312, 1240); q.push(num('sats-written', `${fmt(x * d)} ÷ ${d} = ?`, x, `Short division: ${fmt(x * d)} ÷ ${d} = ${fmt(x)}. Check: ${fmt(x)} × ${d} = ${fmt(x * d)}.`)); }
  { const a = R.R(12, 60), b = R.R(3, 12), c = R.R(4, 9); q.push(R.r() < .5
    ? num('sats-mental', `${a} + ${b} × ${c} = ?`, a + b * c, `Multiply before adding: ${b} × ${c} = ${b * c}, then ${a} + ${b * c} = ${a + b * c}.`)
    : num('sats-mental', `${b * c + a + 20} − ${b} × ${c} = ?`, a + 20, `Multiply before subtracting: ${b} × ${c} = ${b * c}, then ${b * c + a + 20} − ${b * c} = ${a + 20}.`)); }
  { const k = R.pick(['x100', 'div1000', 'x1000', 'div100']);
    if (k === 'x100') { const x = R.R(112, 989); q.push(num('sats-mental', `${(x / 100).toFixed(2)} × 100 = ?`, x, `Multiplying by 100 moves every digit two places to the left: ${x}.`, { check: { type: 'pv', ans: x } })); }
    else if (k === 'x1000') { const x = R.R(12, 98); q.push(num('sats-mental', `${(x / 10).toFixed(1)} × 1,000 = ?`, fmt(x * 100), `Multiplying by 1,000 moves every digit three places to the left: ${fmt(x * 100)}.`)); }
    else if (k === 'div100') { const x = R.R(1201, 9899); q.push(num('sats-mental', `${fmt(x)} ÷ 100 = ?`, fmt(x / 100), `Dividing by 100 moves every digit two places to the right: ${fmt(x / 100)}.`)); }
    else { const x = R.R(112, 989); q.push(num('sats-mental', `${x} ÷ 1,000 = ?`, fmt(x / 1000), `Dividing by 1,000 moves every digit three places to the right: ${fmt(x / 1000)}.`)); } }
  { const a = R.R(4, 12), b = R.R(2, 5); q.push(num('sats-mental', `${a}² + ${b}³ = ?`, a * a + b ** 3, `${a}² = ${a} × ${a} = ${a * a}, and ${b}³ = ${b} × ${b} × ${b} = ${b ** 3}. Total: ${a * a + b ** 3}.`)); }
  { const [d1, d2] = R.pick([[3, 4], [2, 3], [4, 5], [3, 8], [5, 6], [2, 7], [3, 5], [4, 6]]); const n1 = prop(R, d1), n2 = prop(R, d2); const n = n1 * d2 + n2 * d1, d = d1 * d2;
    q.push(num('sats-fractions', `${n1}/${d1} + ${n2}/${d2} = ?`, frac(n, d), `Use a common denominator of ${d}: ${n1 * d2}/${d} + ${n2 * d1}/${d} = ${n}/${d}${frac(n, d) !== `${n}/${d}` ? ` = ${frac(n, d)}` : ''}. Any equivalent fraction or mixed number is accepted.`)); }
  { const b = R.pick([4, 6, 8, 10, 12]); const b2 = R.pick([2, 3, 4, 5, 6].filter(x => b % x === 0 && x < b)); const w = R.R(2, 4), n1 = prop(R, b), n2 = prop(R, b2); const n = w * b + n1 - n2 * (b / b2);
    q.push(num('sats-fractions', `${w} ${n1}/${b} − ${n2}/${b2} = ?`, frac(n, b), `Change to ${b}ths: ${w} ${n1}/${b} = ${w * b + n1}/${b} and ${n2}/${b2} = ${n2 * (b / b2)}/${b}. Subtract: ${n}/${b} = ${frac(n, b)}.`)); }
  { const d = R.R(3, 9), n = prop(R, d); let k = R.R(2, 9); if (k % d === 0) k++; q.push(num('sats-fractions', `${n}/${d} × ${k} = ?`, frac(n * k, d), `Multiply the numerator by ${k}: ${n * k}/${d}${frac(n * k, d) !== `${n * k}/${d}` ? ` = ${frac(n * k, d)}` : ''}.`)); }
  { const d1 = R.R(2, 6), d2 = R.R(3, 8), n1 = prop(R, d1), n2 = prop(R, d2); q.push(num('sats-fractions', `${n1}/${d1} × ${n2}/${d2} = ?`, frac(n1 * n2, d1 * d2), `Multiply the numerators and the denominators: ${n1 * n2}/${d1 * d2}${frac(n1 * n2, d1 * d2) !== `${n1 * n2}/${d1 * d2}` ? ` = ${frac(n1 * n2, d1 * d2)}` : ''}.`)); }
  { const d = R.R(3, 9), n = prop(R, d), k = R.R(2, 5); q.push(num('sats-fractions', `${n}/${d} ÷ ${k} = ?`, frac(n, d * k), `Dividing by ${k} is the same as multiplying the denominator by ${k}: ${n}/${d * k}${frac(n, d * k) !== `${n}/${d * k}` ? ` = ${frac(n, d * k)}` : ''}.`)); }
  { const p = R.pick([5, 15, 25, 35, 45, 60, 75, 30, 65]), amt = 20 * R.R(4, 40); const ans = p * amt / 100; q.push(num('sats-percent', `${p}% of ${amt} = ?`, fmt(ans), `10% of ${amt} is ${fmt(amt / 10)}, and 5% is ${fmt(amt / 20)}. Build ${p}% from these: ${fmt(ans)}.`)); }
  { const x = R.R(112, 989), m = R.R(3, 9); q.push(num('sats-percent', `${(x / 100).toFixed(2)} × ${m} = ?`, fmt(x * m / 100), `Work out ${x} × ${m} = ${fmt(x * m)}, then divide by 100 because ${(x / 100).toFixed(2)} has two decimal places: ${fmt(x * m / 100)}.`)); }
  return q;
}
function reasoning(R) {
  const q = [];
  { const [a, b] = R.pick([[2, 3], [3, 5], [2, 5], [3, 4], [4, 7], [1, 4]]), k = R.R(3, 9); q.push(num('sats-ratio', `A bag has red and blue counters in the ratio ${a} : ${b}. There are ${(a + b) * k} counters altogether.\nHow many blue counters are there?`, b * k, `There are ${a} + ${b} = ${a + b} parts. One part is ${(a + b) * k} ÷ ${a + b} = ${k}. Blue is ${b} parts: ${b} × ${k} = ${b * k}.`)); }
  { const a = R.R(3, 9), n = R.R(4, 15), b = R.R(3, 20), plus = R.r() < .4; q.push(num('sats-algebra', plus ? `${a}n + ${b} = ${a * n + b}\nWhat is the value of n?` : `${a}n − ${b} = ${a * n - b}\nWhat is the value of n?`, n, plus ? `Take ${b} from both sides: ${a}n = ${a * n}. Divide by ${a}: n = ${n}.` : `Add ${b} to both sides: ${a}n = ${a * n}. Divide by ${a}: n = ${n}.`)); }
  if (R.r() < .5) { const t = -R.R(3, 12), r = R.R(5, 18); q.push(num('sats-number', `At 6am the temperature was ${signed(t)}°C. By noon it had risen by ${r} degrees.\nWhat was the temperature at noon, in °C?`, signed(t + r), `${signed(t)} + ${r} = ${signed(t + r)}. On a number line (like a thermometer), count up ${r} from ${signed(t)}: it is ${signed(t + r)}°C.`)); }
  else { const n = R.R(1200000, 9800000); const ans = Math.round(n / 1e4) * 1e4; q.push(num('sats-number', `Round ${fmt(n)} to the nearest 10,000.`, fmt(ans), `Look at the thousands digit (${String(n).slice(-4, -3)}): ${+String(n).slice(-4, -3) >= 5 ? '5 or more, so round up' : 'less than 5, so round down'}. ${fmt(ans)}.`)); }
  { const L = R.R(15, 30); let v = R.pick([150, 200, 250, 300]), g = R.R(2, 5); while (g * v > L * 100 - 100) g--; q.push(num('sats-measures', `A bottle holds ${(L / 10).toFixed(1)} litres of juice. Sam pours ${g} glasses of ${v} ml.\nHow many millilitres of juice are left in the bottle?`, fmt(L * 100 - g * v), `${(L / 10).toFixed(1)} litres = ${fmt(L * 100)} ml. ${g} × ${v} ml = ${fmt(g * v)} ml. ${fmt(L * 100)} − ${fmt(g * v)} = ${fmt(L * 100 - g * v)} ml.`)); }
  if (R.r() < .5) { const l = R.R(4, 12), w = R.R(3, 8), h = R.R(2, 9); q.push(num('sats-geometry', `A cuboid is ${l} cm long, ${w} cm wide and ${h} cm high.\nWhat is its volume, in cm³?`, l * w * h, `Volume = length × width × height = ${l} × ${w} × ${h} = ${l * w * h} cm³.`)); }
  else { const b = 2 * R.R(3, 9), h = R.R(4, 13); q.push(num('sats-geometry', `A triangle has a base of ${b} cm and a perpendicular height of ${h} cm.\nWhat is its area, in cm²?`, b * h / 2, `Area of a triangle = ½ × base × height = ½ × ${b} × ${h} = ${b * h / 2} cm².`)); }
  if (R.r() < .5) { const a = R.R(35, 80), b = R.R(30, 150 - a - 10); q.push(num('sats-geometry', `Two angles in a triangle are ${a}° and ${b}°.\nWhat is the size of the third angle, in degrees?`, 180 - a - b, `Angles in a triangle add up to 180°: 180 − ${a} − ${b} = ${180 - a - b}°.`)); }
  else { const top = 2 * R.R(10, 50); q.push(num('sats-geometry', `In an isosceles triangle, the angle between the two equal sides is ${top}°.\nWhat is the size of each of the other two angles, in degrees?`, (180 - top) / 2, `The other two angles are equal and add up to 180 − ${top} = ${180 - top}°. Each one is ${180 - top} ÷ 2 = ${(180 - top) / 2}°.`)); }
  { const m = R.R(14, 40); let devs; do { devs = [R.R(-9, 9), R.R(-9, 9), R.R(-9, 9), R.R(-9, 9)]; devs.push(-devs.reduce((t, x) => t + x, 0)); } while (Math.abs(devs[4]) > 12); const vals = devs.map(d => m + d);
    q.push(num('sats-statistics', `Five children scored these points in a game:\n${vals.join(', ')}\nWhat is the mean score?`, m, `Add the scores: ${vals.reduce((t, x) => t + x, 0)}. Divide by 5: ${m}.`)); }
  { const p1 = 5 * R.R(7, 19), n1 = R.R(3, 8), p2 = 5 * R.R(22, 52), n2 = R.R(2, 3); const cost = p1 * n1 + p2 * n2, pay = cost < 1000 ? 1000 : 2000; const pounds = x => `£${(x / 100).toFixed(2)}`;
    q.push(num('sats-problems', `Pencils cost ${p1}p each and rulers cost ${pounds(p2)} each. Mia buys ${n1} pencils and ${n2} rulers.\nShe pays with a ${pounds(pay).replace('.00', '')} note. How much change does she get, in pounds?`, pounds(pay - cost), `Pencils: ${n1} × ${p1}p = ${pounds(p1 * n1)}. Rulers: ${n2} × ${pounds(p2)} = ${pounds(p2 * n2)}. Total ${pounds(cost)}. Change: ${pounds(pay)} − ${pounds(cost)} = ${pounds(pay - cost)}.`)); }
  { const d = R.pick([4, 5, 8, 6]), n = prop(R, d), k = R.R(8, 24); const tot = d * k; q.push(num('sats-fractions', `There are ${tot} pupils in a school. ${n}/${d} of them walk to school.\nHow many pupils do not walk to school?`, tot - n * k, `${n}/${d} of ${tot}: ${tot} ÷ ${d} = ${k}, then × ${n} = ${n * k}. Pupils who do not walk: ${tot} − ${n * k} = ${tot - n * k}.`)); }
  return q;
}

/* ---------- English ---------- */
const choice = (R, skill, prompt, answer, wrong, explain) => ({ skill, kind: 'choice', prompt, answer, choices: R.shuffle([answer, ...wrong.slice(0, 3)]), explain });
const READ_SKILL = { retrieval: 'sats-retrieval', 'vocab-context': 'sats-word-meaning', inference: 'sats-inference', summarise: 'sats-summarise', prediction: 'sats-prediction', structure: 'sats-structure', 'language-effect': 'sats-language' };
function spellQ(word, sentence) { return { skill: 'sats-spelling', kind: 'spell', prompt: 'Listen, then type the word you hear.', answer: word, say: `${word}. ${sentence} ${word}.`, sentence: sentence.replace(new RegExp(`\\b${word}\\b`, 'i'), '______'), explain: `“${word}”, as in: ${sentence}` }; }

/** The sections of a KS2 SATs standard check. R is skills.js's seeded helper set. */
export function satsSections(R, subject) {
  if (subject === 'maths') return [
    { key: 'arithmetic', title: 'Arithmetic', kid: 'Arithmetic', seconds: 14 * 60, marks: SATS_MARKS.arithmetic, note: 'Calculations, like the SATs arithmetic paper. No calculator. Use paper for working out. Fractions can be typed like 3/4, mixed numbers like 1 3/4, and any equivalent fraction counts.', questions: arithmetic(R) },
    { key: 'reasoning', title: 'Reasoning', kid: 'Reasoning', seconds: 16 * 60, marks: SATS_MARKS.reasoning, note: 'Problems in words, like the SATs reasoning papers. Read each one carefully, check the unit asked for, and use paper for working out.', questions: R.shuffle(reasoning(R)) },
  ];
  const p = R.pick(SATS_PASSAGES), byCat = (a, b) => SATS_GPS.slice(a, b);
  const gps = R.shuffle([...R.sample(byCat(0, 6), 2), ...R.sample(byCat(6, 11), 2), ...R.sample(byCat(11, 17), 3), ...R.sample(byCat(17, 24), 3), ...R.sample(byCat(24, 30), 2)]);
  return [
    { key: 'reading', title: 'Reading', kid: 'Reading', seconds: 14 * 60, marks: SATS_MARKS.reading, note: `Read “${p.title}” carefully, then answer the questions. You can look back at the text at any time.`, passage: { title: p.title, kind: p.kind, text: p.text, key: p.key },
      questions: p.qs.map(([skill, q, a, w, ex]) => choice(R, READ_SKILL[skill], q, a, w, ex)) },
    { key: 'grammar', title: 'Grammar and punctuation', kid: 'Grammar and punctuation', seconds: 10 * 60, marks: SATS_MARKS.grammar, note: 'Choose the best answer for each one, like the SATs grammar and punctuation paper.', questions: gps.map(([skill, q, a, w, ex]) => choice(R, skill, q, a, w, ex)) },
    { key: 'spelling', title: 'Spelling', kid: 'Spelling', seconds: 7 * 60, marks: SATS_MARKS.spelling, note: 'Listen to each word in a sentence, then type it. Press 🔊 as often as you like.', questions: R.shuffle([...R.sample(SATS_SPELLING.list, 7), ...R.sample(SATS_SPELLING.rules, 3)].map(([w, s]) => spellQ(w, s))) },
  ];
}

/* ---------- the estimate ---------- */
export const SATS_AREAS = [
  { key: 'maths', subject: 'maths', name: 'Mathematics', sections: ['arithmetic', 'reasoning'] },
  { key: 'reading', subject: 'english', name: 'Reading', sections: ['reading'] },
  { key: 'gps', subject: 'english', name: 'Grammar, punctuation and spelling', sections: ['grammar', 'spelling'] },
];
export const SATS_OUTCOMES = {
  towards: { name: 'Working towards the expected standard', colour: 'warn', text: 'On this short check, the whole likely range is below 100, the score that meets the expected standard. That points to skills to build, not a fixed level: there is usually plenty of time to improve before the tests in May of Year 6.' },
  close: { name: 'Close to the expected standard', colour: 'brand', text: 'The likely range on this check runs either side of 100, the score that meets the expected standard. A few more secure skills could make a real difference.' },
  expected: { name: 'Around the expected standard', colour: 'good', text: 'On this check, the likely range is at or above 100, the score that meets the expected standard. Keep the skills sharp with short, regular practice.' },
  high: { name: 'Around the high score range', colour: 'good', text: 'On this check, the likely range is 110 or above, which is often described as working at a higher standard. Keep reading widely and practising the trickier question types.' },
};
function curveAt(curve, p) {
  p = Math.max(0, Math.min(100, p));
  for (let i = 1; i < curve.length; i++) if (p <= curve[i][0]) { const [x0, y0] = curve[i - 1], [x1, y1] = curve[i]; return y0 + (y1 - y0) * (p - x0) / (x1 - x0); }
  return curve[curve.length - 1][1];
}
/** Scaled-score estimates for each test area in a SATs check, with a likely range that reflects how short the check is. */
export function satsResult(A, sections) {
  return SATS_AREAS.filter(a => a.subject === A.subject).map(area => {
    const ss = sections.filter(s => area.sections.includes(s.key)); const w = ss.reduce((t, s) => t + SATS_MARKS[s.key], 0);
    const p = ss.reduce((t, s) => t + SATS_MARKS[s.key] * (s.total ? s.correct / s.total : 0), 0) / w, n = ss.reduce((t, s) => t + s.total, 0);
    // a short check is uncertain: one standard error either side, at least as wide as for a 30% / 70% score
    const se = Math.sqrt(Math.max(p * (1 - p), .09) / n); const sc = x => Math.round(curveAt(SATS_CURVES[area.key], x * 100));
    const est = sc(p), lo = sc(p - se), hi = sc(p + se);
    const outcome = hi < 100 ? 'towards' : lo >= 110 ? 'high' : lo >= 100 ? 'expected' : 'close';
    return { key: area.key, name: area.name, sections: ss.map(s => s.title), pct: Math.round(p * 100), est, lo, hi, outcome, questions: n, ended: ss.some(s => s.ended) };
  });
}
export const scaledLabel = n => n < 80 ? 'below 80' : String(Math.min(120, n));
