// KS2 SATs standard check (Kite Club Studio, Years 3 to 6). A short, timed check at the standard expected by the end of the
// child's year (Year 6: the end-of-KS2 standard), set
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
  'sats-spelling': { area: 'english', name: 'Spelling', why: 'In Year 6 the spelling paper is 20 of the 70 grammar, punctuation and spelling marks. The words come from the national curriculum word lists and spelling rules for each year.',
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


/* ---------- Years 3 to 5: the same kind of check at the standard expected by the end of that year ---------- */
// National curriculum programmes of study for each year. There are no official tests for Years 3 to 5, so the report
// shows where this work would sit on the KS2 scale, as a guide to whether a child is on track.
const add = (R, skill, lo1, hi1, lo2, hi2) => { const a = R.R(lo1, hi1), b = R.R(lo2, hi2); return num(skill, `${fmt(a)} + ${fmt(b)} = ?`, fmt(a + b), `Line up the digits by place value and add each column from the right, carrying when a column makes 10 or more: ${fmt(a + b)}.`, { check: { type: 'add', a, b } }); };
const sub = (R, lo1, hi1, lo2, hi2) => { const a = R.R(lo1, hi1), b = R.R(lo2, Math.min(hi2, a - 1)); return num('sats-written', `${fmt(a)} − ${fmt(b)} = ?`, fmt(a - b), `Column subtraction, exchanging when the top digit is smaller: ${fmt(a - b)}. Check by adding: ${fmt(a - b)} + ${fmt(b)} = ${fmt(a)}.`, { check: { type: 'sub', a, b } }); };
const mulQ = (R, lo, hi, ms) => { const a = R.R(lo, hi), m = R.pick(ms); return num('sats-written', `${fmt(a)} × ${m} = ?`, fmt(a * m), `Multiply each digit by ${m}, starting with the ones, and carry: ${fmt(a * m)}.`, { check: { type: 'mul', a, m } }); };
const divQ = (R, ds, lo, hi) => { const d = R.pick(ds), x = R.R(lo, hi); return num('sats-written', `${fmt(x * d)} ÷ ${d} = ?`, fmt(x), `Short division: ${fmt(x * d)} ÷ ${d} = ${fmt(x)}. Check: ${fmt(x)} × ${d} = ${fmt(x * d)}.`); };
const factQ = (R, ts, div) => { const t = R.pick(ts), k = R.R(2, 12); return div ? num('sats-mental', `${t * k} ÷ ${t} = ?`, k, `${k} × ${t} = ${t * k}, so ${t * k} ÷ ${t} = ${k}.`) : num('sats-mental', `${k} × ${t} = ?`, k * t, `${k} × ${t} = ${k * t}.`); };
const sameDen = (R, over) => { const d = R.pick([5, 6, 7, 8, 9, 10, 12]); let a = R.R(1, d - 1), b = R.R(1, d - 1); if (!over) while (a + b >= d) { a = R.R(1, d - 2); b = R.R(1, d - 1 - a); }
  return num('sats-fractions', `${a}/${d} + ${b}/${d} = ?`, frac(a + b, d), `The denominators are the same, so add the numerators: ${a + b}/${d}${frac(a + b, d) !== `${a + b}/${d}` ? ` = ${frac(a + b, d)}` : ''}. Any equivalent answer is accepted.`); };
function lowerArithmetic(R, year) {
  if (year === 3) return [
    add(R, 'sats-written', 234, 689, 128, 299), sub(R, 512, 948, 168, 389),
    (() => { const n = R.R(312, 879), k = R.pick([10, 100]); return num('sats-mental', `${n} − ${k} = ?`, n - k, `Only the ${k === 10 ? 'tens' : 'hundreds'} digit changes: ${n - k}.`, { check: { type: 'pv', ans: n - k } }); })(),
    mulQ(R, 13, 49, [2, 3, 4, 5, 8]), factQ(R, [3, 4, 8], false), factQ(R, [3, 4, 8], true), divQ(R, [2, 3, 4, 5], 13, 29),
    sameDen(R, false),
    (() => { const d = R.pick([5, 7, 8, 9, 10]), a = R.R(3, d - 1), b = R.R(1, a - 1); return num('sats-fractions', `${a}/${d} − ${b}/${d} = ?`, frac(a - b, d), `The denominators are the same, so subtract the numerators: ${a - b}/${d}.`); })(),
    (() => { const n = R.R(12, 99); return num('sats-mental', `${n} × 10 = ?`, n * 10, `Multiplying by 10 moves every digit one place to the left: ${n * 10}.`, { check: { type: 'pv', ans: n * 10 } }); })(),
    (() => { const a = 5 * R.R(5, 15), b = 10 * R.R(2, 6), c = 5 * R.R(3, 9); return num('sats-mental', `${a} + ${b} + ${c} = ?`, a + b + c, `Add in the easiest order, looking for pairs that make a multiple of 10: ${a + b + c}.`); })(),
    (() => { const t = 100 * R.R(4, 9), b = R.R(121, t - 150); return num('sats-mental', `___ + ${b} = ${t}`, t - b, `Use the inverse: ${t} − ${b} = ${t - b}.`); })(),
  ];
  if (year === 4) return [
    add(R, 'sats-written', 2345, 6789, 1234, 2899), sub(R, 4001, 9008, 1234, 3999),
    mulQ(R, 124, 689, [3, 4, 6, 7, 8, 9]), (() => { const a = R.R(2, 9), b = R.R(2, 9), c = R.pick([2, 5, 10]); return num('sats-mental', `${a} × ${b} × ${c} = ?`, a * b * c, `Multiply two of the numbers first, then the third: ${a} × ${b} = ${a * b}, × ${c} = ${a * b * c}.`); })(),
    divQ(R, [3, 4, 5, 6, 7, 8], 23, 129), factQ(R, [6, 7, 9, 11, 12], false), factQ(R, [6, 7, 9, 12], true),
    (() => { const n = R.R(13, 97); return num('sats-mental', `${n} × 100 = ?`, fmt(n * 100), `Multiplying by 100 moves every digit two places to the left: ${fmt(n * 100)}.`, { check: { type: 'pv', ans: n * 100 } }); })(),
    (() => { let n = R.R(13, 97); if (n % 10 === 0) n++; return num('sats-mental', `${n} ÷ 10 = ?`, fmt(n / 10), `Dividing by 10 moves every digit one place to the right: ${fmt(n / 10)}.`); })(),
    (() => { let n = R.R(13, 97); if (n % 10 === 0) n++; return num('sats-mental', `${n} ÷ 100 = ?`, fmt(n / 100), `Dividing by 100 moves every digit two places to the right: ${fmt(n / 100)}.`); })(),
    sameDen(R, true),
    (() => { const d = R.pick([5, 7, 8, 9, 10]), a = prop(R, d); return num('sats-fractions', `1 − ${a}/${d} = ?`, frac(d - a, d), `1 whole is ${d}/${d}. ${d}/${d} − ${a}/${d} = ${d - a}/${d}.`); })(),
    (() => { const a = R.R(12, 69), b = R.R(11, 29); return num('sats-percent', `${(a / 10).toFixed(1)} + ${(b / 10).toFixed(1)} = ?`, fmt((a + b) / 10), `Line up the decimal points and add the tenths, then the ones: ${fmt((a + b) / 10)}.`); })(),
    (() => { const b = R.R(1150, 2850), t = R.R(3100, 4900); return num('sats-mental', `___ − ${fmt(b)} = ${fmt(t)}`, fmt(t + b), `Use the inverse: ${fmt(t)} + ${fmt(b)} = ${fmt(t + b)}.`); })(),
  ];
  return [
    add(R, 'sats-written', 23456, 78999, 1234, 9876), sub(R, 30005, 89999, 12345, 29999),
    mulQ(R, 1234, 4321, [3, 4, 6, 7, 8, 9]),
    (() => { let m = R.R(13, 38); if (m % 10 === 0) m++; const a = R.R(124, 489); return num('sats-written', `${a} × ${m} = ?`, fmt(a * m), `Long multiplication: ${a} × ${m % 10} = ${fmt(a * (m % 10))}, and ${a} × ${m - m % 10} = ${fmt(a * (m - m % 10))}. Add them: ${fmt(a * m)}.`, { check: { type: 'mul', a, m } }); })(),
    divQ(R, [3, 4, 6, 7, 8, 9], 213, 1105),
    (() => { let x = R.R(12, 98); if (x % 10 === 0) x++; return num('sats-mental', `${(x / 10).toFixed(1)} × 1,000 = ?`, fmt(x * 100), `Multiplying by 1,000 moves every digit three places to the left: ${fmt(x * 100)}.`); })(),
    (() => { let x = R.R(112, 989); if (x % 10 === 0) x++; return num('sats-mental', `${x} ÷ 100 = ?`, fmt(x / 100), `Dividing by 100 moves every digit two places to the right: ${fmt(x / 100)}.`); })(),
    (() => R.r() < .5 ? (a => num('sats-mental', `${a}² = ?`, a * a, `${a}² means ${a} × ${a} = ${a * a}.`))(R.R(6, 12)) : (a => num('sats-mental', `${a}³ = ?`, a ** 3, `${a}³ means ${a} × ${a} × ${a} = ${a ** 3}.`))(R.R(2, 5)))(),
    (() => { const [d, d2] = R.pick([[2, 4], [2, 8], [4, 8], [3, 6], [3, 9], [5, 10], [4, 12]]); const a = prop(R, d), b = prop(R, d2); const n = a * (d2 / d) + b;
      return num('sats-fractions', `${a}/${d} + ${b}/${d2} = ?`, frac(n, d2), `Change ${a}/${d} to ${a * (d2 / d)}/${d2}, then add: ${n}/${d2}${frac(n, d2) !== `${n}/${d2}` ? ` = ${frac(n, d2)}` : ''}. Any equivalent answer is accepted.`); })(),
    (() => { const [d, d2] = R.pick([[3, 6], [2, 6], [4, 8], [2, 10], [5, 10], [3, 12]]); let a = prop(R, d), b = prop(R, d2); while (a * (d2 / d) <= b) { a = prop(R, d); b = prop(R, d2); } const n = a * (d2 / d) - b;
      return num('sats-fractions', `${a}/${d} − ${b}/${d2} = ?`, frac(n, d2), `Change ${a}/${d} to ${a * (d2 / d)}/${d2}, then subtract: ${n}/${d2}${frac(n, d2) !== `${n}/${d2}` ? ` = ${frac(n, d2)}` : ''}.`); })(),
    (() => { const d = R.R(3, 8), n = prop(R, d); let k = R.R(2, 9); if (k % d === 0) k++; return num('sats-fractions', `${n}/${d} × ${k} = ?`, frac(n * k, d), `Multiply the numerator by ${k}: ${n * k}/${d}${frac(n * k, d) !== `${n * k}/${d}` ? ` = ${frac(n * k, d)}` : ''}.`); })(),
    (() => { const a = R.R(212, 689), b = R.R(115, 399); return num('sats-percent', `${(a / 100).toFixed(2)} + ${(b / 100).toFixed(2)} = ?`, fmt((a + b) / 100), `Line up the decimal points, then add: ${fmt((a + b) / 100)}.`); })(),
    (() => { let A = R.R(52, 98) * 10; if (A % 100 === 0) A += 10; let B = R.R(105, A - 110); if (B % 10 === 0) B++; return num('sats-percent', `${(A / 100).toFixed(1)} − ${(B / 100).toFixed(2)} = ?`, fmt((A - B) / 100), `Write ${(A / 100).toFixed(1)} as ${(A / 100).toFixed(2)}, line up the decimal points, then subtract: ${fmt((A - B) / 100)}.`); })(),
    (() => { const b = R.R(123, 879); return num('sats-mental', `1,000 − ${b} = ?`, 1000 - b, `Count up from ${b} to 1,000: ${1000 - b}.`); })(),
    factQ(R, [11, 12], true),
    (() => { const p = R.pick([10, 25, 50]), amt = 20 * R.R(3, 30); return num('sats-percent', `${p}% of ${amt} = ?`, fmt(p * amt / 100), `${p}% is ${p === 50 ? 'a half' : p === 25 ? 'a quarter' : 'a tenth'}: ${amt} ÷ ${100 / p} = ${fmt(p * amt / 100)}.`); })(),
  ];
}
const pounds = x => `£${(x / 100).toFixed(2)}`;
const hm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
function lowerReasoning(R, year) {
  const q = [];
  if (year === 3) {
    { const c = R.R(12, 89), pay = c < 50 ? 50 : 100; q.push(num('sats-problems', `Ali buys a pencil for ${c}p. He pays with a ${pay}p coin${pay === 100 ? ' (£1)' : ''}.\nHow much change does he get, in pence?`, pay - c, `${pay} − ${c} = ${pay - c}p. Count up from ${c} to ${pay}.`)); }
    { const s = 5 * R.R(36, 42), d = 5 * R.R(4, 9); q.push(num('sats-measures', `A film starts at ${hm(s)} in the afternoon and finishes at ${hm(s + d)}.\nHow many minutes long is it?`, d, `Count on from ${hm(s)} to ${hm(s + d)}: ${d} minutes.`)); }
    { const l = R.R(5, 12), w = R.R(2, l - 1); q.push(num('sats-geometry', `A rectangle is ${l} cm long and ${w} cm wide.\nWhat is its perimeter, in cm?`, 2 * (l + w), `Perimeter is the distance all the way round: ${l} + ${w} + ${l} + ${w} = ${2 * (l + w)} cm.`)); }
    { const d = R.pick([2, 3, 4, 5, 8, 10]), k = R.R(3, 9); q.push(num('sats-fractions', `What is 1/${d} of ${d * k}?`, k, `To find 1/${d}, divide by ${d}: ${d * k} ÷ ${d} = ${k}.`)); }
    { const cm = R.R(15, 85); q.push(num('sats-measures', `A ribbon is 2 m long. Sara cuts off ${cm} cm.\nHow many centimetres of ribbon are left?`, 200 - cm, `2 m = 200 cm. 200 − ${cm} = ${200 - cm} cm.`)); }
    { const n = R.pick([4, 5, 8, 10]), p = R.R(3, 9); q.push(num('sats-problems', `Stickers come in packs of ${n}. Mo buys ${p} packs.\nHow many stickers does he have?`, n * p, `${p} packs of ${n}: ${p} × ${n} = ${n * p}.`)); }
    { const a = R.R(124, 348), b = R.R(45, 98), c = R.R(30, 80); q.push(num('sats-problems', `A school has ${a} books. It buys ${b} more, then gives ${c} to a charity.\nHow many books does it have now?`, a + b - c, `${a} + ${b} = ${a + b}, then ${a + b} − ${c} = ${a + b - c}.`)); }
    return q;
  }
  if (year === 4) {
    { const n = R.R(1234, 9876), to = R.pick([100, 1000]); const ans = Math.round(n / to) * to; q.push(num('sats-number', `Round ${fmt(n)} to the nearest ${fmt(to)}.`, fmt(ans), `Look at the ${to === 100 ? 'tens' : 'hundreds'} digit: 5 or more rounds up, less than 5 rounds down. ${fmt(ans)}.`)); }
    { const t = -R.R(2, 8), r = R.R(4, 12); q.push(num('sats-number', `In the morning it was ${signed(t)}°C. By lunchtime it was ${r} degrees warmer.\nWhat was the temperature at lunchtime, in °C?`, signed(t + r), `Count up ${r} from ${signed(t)} on a number line (like a thermometer): ${signed(t + r)}°C.`)); }
    { const l = R.R(4, 12), w = R.R(3, 9); q.push(num('sats-geometry', `A rectangle is ${l} cm long and ${w} cm wide.\nWhat is its area, in cm²?`, l * w, `Area = length × width = ${l} × ${w} = ${l * w} cm².`)); }
    { const k = R.R(2, 9), m = 50 * R.R(1, 19); q.push(num('sats-measures', `A walk is ${k} km and ${m} m long.\nHow long is it in metres?`, fmt(k * 1000 + m), `1 km = 1,000 m, so ${k} km = ${fmt(k * 1000)} m. Add ${m} m: ${fmt(k * 1000 + m)} m.`)); }
    { const d = R.pick([3, 4, 5, 8]), n = prop(R, d), k = R.R(3, 12); q.push(num('sats-fractions', `What is ${n}/${d} of ${d * k}?`, n * k, `Divide by ${d}: ${d * k} ÷ ${d} = ${k}. Then multiply by ${n}: ${n * k}.`)); }
    { const h = R.R(2, 5), m = 5 * R.R(1, 11); q.push(num('sats-measures', `How many minutes are there in ${h} hours and ${m} minutes?`, h * 60 + m, `${h} × 60 = ${h * 60} minutes, plus ${m}: ${h * 60 + m} minutes.`)); }
    { const p = 5 * R.R(25, 70), n = R.R(2, 4), cost = p * n; q.push(num('sats-problems', `A book costs ${pounds(p)}. Jo buys ${n} books and pays with a £${cost < 1000 ? 10 : 20} note.\nHow much change does she get, in pounds?`, pounds((cost < 1000 ? 1000 : 2000) - cost), `${n} × ${pounds(p)} = ${pounds(cost)}. Change: £${cost < 1000 ? 10 : 20} − ${pounds(cost)} = ${pounds((cost < 1000 ? 1000 : 2000) - cost)}.`)); }
    { const r = R.R(6, 12), s = R.R(7, 12), t = R.R(5, 15); q.push(num('sats-problems', `A hall has ${r} rows of ${s} chairs. ${t} chairs are empty.\nHow many chairs have people sitting on them?`, r * s - t, `${r} × ${s} = ${r * s} chairs, minus ${t} empty: ${r * s - t}.`)); }
    return q;
  }
  { const n = R.R(123456, 987654); const ans = Math.round(n / 1e4) * 1e4; q.push(num('sats-number', `Round ${fmt(n)} to the nearest 10,000.`, fmt(ans), `Look at the thousands digit: 5 or more rounds up, less than 5 rounds down. ${fmt(ans)}.`)); }
  { const lo = -R.R(3, 9), hi = R.R(2, 9); q.push(num('sats-number', `At night the temperature was ${signed(lo)}°C. In the day it was ${hi}°C.\nHow many degrees warmer was the day than the night?`, hi - lo, `From ${signed(lo)} up to 0 is ${-lo} degrees, then up to ${hi} is ${hi} more: ${hi - lo} degrees.`)); }
  { const a = R.R(28, 152); q.push(num('sats-geometry', `Two angles sit together on a straight line. One of them is ${a}°.\nWhat is the size of the other angle, in degrees?`, 180 - a, `Angles on a straight line add up to 180°: 180 − ${a} = ${180 - a}°.`)); }
  { const l = R.R(9, 15), w = R.R(6, 9), s = R.R(2, 4); q.push(num('sats-geometry', `A rectangle of card is ${l} cm by ${w} cm. A square ${s} cm by ${s} cm is cut out of it.\nWhat area of card is left, in cm²?`, l * w - s * s, `${l} × ${w} = ${l * w} cm². The square is ${s} × ${s} = ${s * s} cm². ${l * w} − ${s * s} = ${l * w - s * s} cm².`)); }
  { const g = R.R(1105, 4895); q.push(num('sats-measures', `A parcel weighs ${(g / 1000).toFixed(3).replace(/0+$/, '')} kg.\nHow many grams is that?`, fmt(g), `1 kg = 1,000 g, so multiply by 1,000: ${fmt(g)} g.`)); }
  { const P = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53]; const i = R.R(0, P.length - 2); q.push(num('sats-number', `What is the first prime number after ${P[i]}?`, P[i + 1], `A prime number has exactly two factors, 1 and itself. The numbers between ${P[i]} and ${P[i + 1]} all have other factors, so the next prime is ${P[i + 1]}.`)); }
  { const p1 = 5 * R.R(9, 29), n1 = R.R(2, 5), p2 = 5 * R.R(30, 70); const cost = p1 * n1 + p2, pay = cost < 1000 ? 1000 : 2000; q.push(num('sats-problems', `Juice costs ${pounds(p1)} a bottle and a cake costs ${pounds(p2)}. Ben buys ${n1} bottles of juice and one cake.\nHe pays with a £${pay / 100} note. How much change does he get, in pounds?`, pounds(pay - cost), `${n1} × ${pounds(p1)} = ${pounds(p1 * n1)}. Add the cake: ${pounds(cost)}. Change: £${pay / 100} − ${pounds(cost)} = ${pounds(pay - cost)}.`)); }
  { const d = R.pick([4, 5, 6, 8]), n = prop(R, d), k = R.R(6, 20); q.push(num('sats-fractions', `A farmer has ${d * k} sheep. ${n}/${d} of them are in the top field.\nHow many sheep are in the top field?`, n * k, `${d * k} ÷ ${d} = ${k}, then × ${n} = ${n * k}.`)); }
  { const s = 5 * R.R(100, 190), d = 5 * R.R(13, 40); q.push(num('sats-measures', `A train leaves at ${hm(s)} and arrives at ${hm(s + d)}.\nHow many minutes does the journey take?`, d, `Count on from ${hm(s)} to ${hm(s + d)}: ${d} minutes.`)); }
  return q;
}
const GPS_MAP = { capitals: 'gps-punctuation', apostrophes: 'gps-punctuation', 'speech-punctuation': 'gps-punctuation', commas: 'gps-punctuation', tense: 'gps-verbs', 'word-classes': 'gps-word-classes', 'sentence-grammar': 'gps-clauses' };
const Y5_GPS = [0, 1, 2, 6, 8, 9, 15, 19, 23, 24, 25, 26];
function lowerEnglish(R, year, kit) {
  const P = year === 5 ? SATS_PASSAGES : kit.PASSAGES[year + 1], p = R.pick(P), G = kit.grammarMakers(R);
  const makers = year === 3 ? [G.capitals, G.contraction, G.possession(false), G.tense, G.conjunction, G.aan, G.wordClass, G.speech]
    : year === 4 ? [G.fronted, G.contraction, G.possession(true), G.tenseConsistent, G.speech, G.wordClass, G.conjunction, G.capitals, G.tense, G.wordClass]
    : [G.fronted, G.possession(true), G.tenseConsistent, G.speech, G.wordClass];
  const seen = new Set(), gps = [];
  for (const m of makers) for (let tries = 0; tries < 8; tries++) { const q = m(); const k = q.prompt + '|' + q.answer; if (seen.has(k)) continue; seen.add(k); gps.push({ ...q, skill: GPS_MAP[q.skill] || q.skill }); break; }
  if (year === 5) for (const i of R.sample(Y5_GPS, 7)) { const [skill, q, a, w, ex] = SATS_GPS[i]; gps.push(choice(R, skill, q, a, w, ex)); }
  const S = year === 5 ? null : kit.SPELLING[year + 1]; const pick = (list, n) => R.sample(list, n).map(([w, s]) => spellQ(w, s));
  const words = year === 3 ? [...pick(S.common, 5), ...pick(S.affixes, 2), ...pick(S.homophones, 1)] : year === 4 ? [...pick(S.common, 6), ...pick(S.affixes, 3), ...pick(S.homophones, 1)]
    : [...pick(SATS_SPELLING.list, 5), ...pick(SATS_SPELLING.rules, 3), ...pick(kit.SPELLING[5].affixes, 2)];
  const mins = { 3: [10, 6, 5], 4: [12, 7, 6], 5: [13, 9, 7] }[year];
  return [
    { key: 'reading', title: 'Reading', kid: 'Reading', seconds: mins[0] * 60, marks: SATS_MARKS.reading, note: `Read “${p.title}” carefully, then answer the questions. You can look back at the text at any time.`, passage: { title: p.title, kind: p.kind, text: p.text, key: p.key },
      questions: p.qs.map(([skill, q, a, w, ex]) => choice(R, READ_SKILL[skill], q, a, w, ex)) },
    { key: 'grammar', title: 'Grammar and punctuation', kid: 'Grammar and punctuation', seconds: mins[1] * 60, marks: SATS_MARKS.grammar, note: 'Choose the best answer for each one.', questions: R.shuffle(gps) },
    { key: 'spelling', title: 'Spelling', kid: 'Spelling', seconds: mins[2] * 60, marks: SATS_MARKS.spelling, note: 'Listen to each word in a sentence, then type it. Press 🔊 as often as you like.', questions: R.shuffle(words) },
  ];
}
function lowerSections(R, subject, year, kit) {
  if (subject !== 'maths') return lowerEnglish(R, year, kit);
  const t = { 3: [10, 10], 4: [11, 12], 5: [13, 14] }[year];
  return [
    { key: 'arithmetic', title: 'Arithmetic', kid: 'Arithmetic', seconds: t[0] * 60, marks: SATS_MARKS.arithmetic, note: `Calculations at the Year ${year} standard. No calculator. Use paper for working out.${year > 3 ? ' Fractions can be typed like 3/4 or 1 3/4, and any equivalent fraction counts.' : ' Fractions can be typed like 3/4.'}`, questions: lowerArithmetic(R, year) },
    { key: 'reasoning', title: 'Reasoning', kid: 'Reasoning', seconds: t[1] * 60, marks: SATS_MARKS.reasoning, note: 'Problems in words. Read each one carefully, check the unit asked for, and use paper for working out.', questions: R.shuffle(lowerReasoning(R, year)) },
  ];
}

/** The sections of a KS2 SATs standard check for Year 3, 4, 5 or 6. R is skills.js's seeded helper set; kit holds the studio's year-group banks. */
export const SATS_YEARS = [3, 4, 5, 6];
export function satsSections(R, subject, year = 6, kit) {
  if (year < 6) return lowerSections(R, subject, year, kit);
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
