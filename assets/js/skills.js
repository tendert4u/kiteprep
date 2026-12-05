// Foundation skills check (skills.html): timed maths and English assessments for the start of Year 4 and Year 5.
// Every attempt is generated fresh from a seed, so children get new questions each time. This module has no DOM code:
// it builds the assessment, marks it, finds knowledge gaps and strengths, applies an age adjustment and writes a
// two-week plan. The page (assets/js/skills-page.js) runs the timer and spoken cues and draws the report.
import { seeded, esc } from './util.js';
import { WORDS } from './data/words.js';
import { similar } from './vocab.js';
import { satsSections, satsResult, numValue, SATS_SKILLS, SATS_YEARS } from './sats-check.js';
import { PASSAGES, SPELLING, CAPITALS, CONTRACTIONS, OWNERS, VERBS, WORD_CLASS, CONJUNCTIONS, A_AN, SPEECH, FRONTED, TENSE_PAIRS } from './data/skills-bank.js';

export const YEARS = [3, 4, 5];
// The KS2 SATs standard check is a separate check (sats-check.js) for Years 3 to 6, at the standard for the end of each year.
export { SATS_YEARS };
export const SUBJECTS = { maths: { name: 'Maths', icon: '🔢' }, english: { name: 'English', icon: '📖' } };
const fmt = n => Number(n).toLocaleString('en-GB');
const MINUS = '−';

/* ---------- seeded helpers ---------- */
function rng(seed) {
  const r = seeded(seed);
  const R = (a, b) => a + Math.floor(r() * (b - a + 1));
  const pick = a => a[Math.floor(r() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return { r, R, pick, shuffle, sample: (a, n) => shuffle(a).slice(0, n) };
}

/* ---------- skills: what each one is, how it shows up, and how to practise ---------- */
export const SKILLS = {
  tables: { area: 'maths', name: 'Times-table recall', why: 'Instant recall of times tables makes almost every other kind of calculation quicker and more accurate.',
    practice: ['Five minutes of quick-fire times tables, out loud: say the fact, not just the answer (“7 times 8 is 56”).', 'Pick the two weakest tables. Write each one out, then cover it and say it backwards from 12 to 1.', 'Play “beat the clock”: 20 mixed facts, and try to beat yesterday’s time, not anyone else’s.', 'Spot facts in everyday life: eggs in boxes of 6, days in weeks of 7, legs on spiders.'], stretch: "Mix the tables up and go beyond them: use 7 × 8 = 56 to work out 70 × 8, 56 ÷ 8 and 7 × 16." },
  'division-facts': { area: 'maths', name: 'Division facts', why: 'Division facts are times tables used backwards. Children who can’t reverse a fact quickly often struggle with fractions and division later.',
    practice: ['For each times-table fact, say the matching division facts: 6 × 7 = 42, so 42 ÷ 7 = 6 and 42 ÷ 6 = 7.', 'Make fact triangles on paper (42 at the top, 6 and 7 below). Cover one number and work it out.', 'Share out sweets, buttons or cards into equal groups and say the division fact each time.'], stretch: "Use one fact to find others: if 48 ÷ 6 = 8, what is 480 ÷ 6, 48 ÷ 12 and 4,800 ÷ 6?" },
  addition: { area: 'maths', name: 'Written addition', why: 'Column addition with carrying is a core method that 11+ questions build on, often inside longer problems.',
    practice: ['Do three column additions on squared paper, one digit per square, and say each carry out loud.', 'Estimate first (round to the nearest hundred), then calculate, then check the answer is close to the estimate.', 'Check each answer by subtracting: if 457 + 386 = 843, then 843 − 386 should be 457.'], stretch: "Missing-digit puzzles: write a column sum with one digit covered (4□7 + 285 = 762) and work out what it must be." },
  subtraction: { area: 'maths', name: 'Written subtraction', why: 'Subtraction with exchanging (borrowing) is one of the most common places for marks to slip, especially across zeros.',
    practice: ['Practise three column subtractions that need exchanging, including one with a zero (like 503 − 278).', 'Use base-ten blocks, coins or drawings to show what exchanging a ten for ten ones really means.', 'Always check by adding the answer back on.'], stretch: "Subtract across zeros with bigger numbers (6,004 − 2,387), then check each answer by adding back." },
  'number-bonds': { area: 'maths', name: 'Number bonds to 20', why: 'Quick adding and taking away within 20 is the base for every written method, and for mental maths later on.',
    practice: ['Play “bonds to 10” ping-pong: you say 3, your child says 7, then swap.', 'Use two dice and race to say the total, then the difference.', 'Count on from the bigger number, and practise making 10 first: 8 + 5 = 8 + 2 + 3.'], stretch: "Balance puzzles: 8 + 7 = 10 + ___ and 15 − 6 = ___ − 4. Both sides of = must be worth the same." },
  'missing-number': { area: 'maths', name: 'Missing numbers and inverse operations', why: 'Knowing that addition undoes subtraction (and multiplication undoes division) is the start of algebra and is tested often.',
    practice: ['Turn sums into missing-number puzzles: ___ + 245 = 600. Ask “what could I do to find the missing number?”', 'Draw a bar model: the whole on top, the two parts underneath. Cover one part and find it.', 'Write a fact family for each calculation: four related facts from three numbers.'], stretch: "“I think of a number” puzzles: I double it and add 15 to get 75. What was it? Then make one up for a grown-up." },
  'place-value': { area: 'maths', name: 'Place value', why: 'Understanding what each digit is worth is behind multiplying by 10 and 100, rounding, decimals and mental maths.',
    practice: ['Say a number, then say 10 more, 100 more and 1,000 more. Watch which digit changes.', 'Use a place-value grid: multiply a number by 10 and show the digits moving one place to the left.', 'Read large numbers aloud from car registration plates, prices or house numbers.'], stretch: "Round numbers to the nearest 10, 100 and 1,000, and say the value of every digit in a 5-digit number." },
  multiplication: { area: 'maths', name: 'Written multiplication', why: 'Short multiplication relies on table facts and carrying, and is used in area, money and measures questions.',
    practice: ['Practise short multiplication (e.g. 47 × 6) and say each carry out loud.', 'Use the grid method alongside to see why the written method works: 40 × 6 and 7 × 6.', 'Estimate first: 47 × 6 is about 50 × 6 = 300.'], stretch: "Use facts you know to find new ones: if 34 × 6 = 204, what is 34 × 60 and 34 × 7? Explain how you know." },
  division: { area: 'maths', name: 'Written division', why: 'Short division (the “bus stop” method) and remainders come up in many problem-solving questions.',
    practice: ['Practise short division with one-digit divisors, and write any remainder as “r”.', 'Check each division by multiplying back: if 96 ÷ 4 = 24, then 24 × 4 should be 96.', 'Talk about what remainders mean in real life: 47 children in minibuses of 5 need 10 buses, not 9.'], stretch: "Problems where the remainder matters: 100 eggs in boxes of 6. How many full boxes? How many boxes to hold them all?" },
  problems: { area: 'maths', name: 'Word problems', why: 'Most 11+ maths marks come from word problems, where children must decide which calculation to do.',
    practice: ['Read the problem twice. Underline the numbers and circle the question words (“how many more”, “each”, “total”).', 'Draw a quick bar model before calculating.', 'Make up word problems together about real things: shopping, journeys or recipes.'], stretch: "Two- and three-step problems with money and time. Ask your child to write the steps before calculating." },
  retrieval: { area: 'english', name: 'Finding information', why: 'Many comprehension marks are for finding and copying the right detail from the text.',
    practice: ['After reading a page together, ask “where does it say that?” and have your child point to the exact words.', 'Play “fact hunt”: ask three quick questions about a short article and time how long it takes to find each answer.', 'Teach skimming for a key word, then reading the sentences around it carefully.'], stretch: "Find two pieces of evidence for one answer, and say which is the stronger clue." },
  'vocab-context': { area: 'english', name: 'Word meaning in context', why: '11+ papers often ask what a word or phrase means in the passage, even if it is unfamiliar.',
    practice: ['When you meet a new word, cover it and ask “what word could go here instead?”', 'Talk about similes and descriptions: what does “like an excited puppy” tell us?', 'Keep a word jar or notebook of interesting words from books, with a picture or example for each.'], stretch: "Swap an interesting word in a book for a simpler one. How does the meaning or feeling change?" },
  inference: { area: 'english', name: 'Inference (reading between the lines)', why: 'Inference questions ask why something happened or how a character feels, using clues rather than direct statements. They carry many marks in 11+ papers.',
    practice: ['Ask “how do you know?” after every answer about feelings or reasons, and look for the clue words together.', 'Look at a picture or film still and ask what the person is feeling and what clues show it.', 'Use “I think… because the text says…” sentences when you talk about books.'], stretch: "Ask “why” questions with two possible answers, and talk about which the text supports best and why." },
  structure: { area: 'english', name: 'Main ideas and text structure', why: 'Understanding the order of events, the purpose of a text and what each paragraph is about helps with summary and title questions.',
    practice: ['After each chapter, ask for a one-sentence summary and a new title.', 'Mix up the events of a story on cards and put them back in order.', 'Compare a story with an information text: what is each one trying to do?'], stretch: "Summarise a chapter in exactly 20 words, then in 10." },
  vocabulary: { area: 'english', name: 'Vocabulary', why: 'A wide vocabulary is one of the strongest predictors of success in English and verbal reasoning.',
    practice: ['Learn three new words a week: say them, write them in a sentence and use them at dinner.', 'Play synonym and antonym ping-pong: one person says a word, the other replies with a word that means the same or the opposite.', 'Read aloud books slightly above your child’s level and stop to discuss interesting words.'], stretch: "Shades of meaning: put words in order of strength (warm, hot, scorching) and use the strongest in a sentence." },
  'spelling-common': { area: 'english', name: 'Spelling common tricky words', why: 'The national curriculum lists words children should spell correctly by the end of Year 4. They come up often in writing.',
    practice: ['Look, say, cover, write, check: five words a day, revisiting the tricky ones.', 'Find the hard part of each word and highlight it (e.g. the “gh” in caught).', 'Make up silly sentences or memory tricks for the hardest words.'], stretch: "Learn the next year’s tricky words, and write a dictation sentence that uses three of them." },
  'spelling-affixes': { area: 'english', name: 'Prefixes and suffixes', why: 'Knowing how prefixes (un-, dis-, mis-) and suffixes (-ful, -ly, -tion) change a word helps with spelling and with working out word meanings.',
    practice: ['Build word sums: un + happy = unhappy, care + ful = careful, inform + ation = information.', 'Sort words by their suffix and spot the spelling rule for each group.', 'Take a root word and see how many new words you can make from it.'], stretch: "Build word families from one root (act, action, react, activity) and spot how the spelling changes." },
  homophones: { area: 'english', name: 'Homophones', why: 'Words that sound the same but are spelled differently (there and their, piece and peace) are a common source of lost marks in writing.',
    practice: ['Learn homophones in pairs, each with a picture or memory trick (“hear” has an “ear” in it).', 'Write sentences that use both words of a pair.', 'Proofread a short piece of writing just for homophones.'], stretch: "Write a short silly story that uses three pairs of homophones correctly." },
  capitals: { area: 'english', name: 'Capital letters and full stops', why: 'Basic sentence punctuation is checked in every piece of writing and in grammar questions.',
    practice: ['Proofread a short paragraph together just for capital letters: names, places, days, months and sentence starts.', 'Read writing aloud and listen for where each sentence ends.', 'Play “spot the mistake” with sentences you write with deliberate errors.'], stretch: "Proofread a paragraph that has five hidden punctuation mistakes, and correct them all." },
  apostrophes: { area: 'english', name: 'Apostrophes', why: 'Apostrophes for missing letters (don’t) and for belonging (the dog’s bone) are taught in Years 2 to 4 and tested often.',
    practice: ['Write the long form and the short form side by side (do not → don’t) and put the apostrophe where the letters were removed.', 'Ask “who does it belong to?”, then write the owner and add ’s.', 'For Year 5, practise plural owners: the girls’ bikes (more than one girl).'], stretch: "Sort phrases into “missing letters” and “belonging”, including plural owners (the girls’ coats) and its/it’s." },
  tense: { area: 'english', name: 'Verb tenses', why: 'Choosing the right tense and keeping it consistent makes writing clear. Irregular past tenses (went, caught, brought) need learning.',
    practice: ['Practise irregular verbs in threes: today I go, yesterday I went, I have gone.', 'Retell what happened yesterday out loud, then write two sentences, checking every verb is in the past tense.', 'Proofread writing for tense slips.'], stretch: "Rewrite a paragraph from present to past tense, then into the future, keeping every verb consistent." },
  'word-classes': { area: 'english', name: 'Word classes', why: 'Knowing nouns, verbs, adjectives and adverbs helps children understand grammar questions and improve their own sentences.',
    practice: ['Pick a sentence from a book and colour each word class differently.', 'Play “adverb charades”: act out a verb in the manner of an adverb (walk slowly, speak loudly).', 'Swap adjectives and adverbs in sentences and talk about how the meaning changes.'], stretch: "Find a word that can be two classes (“light” as a noun and an adjective) and write a sentence for each." },
  'sentence-grammar': { area: 'english', name: 'Joining words and sentence grammar', why: 'Conjunctions and words like “a” and “an” help children write longer, clearer sentences.',
    practice: ['Give your child two short sentences and ask them to join them with because, but, so or when.', 'Talk about why we say “an apple” but “a banana” (listen for the vowel sound).', 'Read a paragraph aloud and spot the joining words.'], stretch: "Join sentences with less common conjunctions (although, unless, whereas) and relative pronouns (who, which, whose)." },
  'speech-punctuation': { area: 'english', name: 'Speech punctuation', why: 'Punctuating speech (inverted commas, the comma before the closing mark) is taught in Year 4 and used in story writing.',
    practice: ['Copy a few lines of dialogue from a book and look closely at where every mark goes.', 'Write a short comic-strip conversation, then turn the speech bubbles into sentences with speech marks.', 'Check: speech marks around the spoken words, a comma or question mark before the closing marks.'], stretch: "Write a conversation where the speech is split: “I know,” said Sam, “that it’s late.”" },
  commas: { area: 'english', name: 'Commas after opening phrases', why: 'A comma after a fronted adverbial (After lunch, …) is a Year 4 skill that improves writing and appears in grammar tests.',
    practice: ['Start sentences with when, where or how phrases (After lunch, Under the bridge, Slowly) and add the comma.', 'Read sentences aloud and pause where the comma goes.', 'Find fronted adverbials in a reading book.'], stretch: "Use commas for fronted adverbials and for extra information in the middle of a sentence." },
};
Object.assign(SKILLS, SATS_SKILLS);

/* ---------- maths: worked methods ---------- */
const digits = n => String(n).split('').map(Number).reverse();
const PLACES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands'];
function addSteps(a, b) {
  const A = digits(a), B = digits(b), out = []; let c = 0; const len = Math.max(A.length, B.length);
  for (let i = 0; i < len; i++) { const s = (A[i] || 0) + (B[i] || 0) + c; out.push(`${PLACES[i]}: ${A[i] || 0} + ${B[i] || 0}${c ? ' + 1 carried' : ''} = ${s}${s > 9 && i < len - 1 ? `, write ${s % 10} and carry 1` : ''}`); c = s > 9 ? 1 : 0; }
  return `Line up the digits and add column by column, starting with the ones. ${out.join('; ')}. Answer: ${fmt(a + b)}.`;
}
function subSteps(a, b) {
  const A = digits(a), B = digits(b), out = []; let borrow = 0;
  for (let i = 0; i < A.length; i++) { let top = A[i] - borrow; const bot = B[i] || 0; let note = '';
    if (top < bot) { note = ` (exchange 1 from the ${PLACES[i + 1]}, so this column becomes ${top + 10})`; top += 10; borrow = 1; } else borrow = 0;
    if (i < A.length - 1 || top - bot || B[i] !== undefined) out.push(`${PLACES[i]}: ${top} ${MINUS} ${bot} = ${top - bot}${note}`); }
  return `Line up the digits and subtract column by column, starting with the ones. ${out.join('; ')}. Answer: ${fmt(a - b)}. Check: ${fmt(a - b)} + ${fmt(b)} = ${fmt(a)}.`;
}
function mulSteps(a, m) {
  const A = digits(a), out = []; let c = 0;
  for (let i = 0; i < A.length; i++) { const p = A[i] * m + c; out.push(`${A[i]} ${PLACES[i]} × ${m}${c ? ` + ${c} carried` : ''} = ${p}`); c = Math.floor(p / 10); }
  return `Multiply each digit by ${m}, starting with the ones, and carry when you need to. ${out.join('; ')}. Answer: ${fmt(a * m)}.`;
}
function divSteps(a, d) {
  const D = String(a).split('').map(Number), out = []; let r = 0, q = '';
  for (const x of D) { const v = r * 10 + x; const k = Math.floor(v / d); q += k; out.push(`${v} ÷ ${d} = ${k}${v % d ? ` remainder ${v % d}` : ''}`); r = v % d; }
  const qq = +q; return `Use short division, working from the left: ${out.join('; ')}. Answer: ${fmt(qq)}${r ? ` r ${r}` : ''}. Check: ${fmt(qq)} × ${d}${r ? ` + ${r}` : ''} = ${fmt(a)}.`;
}
// wrong answers that point to a particular slip
const noCarry = (a, b) => { const A = digits(a), B = digits(b); let s = ''; for (let i = Math.max(A.length, B.length) - 1; i >= 0; i--) s += i === Math.max(A.length, B.length) - 1 ? (A[i] || 0) + (B[i] || 0) : ((A[i] || 0) + (B[i] || 0)) % 10; return +s; };
const smallFromLarge = (a, b) => { const A = digits(a), B = digits(b); let s = ''; for (let i = A.length - 1; i >= 0; i--) s += Math.abs(A[i] - (B[i] || 0)); return +s; };

/* ---------- maths question makers ---------- */
function fact(R, tables, kind) {
  const a = R.pick(tables), b = R.R(2, 12);
  return kind === 'div' ? { skill: 'division-facts', prompt: `${a * b} ÷ ${a}`, answer: String(b), table: a, explain: `${a} × ${b} = ${a * b}, so ${a * b} ÷ ${a} = ${b}.` }
    : { skill: 'tables', prompt: R.r() < .5 ? `${a} × ${b}` : `${b} × ${a}`, answer: String(a * b), table: a, explain: `${a} × ${b} = ${a * b}.`, check: { type: 'fact', a, b } };
}
function facts(R, year, n, kind) {
  const core = year === 3 ? [2, 5, 10] : year === 4 ? [2, 3, 4, 5, 8, 10] : [3, 4, 6, 7, 8, 9, 11, 12], extra = year === 3 ? [2, 5, 10] : year === 4 ? [6, 7, 9] : [2, 5, 10];
  const seen = new Set(), out = [];
  while (out.length < n) { const tabs = R.r() < (year === 4 ? .8 : .85) ? core : extra; const k = typeof kind === 'function' ? kind(out.length) : kind; const q = fact(R, tabs, k); if (seen.has(q.prompt) || (year === 3 && (k === 'div' ? +q.answer : +q.answer / q.table) > 10)) continue; seen.add(q.prompt); out.push(q); }
  return R.shuffle(out).map(q => ({ ...q, prompt: `${q.prompt} = ?` }));
}
const add = (R, lo, hi, carry) => { for (;;) { const a = R.R(lo, hi), b = R.R(lo, hi); const has = digits(a).some((d, i) => d + (digits(b)[i] || 0) > 9); if (has === carry && a + b < hi * 1.9) return { skill: 'addition', prompt: `${fmt(a)} + ${fmt(b)} = ?`, answer: String(a + b), explain: addSteps(a, b), check: { type: 'add', a, b } }; } };
const sub = (R, lo, hi, exchange, zero) => { for (;;) { let a = R.R(lo, hi); if (zero) { const p = 10 ** (String(a).length - 1); a = Math.floor(a / p) * p + R.R(1, 9); } const b = R.R(Math.floor(lo / 2), a - 11); const has = digits(a).some((d, i) => d < (digits(b)[i] || 0)); if (b > 9 && has === exchange) return { skill: 'subtraction', prompt: `${fmt(a)} ${MINUS} ${fmt(b)} = ?`, answer: String(a - b), explain: subSteps(a, b), check: { type: 'sub', a, b } }; } };
function missing(R, big) {
  const total = big ? R.R(3, 9) * 1000 : R.R(4, 9) * 100, part = big ? R.R(1100, total - 600) : R.R(120, total - 60);
  return R.r() < .5 ? { skill: 'missing-number', prompt: `___ + ${fmt(part)} = ${fmt(total)}`, answer: String(total - part), explain: `Use the inverse: ${fmt(total)} ${MINUS} ${fmt(part)} = ${fmt(total - part)}. Check: ${fmt(total - part)} + ${fmt(part)} = ${fmt(total)}.` }
    : { skill: 'missing-number', prompt: `${fmt(total)} ${MINUS} ___ = ${fmt(total - part)}`, answer: String(part), explain: `The missing number is the difference between ${fmt(total)} and ${fmt(total - part)}: ${fmt(total)} ${MINUS} ${fmt(total - part)} = ${fmt(part)}.` };
}
function placeValue(R, year, kinds) {
  const t = R.pick(kinds);
  if (t === '10more' || t === '100more' || t === '1000more') { const k = { '10more': 10, '100more': 100, '1000more': 1000 }[t]; const n = year === 4 ? R.R(300, 990) : R.R(4100, 8990); const fix = t === '100more' ? n - (n % 1000) + 900 + R.R(10, 99) : t === '10more' ? n - (n % 100) + 90 + R.R(1, 9) : n;
    return { skill: 'place-value', prompt: `What is ${fmt(k)} more than ${fmt(fix)}?`, answer: String(fix + k), explain: `Add 1 to the ${PLACES[String(k).length - 1]} digit${t === '1000more' ? '' : ' (if it is a 9, it becomes 0 and the next digit goes up by 1)'}: ${fmt(fix)} + ${fmt(k)} = ${fmt(fix + k)}.`, check: { type: 'pv', ans: fix + k } }; }
  if (t === 'div10') { const n = R.R(12, 98) * 10; return { skill: 'place-value', prompt: `${fmt(n)} ÷ 10 = ?`, answer: String(n / 10), explain: `Dividing by 10 moves every digit one place to the right: ${fmt(n)} ÷ 10 = ${fmt(n / 10)}.`, check: { type: 'pv', ans: n / 10 } }; }
  const k = t === 'x10' ? 10 : 100, n = year === 4 ? R.R(13, 89) : R.R(105, 999);
  return { skill: 'place-value', prompt: `${fmt(n)} × ${k} = ?`, answer: String(n * k), explain: `Multiplying by ${k} moves every digit ${k === 10 ? 'one place' : 'two places'} to the left, with ${k === 10 ? 'a zero' : 'zeros'} as place holder${k === 10 ? '' : 's'}: ${fmt(n)} × ${k} = ${fmt(n * k)}.`, check: { type: 'pv', ans: n * k } };
}
const mul = (R, lo, hi, ms) => { const a = R.R(lo, hi), m = R.pick(ms); return { skill: 'multiplication', prompt: `${fmt(a)} × ${m} = ?`, answer: String(a * m), explain: mulSteps(a, m), check: { type: 'mul', a, m } }; };
const div = (R, ds, qlo, qhi, rem) => { const d = R.pick(ds), q = R.R(qlo, qhi), r = rem ? R.R(1, d - 1) : 0, n = d * q + r;
  return { skill: 'division', prompt: `${fmt(n)} ÷ ${d} = ?${rem ? ' (give any remainder as r)' : ''}`, answer: rem ? `${q} r ${r}` : String(q), explain: divSteps(n, d), check: { type: 'div', q, r } }; };
function problem(R, year, kind) {
  const names = ['Ava', 'Noah', 'Isla', 'Arjun', 'Freya', 'Kofi', 'Mei', 'Oscar', 'Layla', 'Sami'], n = R.pick(names);
  const P = {
    groups: () => { const b = R.R(year === 4 ? 4 : 6, year === 4 ? 9 : 12), e = R.pick(year === 4 ? [3, 4, 5, 8] : [6, 7, 8, 9]); return [`There are ${b} boxes with ${e} pencils in each box. How many pencils are there altogether?`, b * e, `This is equal groups, so multiply: ${b} × ${e} = ${b * e} pencils.`]; },
    share: () => { const k = R.pick(year === 4 ? [3, 4, 5] : [4, 6, 7, 8]), each = R.R(year === 4 ? 6 : 12, year === 4 ? 12 : 25); return [`${n} shares ${k * each} stickers equally between ${k} friends. How many stickers does each friend get?`, each, `Sharing equally means dividing: ${k * each} ÷ ${k} = ${each}.`]; },
    more: () => { const a = R.R(year === 4 ? 120 : 1200, year === 4 ? 480 : 4800), b = a + R.R(year === 4 ? 35 : 350, year === 4 ? 260 : 2600); return [`A school raised £${fmt(a)} in the autumn and £${fmt(b)} in the spring. How much more did it raise in the spring?`, b - a, `“How much more” means find the difference: ${fmt(b)} ${MINUS} ${fmt(a)} = ${fmt(b - a)}, so £${fmt(b - a)}.`]; },
    total: () => { const a = R.R(year === 4 ? 145 : 1450, year === 4 ? 380 : 3800), b = R.R(year === 4 ? 145 : 1450, year === 4 ? 380 : 3800); return [`${n} walked ${fmt(a)} metres on Saturday and ${fmt(b)} metres on Sunday. How far did ${n} walk altogether?`, a + b, `“Altogether” means add: ${fmt(a)} + ${fmt(b)} = ${fmt(a + b)} metres.`]; },
    twostep: () => { const c = R.R(3, 6), p = R.pick([25, 35, 45, 55, 65]), paid = Math.ceil(c * p / 100) * 100 + (R.r() < .5 ? 0 : 100); return [`${n} buys ${c} pens costing ${p}p each and pays with £${paid / 100}. How much change does ${n} get, in pence?`, paid - c * p, `First find the cost: ${c} × ${p}p = ${c * p}p. £${paid / 100} is ${paid}p, so the change is ${paid}p ${MINUS} ${c * p}p = ${paid - c * p}p.`]; },
    buses: () => { const per = R.pick([5, 6, 8]), kids = per * R.R(5, 9) + R.R(1, per - 1); return [`${kids} children are going on a trip. Each minibus holds ${per} children. How many minibuses are needed?`, Math.ceil(kids / per), `${kids} ÷ ${per} = ${Math.floor(kids / per)} r ${kids % per}. The ${kids % per} children left over still need a bus, so round up to ${Math.ceil(kids / per)} minibuses.`]; },
  };
  const [prompt, ans, explain] = P[kind]();
  return { skill: 'problems', prompt, answer: String(ans), explain };
}
/* ---------- challenge questions (version 2) ----------
 * Each written section ends with harder questions that test understanding, not just recall: missing digits, working
 * backwards, using one fact to find another, and multi-step problems. They are marked "challenge", and the report checks
 * them separately, so a skill is only called a strength when the deeper questions were right too. */
const CH = q => ({ ...q, challenge: true });
function addDigit(R, lo, hi) {
  for (;;) { const a = R.R(lo, hi), b = R.R(lo, hi), A = digits(a), B = digits(b);
    if (!A.some((d, i) => d + (B[i] || 0) > 9)) continue;
    const s = String(a).split(''), pos = s.length - 1 - R.R(0, s.length - 2), ans = s[pos]; s[pos] = '□';
    return CH({ skill: 'addition', prompt: `Find the missing digit: ${s.join('')} + ${b} = ${a + b}`, answer: ans, explain: `Work backwards with the inverse: ${fmt(a + b)} ${MINUS} ${fmt(b)} = ${fmt(a)}, so the missing digit is ${ans}.` }); }
}
const inverseQ = (R, lo, hi) => { const b = R.R(lo, hi), c = R.R(lo, hi); return CH({ skill: 'missing-number', prompt: `I think of a number. I take away ${fmt(b)} and the answer is ${fmt(c)}. What was my number?`, answer: String(b + c), explain: `Undo taking away by adding: ${fmt(c)} + ${fmt(b)} = ${fmt(b + c)}. Check: ${fmt(b + c)} ${MINUS} ${fmt(b)} = ${fmt(c)}.` }); };
function checkSub(R, lo, hi) {
  for (;;) { const a = R.R(lo, hi), b = R.R(Math.floor(lo / 3), Math.floor(a * .7)), c = a - b; if (b === c || b < 10) continue;
    return CH(choice(R, 'subtraction', `${fmt(a)} ${MINUS} ${fmt(b)} = ${fmt(c)}. Which calculation would check this answer?`, `${fmt(c)} + ${fmt(b)}`, [`${fmt(a)} + ${fmt(b)}`, `${fmt(c)} ${MINUS} ${fmt(b)}`, `${fmt(a)} + ${fmt(c)}`], `Subtraction is undone by addition: the answer plus the number taken away gives the starting number, so ${fmt(c)} + ${fmt(b)} should make ${fmt(a)}.`)); }
}
function derivedMul(R, year, kind) {
  if (year === 3) { const k = R.R(3, 9); return CH({ skill: 'multiplication', prompt: `5 × ${k} = ${5 * k}. Use this to work out 10 × ${k}.`, answer: String(10 * k), explain: `10 is double 5, so 10 × ${k} is double ${5 * k}: ${10 * k}.` }); }
  if (year === 4) { const a = R.R(13, 29); return CH({ skill: 'multiplication', prompt: `${a} × 4 = ${a * 4}. Use this to work out ${a} × 8.`, answer: String(a * 8), explain: `8 is double 4, so ${a} × 8 is double ${a * 4}: ${a * 8}.` }); }
  const a = R.R(23, 89), m = R.pick([3, 4, 6, 7, 8]);
  return kind === 'ten' ? CH({ skill: 'multiplication', prompt: `${a} × ${m} = ${a * m}. What is ${a} × ${m * 10}?`, answer: String(a * m * 10), explain: `${m * 10} is 10 times ${m}, so the answer is 10 times ${a * m}: ${fmt(a * m * 10)}.` })
    : CH({ skill: 'multiplication', prompt: `${a} × ${m} = ${a * m}. What is ${a} × ${m + 1}?`, answer: String(a * (m + 1)), explain: `${a} × ${m + 1} is one more lot of ${a}: ${a * m} + ${a} = ${a * (m + 1)}.` });
}
function divCh(R, year, kind) {
  if (year === 3) { const k = R.R(3, 9); return CH({ skill: 'division', prompt: `How many 5p coins make ${5 * k}p?`, answer: String(k), explain: `Count in 5s, or divide: ${5 * k} ÷ 5 = ${k}.` }); }
  if (kind === 'missing') { const d = R.pick([3, 4, 6, 7, 8]), q = R.R(4, 12); return CH({ skill: 'division', prompt: `${d * q} ÷ ___ = ${q}`, answer: String(d), explain: `Use the times tables backwards: ${q} × ${d} = ${d * q}, so ${d * q} ÷ ${d} = ${q}.` }); }
  if (kind === 'boxes') { const d = R.pick([6, 8, 12]), n = d * R.R(7, 15) + R.R(1, d - 1), q = Math.floor(n / d); return CH({ skill: 'division', prompt: `${n} eggs are packed into boxes of ${d}. How many boxes can be filled completely?`, answer: String(q), explain: `${n} ÷ ${d} = ${q} r ${n % d}. Only full boxes count, so the ${n % d} left over are not enough for another box: ${q} boxes.` }); }
  const d = R.pick([3, 4, 6, 7]), q = R.R(12, 28); return CH({ skill: 'division', prompt: `${d * q} ÷ ${d} = ${q}. What is ${fmt(d * q * 10)} ÷ ${d}?`, answer: String(q * 10), explain: `The number being divided is 10 times bigger, so the answer is 10 times bigger: ${q} × 10 = ${q * 10}.` });
}
function pvCh(R, year) {
  if (year === 3) { const tn = R.R(2, 6), o = R.R(11, 19); return CH({ skill: 'place-value', prompt: `What number is ${tn} tens and ${o} ones?`, answer: String(tn * 10 + o), explain: `${o} ones is 1 ten and ${o - 10} ones, so it is ${tn + 1} tens and ${o - 10} ones altogether: ${tn * 10 + o}.` }); }
  if (year === 4) { for (;;) { const n = R.R(1200, 9899), s = String(n), i = R.R(0, 2), d = s[i]; if (d === '0' || s.indexOf(d) !== s.lastIndexOf(d)) continue; const val = +d * 10 ** (3 - i);
    return CH({ skill: 'place-value', prompt: `What is the value of the digit ${d} in ${fmt(n)}?`, answer: String(val), explain: `The ${d} is in the ${PLACES[3 - i]} column, so it is worth ${fmt(val)}.` }); } }
  for (;;) { const n = R.R(12100, 98400); if (n % 1000 === 500) continue; const r = Math.round(n / 1000) * 1000, h = +String(n).at(-3);
    return CH({ skill: 'place-value', prompt: `Round ${fmt(n)} to the nearest thousand.`, answer: String(r), explain: `Look at the hundreds digit, ${h}. It is ${h >= 5 ? '5 or more, so round up' : 'less than 5, so round down'}: ${fmt(n)} rounds to ${fmt(r)}.` }); }
}
function probCh(R, year) {
  const n = R.pick(['Ava', 'Noah', 'Isla', 'Arjun', 'Freya', 'Kofi', 'Mei', 'Oscar']);
  if (year === 3) { const p = R.R(6, 14); return CH({ skill: 'problems', prompt: `${n} has 50p and buys 2 apples that cost ${p}p each. How much money is left, in pence?`, answer: String(50 - 2 * p), explain: `Two steps. First the cost: 2 × ${p}p = ${2 * p}p. Then the change: 50p ${MINUS} ${2 * p}p = ${50 - 2 * p}p.` }); }
  if (year === 4) { const k = R.R(3, 6), e = R.pick([4, 6, 8]), x = R.R(3, 9); return CH({ skill: 'problems', prompt: `There are ${k} packs of ${e} cakes. ${x} cakes are eaten. How many cakes are left?`, answer: String(k * e - x), explain: `Two steps. First the total: ${k} × ${e} = ${k * e} cakes. Then take away the ones eaten: ${k * e} ${MINUS} ${x} = ${k * e - x}.` }); }
  const A = R.pick([8, 9, 12]), C = R.pick([4, 5, 6]), cost = 2 * A + 3 * C, paid = cost < 50 ? 50 : 100;
  return CH({ skill: 'problems', prompt: `Adult tickets cost £${A} and child tickets cost £${C}. Two adults and three children go to the zoo. How much change do they get from £${paid}, in pounds?`, answer: String(paid - cost), explain: `Three steps. Adults: 2 × £${A} = £${2 * A}. Children: 3 × £${C} = £${3 * C}. Total £${cost}, so the change is £${paid} ${MINUS} £${cost} = £${paid - cost}.` });
}
function bondsCh(R) {
  for (;;) { const a = R.R(4, 9), b = R.R(4, 9), c = R.R(2, 9), x = a + b - c; if (x < 1 || c === a || c === b) continue;
    return CH({ skill: 'number-bonds', prompt: `${a} + ${b} = ${c} + ___`, answer: String(x), explain: `Both sides of = must be worth the same. ${a} + ${b} = ${a + b}, and ${c} + ${x} = ${a + b}, so the missing number is ${x}.` }); }
}
/* Year 3 (start of the year, so the end of the Year 2 curriculum): number bonds to 20, 2-digit adding and taking away, 2, 5 and 10 times tables. */
function bonds(R, n) {
  const seen = new Set(), out = [];
  while (out.length < n) {
    const t = R.pick(['add', 'add', 'to10', 'to20', 'sub']); let q;
    if (t === 'add') { const a = R.R(3, 9), b = R.R(11 - a > 2 ? 11 - a : 2, 9); q = { prompt: `${a} + ${b} = ?`, answer: String(a + b), explain: `${a} + ${b} = ${a + b}. Count on from the bigger number, or make 10 first.` }; }
    else if (t === 'to10') { const a = R.R(1, 9); q = { prompt: `${a} + ___ = 10`, answer: String(10 - a), explain: `${a} and ${10 - a} make 10.` }; }
    else if (t === 'to20') { const a = R.R(11, 19); q = { prompt: `${a} + ___ = 20`, answer: String(20 - a), explain: `${a} + ${20 - a} = 20. Think of the bond to 10: ${a - 10} + ${20 - a} = 10.` }; }
    else { const a = R.R(11, 19), b = R.R(2, 9); q = { prompt: `${a} ${MINUS} ${b} = ?`, answer: String(a - b), explain: `${a} ${MINUS} ${b} = ${a - b}. Count back, or use the fact ${a - b} + ${b} = ${a}.` }; }
    if (seen.has(q.prompt)) continue; seen.add(q.prompt); out.push({ skill: 'number-bonds', ...q });
  }
  return out;
}
const addOnes = R => { const a = R.R(2, 8) * 10 + R.R(4, 9), b = R.R(10 - (a % 10), 9); return { skill: 'addition', prompt: `${a} + ${b} = ?`, answer: String(a + b), explain: addSteps(a, b), check: { type: 'add', a, b } }; };
const tenMoreLess = R => { const n = R.R(21, 89), more = R.r() < .5; return { skill: 'place-value', prompt: `What is 10 ${more ? 'more' : 'less'} than ${n}?`, answer: String(more ? n + 10 : n - 10), explain: `10 ${more ? 'more' : 'less'} changes the tens digit by 1 and leaves the ones alone: ${n} ${more ? '+' : MINUS} 10 = ${more ? n + 10 : n - 10}.` }; };
function missingSmall(R) { const total = R.R(5, 9) * 10, part = R.R(12, total - 8);
  return R.r() < .5 ? { skill: 'missing-number', prompt: `___ + ${part} = ${total}`, answer: String(total - part), explain: `Use the inverse: ${total} ${MINUS} ${part} = ${total - part}. Check: ${total - part} + ${part} = ${total}.` }
    : { skill: 'missing-number', prompt: `${total} ${MINUS} ___ = ${total - part}`, answer: String(part), explain: `The missing number is the difference between ${total} and ${total - part}: ${total} ${MINUS} ${total - part} = ${part}.` }; }
function problem3(R, kind) {
  const n = R.pick(['Ava', 'Noah', 'Isla', 'Arjun', 'Freya', 'Kofi', 'Mei', 'Oscar']);
  const P = {
    groups: () => { const b = R.R(3, 6), e = R.pick([2, 5, 10]); return [`There are ${b} plates with ${e} biscuits on each plate. How many biscuits are there altogether?`, b * e, `Equal groups, so multiply: ${b} × ${e} = ${b * e} biscuits. You could also count in ${e}s.`]; },
    share: () => { const k = R.pick([2, 5, 10]), each = R.R(2, 6); return [`${n} shares ${k * each} sweets equally between ${k} friends. How many sweets does each friend get?`, each, `Sharing equally means dividing: ${k * each} ÷ ${k} = ${each}.`]; },
    half: () => { const h = R.R(3, 12) * 2; return [`${n} has ${h} stickers and gives half of them away. How many stickers does ${n} give away?`, h / 2, `Half means sharing into 2 equal groups: ${h} ÷ 2 = ${h / 2}.`]; },
    more: () => { const a = R.R(31, 58), b = a - R.R(12, 25); return [`${n} has ${a} marbles. Sam has ${b} marbles. How many more marbles does ${n} have than Sam?`, a - b, `“How many more” means find the difference: ${a} ${MINUS} ${b} = ${a - b}.`]; },
    coins: () => { const a = R.pick([10, 20, 50]), b = R.pick([5, 10, 20]), c = R.pick([1, 2, 5]); return [`${n} has a ${a}p coin, a ${b}p coin and a ${c}p coin. How much money is that altogether, in pence?`, a + b + c, `Add the biggest coin first: ${a}p + ${b}p = ${a + b}p, then + ${c}p = ${a + b + c}p.`]; },
  };
  const [prompt, ans, explain] = P[kind]();
  return { skill: 'problems', prompt, answer: String(ans), explain };
}
const PAPER = 'Use paper for working out if you like.';
function mathsSections(R, year, deep) {
  const X = (core, ch) => deep ? [...core, ...ch()] : core; // v2: add challenge questions at the end of a section
  if (year === 3) return [
    { key: 'facts', title: 'Times tables', kid: 'Lightning times tables', seconds: deep ? 110 : 90, note: 'The 2, 5 and 10 times tables. Answer as many as you can. If one is tricky, skip it and come back.', questions: facts(R, 3, deep ? 20 : 15, i => i < 4 ? 'div' : 'mul') },
    { key: 'bonds', title: 'Number bonds', kid: 'Speedy sums', seconds: deep ? 105 : 75, note: 'Adding and taking away within 20. Answer as many as you can.', questions: X(bonds(R, deep ? 12 : 10), () => [bondsCh(R)]) },
    { key: 'add', title: 'Addition', kid: 'Adding up', seconds: deep ? 240 : 180, note: PAPER, questions: X(R.shuffle([add(R, 12, 48, false), add(R, 15, 48, true), addOnes(R), tenMoreLess(R), ...(deep ? [add(R, 21, 59, true)] : [])]), () => [addDigit(R, 15, 48)]) },
    { key: 'sub', title: 'Subtraction', kid: 'Taking away', seconds: deep ? 240 : 180, note: PAPER, questions: X(R.shuffle([sub(R, 45, 99, false), sub(R, 42, 96, true), missingSmall(R), problem3(R, 'more'), ...(deep ? [sub(R, 52, 98, true)] : [])]), () => [inverseQ(R, 12, 45)]) },
    { key: 'groups', title: 'Groups, sharing and money', kid: 'Maths detective', seconds: deep ? 360 : 210, note: 'Read each one carefully. You can draw a picture to help.', questions: X(R.shuffle(['groups', 'share', 'half', 'coins'].map(k => problem3(R, k))), () => [derivedMul(R, 3), divCh(R, 3), pvCh(R, 3), probCh(R, 3)]) },
  ];
  if (year === 4) return [
    { key: 'facts', title: 'Times tables', kid: 'Lightning times tables', seconds: deep ? 105 : 90, note: 'Answer as many as you can, as quickly as you can. If one is tricky, skip it and come back.', questions: facts(R, 4, deep ? 24 : 20, i => i < 6 ? 'div' : 'mul') },
    { key: 'add', title: 'Addition', kid: 'Adding up', seconds: deep ? 300 : 210, note: PAPER, questions: X(R.shuffle([add(R, 120, 480, false), add(R, 150, 690, true), add(R, 250, 790, true), placeValue(R, 4, ['10more', '100more']), ...(deep ? [add(R, 1200, 4800, true)] : [])]), () => [addDigit(R, 150, 690), pvCh(R, 4)]) },
    { key: 'sub', title: 'Subtraction', kid: 'Taking away', seconds: deep ? 300 : 210, note: PAPER, questions: X(R.shuffle([sub(R, 450, 990, false), sub(R, 420, 960, true), sub(R, 401, 908, true, true), missing(R, false)]), () => [checkSub(R, 420, 960), inverseQ(R, 120, 480)]) },
    { key: 'mul', title: 'Multiplication', kid: 'Times it', seconds: deep ? 300 : 210, note: PAPER, questions: X([mul(R, 13, 29, [2, 3, 4, 5]), mul(R, 24, 49, [3, 4, 8]), placeValue(R, 4, ['x10', 'x100']), problem(R, 4, 'groups'), ...(deep ? [mul(R, 112, 249, [3, 4])] : [])], () => [derivedMul(R, 4), probCh(R, 4)]) },
    { key: 'div', title: 'Division', kid: 'Share it', seconds: deep ? 300 : 210, note: PAPER, questions: X([div(R, [2, 3, 4, 5], 12, 19, false), div(R, [3, 4], 11, 24, false), div(R, [5, 10, 4], 6, 9, true), problem(R, 4, 'share')], () => [divCh(R, 4, 'missing'), CH(problem(R, 4, 'twostep'))]) },
  ];
  return [
    { key: 'facts', title: 'Times tables', kid: 'Lightning times tables', seconds: 75, note: 'Answer as many as you can, as quickly as you can. If one is tricky, skip it and come back.', questions: facts(R, 5, 20, 'mul') },
    { key: 'divfacts', title: 'Division facts', kid: 'Lightning division', seconds: 45, note: 'Use your times tables backwards. Skip any you are stuck on.', questions: facts(R, 5, 10, 'div') },
    { key: 'add', title: 'Addition', kid: 'Adding up', seconds: deep ? 270 : 210, note: PAPER, questions: X(R.shuffle([add(R, 1200, 4800, true), add(R, 2400, 4900, true), add(R, 120, 480, true), missing(R, true), placeValue(R, 5, ['1000more'])]), () => [addDigit(R, 1200, 4800)]) },
    { key: 'sub', title: 'Subtraction', kid: 'Taking away', seconds: deep ? 270 : 210, note: PAPER, questions: X(R.shuffle([sub(R, 4100, 9800, true), sub(R, 4001, 9008, true, true), sub(R, 3000, 7000, false), sub(R, 1100, 2900, true), missing(R, true)]), () => [checkSub(R, 4100, 9800)]) },
    { key: 'mul', title: 'Multiplication', kid: 'Times it', seconds: deep ? 360 : 270, note: PAPER, questions: X([mul(R, 24, 89, [3, 4, 6]), mul(R, 112, 389, [6, 7, 8, 9]), mul(R, 205, 699, [4, 5, 7]), placeValue(R, 5, ['x10', 'x100']), mul(R, 6, 9, [25])], () => [derivedMul(R, 5, 'ten'), derivedMul(R, 5, 'plus')]) },
    { key: 'div', title: 'Division', kid: 'Share it', seconds: deep ? 360 : 270, note: PAPER, questions: X([placeValue(R, 5, ['div10']), div(R, [3, 4, 6], 24, 89, false), div(R, [5, 7, 8, 9], 31, 112, false), div(R, [6, 7, 8], 12, 39, true), div(R, [4, 6, 9], 14, 26, true)], () => [divCh(R, 5, 'boxes'), divCh(R, 5, 'scaled')]) },
    { key: 'problems', title: 'Problem solving', kid: 'Maths detective', seconds: deep ? 510 : 390, note: 'Read each one carefully. What is the question asking you to do?', questions: X(R.shuffle(['groups', 'share', 'more', 'total', 'twostep', 'buses'].map(k => problem(R, 5, k))), () => [probCh(R, 5), pvCh(R, 5)]) },
  ];
}

/* ---------- English question makers ---------- */
function choice(R, skill, prompt, answer, wrong, explain, extra = {}) { return { skill, kind: 'choice', prompt, answer, choices: R.shuffle([answer, ...wrong.slice(0, 3)]), explain, ...extra }; }
function readingSection(R, year, deep) {
  const p = R.pick(PASSAGES[year]); const bySkill = s => R.shuffle(p.qs.filter(q => q[0] === s));
  if (deep) return { passage: { title: p.title, kind: p.kind, text: p.text, key: p.key }, questions: p.qs.map(([skill, q, a, w, ex]) => choice(R, skill, q, a, w, ex)) }; // v2: every question on the passage
  // two finding-information, one word meaning, two inference and one about the whole text, in passage order
  const chosen = [...bySkill('retrieval').slice(0, 2), ...bySkill('vocab-context').slice(0, 1), ...bySkill('inference').slice(0, 2), ...bySkill('structure').slice(0, 1)].sort((a, b) => p.qs.indexOf(a) - p.qs.indexOf(b));
  return { passage: { title: p.title, kind: p.kind, text: p.text, key: p.key }, questions: chosen.map(([skill, q, a, w, ex]) => choice(R, skill, q, a, w, ex)) };
}
function vocabSection(R, year, deep) {
  const pool = WORDS.filter(w => year <= 4 ? w.band === 'y34' : (w.band === 'y5' || (w.band === 'y34' && R.r() < .4)));
  const others = (w, f) => R.shuffle(pool.filter(o => o.word !== w.word && !similar(w, o))).map(f).filter((x, i, a) => x && a.indexOf(x) === i && !w.syn.includes(x) && x !== w.ant);
  const inSentence = w => new RegExp(`\\b${w.word}\\b`, 'i').test(w.ex);
  const [w1, w2] = R.sample(pool.filter(w => w.syn.length && w.ant), 2);
  const w3 = R.pick(pool.filter(w => w !== w1 && w !== w2)), w4 = R.pick(pool.filter(w => inSentence(w) && ![w1, w2, w3].includes(w)));
  return [
    choice(R, 'vocabulary', `Which word means the same, or nearly the same, as “${w1.word}”?`, w1.syn[0], others(w1, o => o.syn[0]), `“${w1.word}” means ${w1.def}, so “${w1.syn[0]}” is closest.`),
    choice(R, 'vocabulary', `Which word means the opposite of “${w2.word}”?`, w2.ant, others(w2, o => o.ant).filter(x => !w2.syn.includes(x)), `“${w2.word}” means ${w2.def}; the opposite is “${w2.ant}”.`),
    choice(R, 'vocabulary', `What does “${w3.word}” mean?`, w3.def, others(w3, o => o.def), `For example: “${w3.ex}”`),
    choice(R, 'vocabulary', `Which word best completes the sentence?\n“${w4.ex.replace(new RegExp(`\\b${w4.word}\\b`, 'i'), '______')}”`, w4.word, others(w4, o => o.word).filter(x => !new RegExp(`\\b${x}\\b`, 'i').test(w4.ex)), `“${w4.word}” means ${w4.def}, which fits the sentence.`),
    ...(deep ? vocabDeep(R, pool, others, [w1, w2, w3, w4]) : []),
  ];
}
/* v2 vocabulary: one more synonym, then two challenge questions (odd one out, and an analogy where a synonym is the trap). */
function vocabDeep(R, pool, others, used) {
  const free = w => !used.includes(w); const take = w => { used.push(w); return w; };
  const w5 = take(R.pick(pool.filter(w => free(w) && w.syn.length)));
  const w6 = take(R.pick(pool.filter(w => free(w) && w.syn.length >= 2)));
  const odd = R.pick(pool.filter(o => o !== w6 && !similar(w6, o) && !w6.syn.includes(o.word) && o.word !== w6.ant && !o.syn.some(s => w6.syn.includes(s))));
  const w7 = take(R.pick(pool.filter(w => free(w) && w.syn.length && w.ant)));
  const [x, y] = R.pick([['hot', 'cold'], ['early', 'late'], ['full', 'empty'], ['quiet', 'loud']]);
  return [
    choice(R, 'vocabulary', `Which word means the same, or nearly the same, as “${w5.word}”?`, w5.syn[0], others(w5, o => o.syn[0]), `“${w5.word}” means ${w5.def}, so “${w5.syn[0]}” is closest.`),
    CH(choice(R, 'vocabulary', 'Which word is the odd one out? Three of them mean nearly the same.', odd.word, [w6.word, w6.syn[0], w6.syn[1]], `“${w6.word}”, “${w6.syn[0]}” and “${w6.syn[1]}” all mean ${w6.def}. “${odd.word}” means ${odd.def}.`)),
    CH(choice(R, 'vocabulary', `“${x}” is to “${y}” as “${w7.word}” is to…`, w7.ant, [w7.syn[0], ...others(w7, o => o.ant).filter(a => a !== w7.syn[0]).slice(0, 2)], `“${x}” and “${y}” are opposites, so the answer is the opposite of “${w7.word}”: “${w7.ant}”. “${w7.syn[0]}” means nearly the same as “${w7.word}”, which is the trap.`)),
  ];
}
function spellingSection(R, year, deep) {
  const S = SPELLING[year]; const pick = (list, skill, n) => R.sample(list, n).map(([word, sentence]) => ({ skill, kind: 'spell', prompt: 'Listen, then type the word you hear.', answer: word, say: `${word}. ${sentence} ${word}.`, sentence: sentence.replace(new RegExp(`\\b${word}\\b`, 'i'), '______'), explain: `“${word}”, as in: ${sentence}` }));
  let hom = pick(S.homophones, 'homophones', 1); // only one of each pair, so the sentence decides the spelling
  const main = R.shuffle([...pick(S.common, 'spelling-common', 3), ...pick(S.affixes, 'spelling-affixes', 1), ...hom]);
  if (!deep) return main;
  // v2: one more word at this level, then two challenge words (next year's list; for Year 5, harder suffix words)
  const used = new Set(main.map(q => q.answer)); const fresh = l => l.filter(([w]) => !used.has(w));
  const extra = pick(fresh(S.common), 'spelling-common', 1); extra.forEach(q => used.add(q.answer));
  const hard = year < 5 ? pick(fresh(SPELLING[year + 1].common), 'spelling-common', 2) : pick(fresh(S.affixes), 'spelling-affixes', 2);
  return [...main, ...extra, ...hard.map(CH)];
}
const lowerFirst = s => s[0].toLowerCase() + s.slice(1);
function grammarMakers(R) {
  return {
    capitals: () => { const s = R.pick(CAPITALS); const words = s.split(' '); const props = words.map((w, i) => i > 0 && /^[A-Z]/.test(w) ? i : -1).filter(i => i > 0); const pi = R.pick(props);
      const wrong = [lowerFirst(s), words.map((w, i) => i === pi ? lowerFirst(w) : w).join(' '), s.replace(/\.$/, ''), words.map((w, i) => i === words.length - 1 && !/^[A-Z]/.test(w) ? w[0].toUpperCase() + w.slice(1) : w).join(' ')].filter(x => x !== s);
      return choice(R, 'capitals', 'Which sentence is punctuated correctly?', s, R.shuffle(wrong.filter((x, i, a) => a.indexOf(x) === i)), `It needs a capital letter at the start, capitals for names of people, places, days and months, and a full stop at the end: ${s}`); },
    contraction: () => { const [long, short] = R.pick(CONTRACTIONS); const letters = short.replace('’', ''); const at = short.indexOf('’');
      const wrong = [letters, ...[...Array(letters.length + 1).keys()].filter(i => i !== at && i > 0).map(i => letters.slice(0, i) + '’' + letters.slice(i)), long.includes(' ') ? long.replace(' ', '’') : long.slice(0, 3) + '’' + long.slice(3)].filter((x, i, a) => x !== short && a.indexOf(x) === i);
      return choice(R, 'apostrophes', `Which is the correct short form of “${long}”?`, short, R.shuffle(wrong), `The apostrophe goes where letters have been left out: ${long} → ${short}.`); },
    possession: (plural, always) => () => { const [one, many, thing] = R.pick(OWNERS); const pl = plural && (always || R.r() < .6);
      const right = pl ? `the ${many}’ ${thing}` : `the ${one}’s ${thing}`;
      const wrong = pl ? [`the ${many}’s ${thing}`, `the ${many} ${thing}`, `the ${one}’s ${thing}s`] : [`the ${one}s ${thing}`, `the ${one}s’ ${thing}`, `the ${one}’ ${thing}`];
      return choice(R, 'apostrophes', `Which shows the ${thing} belonging to ${pl ? `more than one ${one}` : `one ${one}`}?`, right, wrong, pl ? `For a plural owner ending in s, put the apostrophe after the s: the ${many}’ ${thing}.` : `For one owner, add ’s: the ${one}’s ${thing}.`); },
    tense: () => { const [base, past, s, ing, frame] = R.pick(VERBS);
      return choice(R, 'tense', `Choose the word that completes the sentence.\n${frame}`, past, [base, s, ing], `The sentence is about the past (${frame.split(',')[0].toLowerCase()}), so it needs the past tense: ${past}.`); },
    tenseConsistent: () => { const [ok, bad] = R.pick(TENSE_PAIRS); const others = R.sample(TENSE_PAIRS.filter(p => p[0] !== ok), 2).map(p => p[1]);
      return choice(R, 'tense', 'Which sentence keeps to the same tense all the way through?', ok, [bad, ...others], `In “${ok}” both verbs are in the same tense. The others mix past and present.`); },
    wordClass: () => { const [sent, tags] = R.pick(WORD_CLASS); const cls = R.pick(['adjective', 'noun', 'verb', 'adverb']);
      const hint = { adjective: 'describes a noun', noun: 'names a person, place or thing', verb: 'is an action or doing word', adverb: 'tells you how, when or where the action happens' }[cls];
      const art = /^[aeiou]/.test(cls) ? 'an' : 'a';
      return choice(R, 'word-classes', `Which word in this sentence is ${art} ${cls}?\n${sent}`, tags[cls], Object.entries(tags).filter(([k]) => k !== cls).map(([, w]) => w), `${art === 'an' ? 'An' : 'A'} ${cls} ${hint}: “${tags[cls]}”.`); },
    conjunction: () => { const [s, a, w] = R.pick(CONJUNCTIONS); return choice(R, 'sentence-grammar', `Which joining word fits best?\n${s}`, a, w, `“${s.replace('___', a)}” makes sense: “${a}” links the two ideas correctly.`); },
    aan: () => { const ok = R.pick(A_AN); const others = R.sample(A_AN.filter(x => x !== ok), 3);
      const sen = ([n, an], right) => `I saw ${(right ? an : !an) ? 'an' : 'a'} ${n}.`;
      return choice(R, 'sentence-grammar', 'Which sentence uses “a” or “an” correctly?', sen(ok, true), others.map(o => sen(o, false)), `Use “an” before a vowel sound and “a” before a consonant sound: ${sen(ok, true)}`); },
    speech: () => { const [said, tag] = R.pick(SPEECH); const q = /^(Where|Can)/.test(said) ? '?' : said === 'That was amazing' ? '!' : ',';
      const right = `“${said}${q}” ${tag}.`;
      const wrong = [`${said}${q}” ${tag}.`, `“${said}” ${tag}.`, `“${said}${q} ${tag}.”`, `“${lowerFirst(said)}${q}” ${tag}.`];
      return choice(R, 'speech-punctuation', 'Which sentence uses speech marks correctly?', right, R.shuffle(wrong), `The spoken words go inside the speech marks, with a ${q === ',' ? 'comma' : q === '?' ? 'question mark' : 'exclamation mark'} before the closing marks: ${right}`); },
    its: () => { const [ok, bad] = R.pick(ITS); const others = R.sample(ITS.filter(p => p[0] !== ok), 2).map(p => p[1]);
      return choice(R, 'apostrophes', 'Which sentence uses “its” or “it’s” correctly?', ok, [bad, ...others], '“It’s” is short for “it is” or “it has”. “Its”, with no apostrophe, means belonging to it.'); },
    relative: () => { const [frame, ans] = R.pick(RELATIVE);
      return choice(R, 'sentence-grammar', `Which word completes the sentence?\n${frame}`, ans, ['who', 'which', 'where', 'whose'].filter(w => w !== ans), { who: '“Who” is for people.', which: '“Which” is for things.', where: '“Where” is for places.', whose: '“Whose” shows belonging.' }[ans] + ` “${frame.replace('___', ans)}”`); },
    fronted: () => { const [front, rest] = R.pick(FRONTED); const right = `${front}, ${rest}`; const words = `${front} ${rest}`.split(' '); const fl = front.split(' ').length;
      const wrong = R.shuffle([...Array(words.length - 1).keys()].filter(i => i + 1 !== fl).map(i => words.map((w, j) => j === i ? w + ',' : w).join(' '))).slice(0, 3);
      return choice(R, 'commas', 'Which sentence has the comma in the right place?', right, wrong, `“${front}” is an opening phrase (a fronted adverbial), so the comma goes straight after it.`); },
  };
}
const ITS = [['The cat licked its paw.', 'The cat licked it’s paw.'], ['It’s raining again today.', 'Its raining again today.'], ['The tree lost all its leaves.', 'The tree lost all it’s leaves.'],
  ['It’s time to go home.', 'Its time to go home.'], ['The school opened its new library.', 'The school opened it’s new library.'], ['I think it’s going to snow.', 'I think its going to snow.']];
const RELATIVE = [['The girl ___ won the race is my cousin.', 'who'], ['This is the house ___ I was born.', 'where'], ['The cake ___ Mum baked was delicious.', 'which'], ['That is the boy ___ bike was stolen.', 'whose'],
  ['The teacher ___ helped me is called Mr Shah.', 'who'], ['We visited the castle ___ the king once lived.', 'where'], ['Mia, ___ sister is a doctor, wants to be a vet.', 'whose'], ['The bus, ___ was late again, was packed.', 'which']];
function grammarSection(R, year, deep) {
  const G = grammarMakers(R);
  const list = year === 3 ? [G.capitals, G.contraction, G.possession(false), G.tense, G.conjunction, G.aan] : year === 4 ? [G.capitals, G.contraction, G.possession(false), G.tense, G.wordClass, R.pick([G.conjunction, G.aan])] : [G.fronted, R.pick([G.contraction, G.capitals]), G.possession(true), G.tenseConsistent, G.speech, G.wordClass];
  const main = R.shuffle(list.map(f => f()));
  if (!deep) return main;
  // v2: two challenge questions from the next stage of the grammar curriculum
  const more = year === 3 ? [G.wordClass, G.speech] : year === 4 ? [G.fronted, G.possession(true, true)] : [G.its, G.relative];
  return [...main, ...more.map(f => CH(f()))];
}
function englishSections(R, year, deep) {
  const rd = readingSection(R, year, deep);
  return [
    { key: 'reading', title: 'Reading', kid: 'Story explorer', seconds: (year === 3 ? 7 : year === 4 ? 8 : 9) * 60 + (deep ? 120 : 0), note: `Read “${rd.passage.title}” carefully, then answer the questions. You can look back at the text at any time.`, passage: rd.passage, questions: rd.questions },
    { key: 'vocab', title: 'Vocabulary', kid: 'Word power', seconds: (year === 4 ? 2 : 3) * 60 + (deep ? 120 : 0), note: 'Choose the best answer for each one.', questions: vocabSection(R, year, deep) },
    { key: 'spelling', title: 'Spelling', kid: 'Spelling bee', seconds: (deep ? 5 : 3) * 60, note: 'Listen to each word in a sentence, then type it. Press “Hear it again” as often as you like.', questions: spellingSection(R, year, deep) },
    { key: 'grammar', title: 'Grammar and punctuation', kid: 'Sentence fixer', seconds: (year === 3 ? 3 : 4) * 60 + (deep ? 120 : 0), note: 'Choose the best answer for each one.', questions: grammarSection(R, year, deep) },
  ];
}

/** What the studio cards show before a check is built: time and number of parts. */
export function overview(subject, year, standard) { const A = buildAssessment({ subject, year, seed: 'overview', standard }); return { seconds: A.seconds, parts: A.sections.length, questions: A.total, sections: A.sections.map(s => ({ title: s.title, seconds: s.seconds, count: s.questions.length })) }; }
/** Version 2 (December 2026) added more questions and challenge questions to the foundation check. A saved report keeps
 *  the version it was taken with (rec.v; none means 1), so it is rebuilt with exactly the same questions. */
export const CHECK_VERSION = 2;
/** A fresh assessment. Same seed and version → same questions (so a saved report can be rebuilt); new seed → new questions. */
export function buildAssessment({ subject, year, seed = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), standard, v = CHECK_VERSION }) {
  const sats = standard === 'sats';
  year = +year; if (!SUBJECTS[subject] || !(sats ? SATS_YEARS : YEARS).includes(year)) throw new Error('Unknown subject or year');
  const R = rng(sats ? (year === 6 ? `sats|${subject}|${seed}` : `sats|${subject}|${year}|${seed}`) : `${subject}|${year}|${seed}`);
  const sections = sats ? satsSections(R, subject, year, { grammarMakers, PASSAGES, SPELLING }) : (subject === 'maths' ? mathsSections : englishSections)(R, year, +v >= 2);
  let n = 0;
  for (const s of sections) s.questions = s.questions.map(q => ({ kind: 'number', ...q, id: `${s.key}-${++n}`, n, section: s.key }));
  return { subject, year, seed, sections, total: n, seconds: sections.reduce((t, s) => t + s.seconds, 0), ...(sats ? { standard: 'sats' } : +v >= 2 ? { v: 2 } : {}) };
}

/* ---------- marking ---------- */
export const normAnswer = s => String(s ?? '').toLowerCase().replace(/[‘’']/g, '’').replace(/remainder|rem\.?/g, 'r').replace(/[,\s£p]/g, '').replace(/\.$/, '').replace(/^0+(?=\d)/, '');
function errorTag(q, given) {
  const g = +normAnswer(given).replace(/r.*/, ''); const c = q.check; if (!c || Number.isNaN(g)) return null;
  if (c.type === 'add' && g === noCarry(c.a, c.b)) return 'carrying';
  if (c.type === 'sub' && g === smallFromLarge(c.a, c.b)) return 'exchange';
  if (c.type === 'pv' && [c.ans * 10, c.ans / 10, c.ans * 100, c.ans / 100].includes(g)) return 'place-value';
  if (c.type === 'fact' && (Math.abs(g - c.a * c.b) === c.a || Math.abs(g - c.a * c.b) === c.b)) return 'fact-slip';
  if (c.type === 'mul' && g !== c.a * c.m && Math.abs(g - c.a * c.m) % 10 === 0 && Math.abs(g - c.a * c.m) <= 90) return 'carrying';
  if (c.type === 'div' && c.r && g === c.q) return 'remainder';
  return null;
}
export function markQuestion(q, given) {
  if (given == null || String(given).trim() === '') return { status: 'blank' };
  const ok = q.num ? Math.abs(numValue(given) - numValue(q.answer)) < 1e-9 : q.kind === 'choice' ? given === q.answer : q.kind === 'spell' ? String(given).trim().toLowerCase() === q.answer.toLowerCase() : normAnswer(given) === normAnswer(q.answer);
  return ok ? { status: 'correct' } : { status: 'incorrect', tag: errorTag(q, given) };
}

/* ---------- age adjustment and bands ---------- */
// The check is the same for everyone in a year group, but a child born in August is almost a year younger than one born
// the September before. We add or take off a few percentage points by birth month. It is a rough guide, not a standardised score.
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ADJ = { 9: -3, 10: -3, 11: -2, 12: -2, 1: -1, 2: -1, 3: 1, 4: 1, 5: 2, 6: 2, 7: 3, 8: 3 };
export const ageAdjustment = month => ADJ[+month] || 0;
export const BANDS = [
  { key: 'secure', min: 88, name: 'Secure foundations', colour: 'good', text: 'Core skills look secure for this stage. Keep them sharp with short, regular practice and focus on careful checking, so easy marks are never dropped.' },
  { key: 'good', min: 75, name: 'Good foundations', colour: 'brand', text: 'A good base to build on. A few areas need tightening up, and short, targeted practice on those will make work quicker and more accurate.' },
  { key: 'building', min: 60, name: 'Building foundations', colour: 'warn', text: 'There is a base of knowledge, but some core skills are not yet secure. Make them a regular part of practice now, before moving on to harder 11+ material.' },
  { key: 'first', min: 0, name: 'Foundations first', colour: 'bad', text: 'Several core skills need attention. Strengthen them first: harder 11+ questions build directly on them. With steady practice, this can change a lot over a few months.' },
];
export const bandFor = pct => BANDS.find(b => pct >= b.min);

/* ---------- the report ---------- */
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
export function analyse({ assessment: A, responses = {}, timing = {}, birthMonth = null, adult = null }) {
  const marked = {}; const skills = {};
  for (const s of A.sections) for (const q of s.questions) {
    const m = markQuestion(q, responses[q.id]); marked[q.id] = { ...m, given: responses[q.id] ?? '' };
    const k = skills[q.skill] ||= { key: q.skill, total: 0, correct: 0, incorrect: 0, blank: 0, tags: {}, chTotal: 0, chCorrect: 0 };
    k.total++; k[m.status]++; if (m.tag) k.tags[m.tag] = (k.tags[m.tag] || 0) + 1;
    if (q.challenge) { k.chTotal++; if (m.status === 'correct') k.chCorrect++; }
  }
  const sections = A.sections.map(s => { const qs = s.questions.map(q => marked[q.id]); const c = qs.filter(m => m.status === 'correct').length, att = qs.filter(m => m.status !== 'blank').length; const t = timing[s.key] || {};
    return { key: s.key, title: s.title, total: qs.length, correct: c, attempted: att, blank: qs.length - att, pct: pct(c, qs.length), accuracy: pct(c, att), seconds: s.seconds, used: Math.min(s.seconds, Math.round(t.used ?? s.seconds)), timedOut: !!t.timedOut, ended: !!t.ended }; });
  const correct = sections.reduce((n, s) => n + s.correct, 0), raw = pct(correct, A.total);
  const sats = A.standard === 'sats'; const adj = birthMonth && !sats ? ageAdjustment(birthMonth) : 0, adjusted = Math.max(0, Math.min(100, raw + adj));
  const band = bandFor(adjusted);
  // a short check can't be exact: show a range either side (about one question's worth, at least 3 points)
  const spread = Math.max(3, Math.round(100 / A.total * 1.5)); const range = [Math.max(0, adjusted - spread), Math.min(100, adjusted + spread)];
  const secOf = key => sections.find(s => A.sections.find(x => x.key === s.key).questions.some(q => q.skill === key));
  const list = Object.values(skills).map(k => ({ ...k, ...SKILLS[k.key], pct: pct(k.correct, k.total), accuracy: pct(k.correct, k.total - k.blank), corePct: pct(k.correct - k.chCorrect, k.total - k.chTotal) }));
  // A skill is only a strength when the deeper (challenge) questions were mostly right as well, so easy questions alone can't make it look secure.
  const deepOk = k => !k.chTotal || k.chCorrect * 2 >= k.chTotal;
  for (const k of list) k.status = k.pct < 65 ? 'gap' : !deepOk(k) && k.corePct >= 80 ? 'depth' : k.pct < 80 || !deepOk(k) ? 'nearly' : k.total >= 2 ? 'strong' : 'ok';
  const strengths = list.filter(k => k.status === 'strong').sort((a, b) => b.pct - a.pct || b.total - a.total);
  const depth = list.filter(k => k.status === 'depth');
  const gaps = list.filter(k => k.pct < 65).map(k => ({ ...k, type: gapType(k, secOf(k.key)), section: secOf(k.key)?.title, detail: gapDetail(k, A, marked) })).sort((a, b) => a.pct - b.pct || b.total - a.total);
  const nearly = list.filter(k => k.status === 'nearly');
  const chs = A.sections.flatMap(s => s.questions).filter(q => q.challenge); const challenge = chs.length ? { total: chs.length, correct: chs.filter(q => marked[q.id].status === 'correct').length } : null;
  const insights = insightsFor(A, sections, list, marked);
  return { subject: A.subject, year: A.year, seed: A.seed, total: A.total, correct, raw, adjustment: adj, adjusted, birthMonth, band, range, sections, skills: list, strengths, gaps, nearly, depth, challenge, insights, marked, adult, ...(sats ? { standard: 'sats', sats: satsResult(A, sections) } : {}), plan: planFor({ subject: A.subject, year: A.year, gaps, nearly, strengths, depth, skills: list, standard: A.standard }) };
}
function gapType(k, sec) {
  const misses = k.incorrect + k.blank;
  if (k.blank === k.total && (sec?.timedOut || sec?.ended)) return 'unreached';
  if (k.blank >= Math.max(1, misses / 2) && sec?.timedOut) return 'speed';
  const slips = ['carrying', 'place-value', 'fact-slip', 'remainder'].reduce((n, t) => n + (k.tags[t] || 0), 0);
  if (slips && slips >= k.incorrect / 2 && k.pct >= 40) return 'accuracy';
  return 'understanding';
}
function gapDetail(k, A, marked) {
  const qs = A.sections.flatMap(s => s.questions).filter(q => q.skill === k.key && marked[q.id].status !== 'correct');
  if (k.key === 'tables' || k.key === 'division-facts') { const t = [...new Set(qs.map(q => q.table))].sort((a, b) => a - b); return t.length ? `Facts missed or not reached: ${qs.slice(0, 6).map(q => q.prompt.replace(' = ?', '')).join(', ')}${qs.length > 6 ? ` and ${qs.length - 6} more` : ''}. Tables involved: ${t.join(', ')}.` : ''; }
  if (k.key.startsWith('spelling') || k.key === 'homophones') return `Words to practise: ${qs.map(q => q.answer).join(', ')}.`;
  return '';
}
function insightsFor(A, sections, list, marked) {
  const out = []; const k = key => list.find(x => x.key === key);
  const chs = A.sections.flatMap(s => s.questions).filter(q => q.challenge);
  if (chs.length) { const core = A.sections.flatMap(s => s.questions).filter(q => !q.challenge && marked[q.id].status !== 'blank'); const coreAcc = pct(core.filter(q => marked[q.id].status === 'correct').length, core.length); const chOk = chs.filter(q => marked[q.id].status === 'correct').length;
    if (coreAcc >= 75 && chOk * 2 < chs.length) out.push(`Most of the core questions were right (${coreAcc}% of those answered), but ${chOk ? `only ${chOk} of ${chs.length}` : `none of the ${chs.length}`} challenge questions. The basics are in place; the next step is using them in less familiar questions, such as missing digits, working backwards and problems with more than one step. Skills like this are marked “basics secure, go deeper” below, and the plan includes activities for them.`);
    else if (chOk * 4 >= chs.length * 3) out.push(`${chOk} of ${chs.length} challenge questions were right: understanding goes beyond quick recall. Keep stretching with harder problems.`); }
  const fs = sections.filter(s => s.key === 'facts' || s.key === 'divfacts');
  const facts = fs.length ? { total: fs.reduce((n, s) => n + s.total, 0), blank: fs.reduce((n, s) => n + s.blank, 0), correct: fs.reduce((n, s) => n + s.correct, 0), attempted: fs.reduce((n, s) => n + s.attempted, 0), timedOut: fs.some(s => s.timedOut) } : null;
  if (facts) { facts.accuracy = pct(facts.correct, facts.attempted);
    if (facts.timedOut && facts.blank >= Math.ceil(facts.total * .25)) out.push(`Ran out of time on quick facts (${facts.blank} of ${facts.total} not reached). Facts should come instantly at this stage. If they don’t yet, a few minutes of daily recall practice is the single most useful thing to do: it frees up thinking time for everything else.`);
    else if (facts.accuracy >= 90 && facts.attempted >= facts.total * .9) out.push('Quick facts were fast and accurate: an excellent sign. Strong recall like this saves time across the whole of maths.');
    else if (facts.accuracy < 80 && facts.attempted) out.push(`Some quick facts were answered incorrectly (${facts.attempted - facts.correct} of ${facts.attempted} attempted). Ask the missed facts again without the timer. If they are right when slower, it is a speed issue; if still wrong, that fact needs learning.`);
  }
  const tags = list.reduce((t, s) => { for (const [x, n] of Object.entries(s.tags)) t[x] = (t[x] || 0) + n; return t; }, {});
  if (tags.carrying) out.push(`${tags.carrying} answer${tags.carrying > 1 ? 's look' : ' looks'} like a missed carry (the column worked, but the extra 1 was not carried). This is usually a slip, not a lack of understanding: saying each carry aloud helps.`);
  if (tags.exchange) out.push(`${tags.exchange} subtraction${tags.exchange > 1 ? 's were' : ' was'} answered by taking the smaller digit from the larger one in a column, instead of exchanging. This is a common misconception worth fixing early, using objects or drawings to show what exchanging means.`);
  if (tags['place-value']) out.push('One or more answers were ten times too big or too small. Check place value, especially multiplying and dividing by 10 and 100.');
  if (tags.remainder) out.push('The division was right but the remainder was missed. Remind your child to write what is left over (e.g. 9 r 2).');
  const ws = sections.filter(s => !['facts', 'divfacts', 'reading'].includes(s.key) && s.blank && s.timedOut);
  for (const s of ws) out.push(`${s.title}: ${s.blank} question${s.blank > 1 ? 's were' : ' was'} not reached in time. Try those questions again untimed: if they are correct, work on speed; if not, the method needs revisiting first.`);
  const r = k('retrieval'), inf = k('inference');
  if (r && inf && r.pct >= 75 && inf.pct < 60) out.push('Finding information in the text was a strength, but inference (working out feelings and reasons from clues) was harder. This is very common at this age and improves fastest through talking about books together.');
  if (r && r.pct < 60) out.push('Finding information was difficult. Encourage your child to go back to the text for every answer rather than relying on memory.');
  const reading = sections.find(s => s.key === 'reading'); if (reading?.timedOut && reading.blank >= 2) out.push('Reading questions were not finished in time. Children who read slowly or reread a lot may need more practice reading aloud to build fluency.');
  const sp = A.sections.find(s => s.key === 'spelling'); if (sp) { const wrong = sp.questions.filter(q => marked[q.id].status === 'incorrect'); const close = wrong.filter(q => lev(String(marked[q.id].given).trim().toLowerCase(), q.answer.toLowerCase()) <= 2); if (close.length) out.push(`${close.length} spelling${close.length > 1 ? 's were' : ' was'} close (only one or two letters out): ${close.map(q => `“${esc(marked[q.id].given)}” for ${q.answer}`).join(', ')}. That shows good sound–letter knowledge, with tricky parts still to learn.`); }
  return out;
}
function lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }

/* ---------- two-week plan ---------- */
const WARM = { maths: 'Warm-up (3 min): quick-fire times tables, out loud.', english: 'Warm-up (5 min): read aloud together from a book your child enjoys.' };
const SATS_WARM = { maths: 'Warm-up (3 min): four quick calculations, one for each operation, with no calculator.', english: 'Warm-up (5 min): read aloud together, then ask one “why do you think…?” question.' };
export function planFor({ subject, year, gaps, nearly, strengths, depth = [], skills = [], standard }) {
  const sats = standard === 'sats', warm = sats ? SATS_WARM[subject] : WARM[subject];
  const need = [...gaps, ...depth, ...nearly].map(g => g.key).filter((k, i, a) => a.indexOf(k) === i && SKILLS[k]);
  const focus = need.slice(0, 3);
  if (!focus.length) focus.push(...(sats ? (subject === 'maths' ? ['sats-problems', 'sats-fractions'] : ['sats-inference', 'gps-punctuation']) : subject === 'maths' ? ['problems', 'tables'] : ['inference', 'vocabulary']));
  // Every other skill that was tested stays in the plan, so nothing is dropped just because it went well this time:
  // weaker ones get a practice activity, strong ones a "go deeper" stretch activity.
  const rest = [...need.slice(3), ...[...strengths, ...skills].map(k => k.key)].filter((k, i, a) => a.indexOf(k) === i && !focus.includes(k) && SKILLS[k]);
  const stretchOf = k => SKILLS[k].stretch || SKILLS[k].practice.at(-1);
  const deeper = new Set(depth.map(k => k.key)); // basics right, challenge questions not yet: these need stretch work, not more basics
  const coverage = Object.fromEntries([...focus.map(k => [k, { role: 'focus', days: [] }]), ...rest.map(k => [k, { role: need.includes(k) ? 'practise' : 'keep', days: [] }])]);
  const regular = [1, 2, 3, 4, 6, 7, 8, 9], per = Math.min(3, Math.ceil(rest.length / regular.length));
  const extras = Object.fromEntries(regular.map(d => [d, []])); rest.forEach((k, i) => extras[regular[Math.floor(i / per)] ?? regular[i % regular.length]].push(k));
  const days = [];
  for (let d = 1; d <= 10; d++) {
    const week = d <= 5 ? 1 : 2;
    if (d === 5) { days.push({ day: d, week, title: 'Review day', minutes: 15, items: [warm, `Mixed review: revisit one activity from each focus area this week (${focus.map(k => SKILLS[k].name.toLowerCase()).join(', ')}).`, 'Talk about what feels easier now, and what still feels tricky.'] }); continue; }
    if (d === 10) { days.push({ day: d, week, title: 'Check progress', minutes: 25, items: [`Take the ${sats ? 'KS2 SATs standard ' : ''}${subject === 'maths' ? 'maths' : 'English'} check again: it will have new questions, so it is a fair test of progress.`, 'Compare the two reports. Celebrate improvements, then choose the focus for the next two weeks.'] }); continue; }
    const fi = regular.indexOf(d), fk = focus[fi % focus.length], f = SKILLS[fk];
    const act = deeper.has(fk) ? (Math.floor(fi / focus.length) % 2 ? f.practice.at(-1) : stretchOf(fk)) : f.practice[Math.floor(fi / focus.length) % f.practice.length]; coverage[fk].days.push(d);
    const items = [warm, `Focus (10 min) – ${f.name}${deeper.has(fk) ? ' (going deeper)' : ''}: ${act}`];
    for (const k of extras[d]) { coverage[k].days.push(d); items.push(deeper.has(k) ? `Go deeper (5 min) – ${SKILLS[k].name}: ${stretchOf(k)}` : coverage[k].role === 'practise' ? `Also practise (5 min) – ${SKILLS[k].name}: ${SKILLS[k].practice[0]}` : `Keep it strong (5 min) – ${SKILLS[k].name}: ${stretchOf(k)}`); }
    if (!extras[d].length) items.push(d % 2 ? `Go deeper (5 min) – ${f.name}: ${stretchOf(fk)}` : sats ? (subject === 'maths' ? 'Finish (2 min): one reasoning problem from everyday life. Ask “how did you work it out?”' : 'Finish (2 min): one grammar term (like “determiner” or “subordinate clause”) with an example sentence.') : subject === 'maths' ? 'Finish (2 min): one word problem from everyday life. Ask “how did you work it out?”' : 'Finish (2 min): learn one new word together and use it in a sentence at dinner.');
    days.push({ day: d, week, title: f.name, minutes: 15 + 5 * extras[d].length, items });
  }
  return { focus, keep: rest, coverage, days, recheck: sats ? 'Take the SATs standard check again in about 4 to 6 weeks. Every attempt uses new questions, and each report adds to the picture of your child’s level over time.' : 'Repeat this check in about 4 to 6 weeks to see progress; every attempt uses new questions.' };
}

