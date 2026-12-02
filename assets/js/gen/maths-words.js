// Maths word problems (December 2026 content expansion): real 11+ papers test the same skills through many
// different wordings and contexts, so each topic below gets several extra multi-step question types.
// Each generator returns the fields of a question (the topic's Q() wrapper adds defaults). Answers are exact.
import { R, pick, shuffle, mc, gcd } from '../util.js';

const NAMES = ['Aisha', 'Ben', 'Chloe', 'Dev', 'Ella', 'Finn', 'Grace', 'Hassan', 'Isla', 'Jack', 'Kemi', 'Leo', 'Maya', 'Noah', 'Olivia', 'Priya', 'Ravi', 'Sofia', 'Tom', 'Zara'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const pounds = p => '£' + (p / 100).toFixed(2);
const moneyAccept = p => [(p / 100).toFixed(2), String(p / 100), '£' + (p / 100).toFixed(2)];
const simp = (n, d) => { const g = gcd(n, d); return `${n / g}/${d / g}`; };
const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
const hhmm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export const WORD_PROBLEMS = {
  'm-problem-solving': [
    // change from a note
    () => { const n = pick(NAMES); const items = shuffle([['pen', 'pens'], ['notebook', 'notebooks'], ['apple', 'apples'], ['comic', 'comics'], ['sticker sheet', 'sticker sheets'], ['juice carton', 'juice cartons']]).slice(0, 2);
      const pa = R(7, 59) * 5, pb = R(7, 59) * 5, qa = R(2, 4), qb = R(1, 3); const tot = pa * qa + pb * qb; const note = tot < 1000 ? 1000 : 2000; if (tot >= note) return null;
      return { sub: 'money', prompt: `${n} buys <b>${qa}</b> ${items[0][1]} at <b>${pounds(pa)}</b> each and <b>${qb}</b> ${qb > 1 ? items[1][1] : items[1][0]} at <b>${pounds(pb)}</b> each. ${n} pays with a <b>£${note / 100}</b> note. How much change should ${n} get?`, type: 'input', unit: '£', answer: (note - tot) / 100 % 1 ? ((note - tot) / 100).toFixed(2) : String((note - tot) / 100), accept: moneyAccept(note - tot),
        mis: { [((note - pa - pb) / 100).toFixed(2)]: 'Forgets to multiply by how many were bought' },
        explain: [`${qa} × ${pounds(pa)} = ${pounds(pa * qa)}.`, `${qb} × ${pounds(pb)} = ${pounds(pb * qb)}.`, `Total: ${pounds(pa * qa)} + ${pounds(pb * qb)} = ${pounds(tot)}.`, `Change: £${note / 100}.00 − ${pounds(tot)} = <b>${pounds(note - tot)}</b>.`], target: 75 }; },
    // timetable
    () => { const dep = R(84, 216) * 5, mins = R(7, 31) * 5, arr = dep + mins; const place = pick(['Canterbury', 'Reading', 'Guildford', 'Chelmsford', 'Maidstone', 'Oxford']);
      return { sub: 'time', prompt: `A train leaves at <b>${hhmm(dep)}</b>. The journey to ${place} takes <b>${mins >= 60 ? `${Math.floor(mins / 60)} hour${mins >= 120 ? 's' : ''}${mins % 60 ? ` ${mins % 60} minutes` : ''}` : `${mins} minutes`}</b>. At what time does it arrive? (Use the 24-hour clock, e.g. 14:05.)`, type: 'input', answer: hhmm(arr), accept: [hhmm(arr), hhmm(arr).replace(':', ''), hhmm(arr).replace(/^0/, '')],
        explain: [`Add the hours first, then the minutes, counting on past the hour.`, `${hhmm(dep)} + ${mins} minutes = <b>${hhmm(arr)}</b>.`], target: 60 }; },
    // recipe scaling
    () => { const s = pick([2, 4, 5]), per = R(2, 12) * 5, n = pick([6, 8, 10, 12, 15].filter(x => x !== s)); const ing = pick(['flour', 'sugar', 'butter', 'oats', 'rice']);
      return { sub: 'proportion', prompt: `A recipe for <b>${s}</b> people needs <b>${per * s} g</b> of ${ing}. How many grams of ${ing} are needed for <b>${n}</b> people?`, type: 'input', unit: 'g', answer: String(per * n), mis: { [String(per * s + n)]: 'Adds instead of scaling' },
        explain: [`Find the amount for ONE person: ${per * s} ÷ ${s} = ${per} g.`, `Multiply by ${n}: ${per} × ${n} = <b>${per * n} g</b>.`], target: 60 }; },
    // fraction of an amount, then of what is left
    () => { const a = pick([2, 3, 4, 5]), b = pick([2, 3, 4]), k = R(1, 6), A = a * b * k * 5; const n = pick(NAMES); const left1 = A * (a - 1) / a, spend2 = left1 / b, left = left1 - spend2;
      return { sub: 'fractions', prompt: `${n} has <b>£${A}</b>. ${n} spends <b>1/${a}</b> of it on a book, then <b>1/${b}</b> of what is left on lunch. How much money does ${n} have left?`, type: 'input', unit: '£', answer: String(left), mis: { [String(A - A / a - A / b)]: 'Takes the second fraction of the whole amount, not of what was left' },
        explain: [`Book: 1/${a} of £${A} = £${A / a}. Left: £${A} − £${A / a} = £${left1}.`, `Lunch: 1/${b} of £${left1} = £${spend2}.`, `Left: £${left1} − £${spend2} = <b>£${left}</b>.`], target: 75 }; },
    // speed, distance, time
    () => { const sp = R(6, 14) * 5, t = pick([2, 3, 4]), t2 = pick([2, 3, 5, 6].filter(x => x !== t));
      return { sub: 'speed', prompt: `A car travels <b>${sp * t} km</b> in <b>${t} hours</b> at a steady speed. How far will it travel in <b>${t2} hours</b> at the same speed?`, type: 'input', unit: 'km', answer: String(sp * t2),
        explain: [`Speed = distance ÷ time = ${sp * t} ÷ ${t} = ${sp} km per hour.`, `In ${t2} hours: ${sp} × ${t2} = <b>${sp * t2} km</b>.`], target: 60 }; },
    // consecutive numbers
    () => { const m = R(8, 70); const k = pick([3, 3, 4]); const nums = Array.from({ length: k }, (_, i) => m + i); const S = nums.reduce((x, y) => x + y, 0);
      return { sub: 'reasoning', prompt: `<b>${k}</b> consecutive whole numbers add up to <b>${S}</b>. What is the <b>largest</b> of the ${k} numbers?`, type: 'input', answer: String(m + k - 1),
        explain: [`Consecutive numbers go up by 1. Divide the total by ${k} to find the middle: ${S} ÷ ${k} = ${S / k}.`, `The numbers are ${nums.join(', ')} (check: they add to ${S}).`, `The largest is <b>${m + k - 1}</b>.`], target: 75 }; },
    // better value
    () => { const a = pick([4, 5, 6]), b = pick([8, 10, 12]), pa = R(12, 40) * 5, d = R(1, 4) * 5 * pick([1, -1]); const pb = pa + d; if (pb <= 0) return null; const better = pb < pa ? 'Pack B' : 'Pack A';
      return { sub: 'money', prompt: `Pack A has <b>${a}</b> pencils for <b>${pounds(a * pa)}</b>. Pack B has <b>${b}</b> pencils for <b>${pounds(b * pb)}</b>. Which pack is better value?`, ...mc(better, ['Pack A', 'Pack B', 'They are the same value'].filter(x => x !== better), 3),
        mis: { [better === 'Pack A' ? 'Pack B' : 'Pack A']: 'Compares the total prices instead of the price of one pencil' },
        explain: [`Find the price of ONE pencil in each pack.`, `Pack A: ${pounds(a * pa)} ÷ ${a} = ${pa}p. Pack B: ${pounds(b * pb)} ÷ ${b} = ${pb}p.`, `<b>${better}</b> is cheaper per pencil, so it is better value.`], target: 75 }; },
    // fencing
    () => { const l = R(6, 25), w = R(3, l - 1), c = R(3, 12);
      return { sub: 'perimeter', prompt: `A rectangular garden is <b>${l} m</b> long and <b>${w} m</b> wide. Fencing costs <b>£${c} per metre</b>. How much does it cost to fence all the way round?`, type: 'input', unit: '£', answer: String(2 * (l + w) * c), mis: { [String(l * w * c)]: 'Uses the area instead of the perimeter', [String((l + w) * c)]: 'Adds only two sides' },
        explain: [`Perimeter = ${l} + ${w} + ${l} + ${w} = ${2 * (l + w)} m.`, `Cost: ${2 * (l + w)} × £${c} = <b>£${2 * (l + w) * c}</b>.`], target: 60 }; },
    // saving up (round up)
    () => { const a = R(3, 9), T = a * R(5, 15) + R(1, a - 1); const n = pick(NAMES); const w = Math.ceil(T / a);
      return { sub: 'rounding in context', prompt: `${n} saves <b>£${a}</b> every week to buy a game costing <b>£${T}</b>. What is the smallest number of weeks before ${n} can buy it?`, type: 'input', answer: String(w), mis: { [String(Math.floor(T / a))]: 'Rounds down instead of up (that is not quite enough money)' },
        explain: [`${T} ÷ ${a} = ${Math.floor(T / a)} remainder ${T % a}.`, `After ${Math.floor(T / a)} weeks there is only £${a * Math.floor(T / a)}, not enough, so one more week is needed: <b>${w}</b> weeks.`], target: 60 }; },
    // sum and difference
    () => { const big = R(20, 90), small = R(5, big - 3); const S = big + small, D = big - small;
      return { sub: 'reasoning', prompt: `Two numbers add up to <b>${S}</b>. Their difference is <b>${D}</b>. What is the <b>larger</b> number?`, type: 'input', answer: String(big),
        explain: [`Take away the difference: ${S} − ${D} = ${S - D}. That is two lots of the smaller number.`, `Smaller number: ${S - D} ÷ 2 = ${small}.`, `Larger number: ${small} + ${D} = <b>${big}</b>.`], target: 75 }; },
    // dates
    () => { const d0 = R(1, 9), k = R(8, 20), day = R(0, 6); const d1 = d0 + k; const ans = DAYS[(day + k) % 7];
      return { sub: 'time', prompt: `The <b>${ord(d0)}</b> of a month is a <b>${DAYS[day]}</b>. What day of the week is the <b>${ord(d1)}</b> of the same month?`, ...mc(ans, shuffle(DAYS.filter(x => x !== ans)), 4),
        explain: [`From the ${ord(d0)} to the ${ord(d1)} is ${k} days.`, `${k} = ${Math.floor(k / 7)} week${k >= 14 ? 's' : ''} and ${k % 7} day${k % 7 === 1 ? '' : 's'}. Whole weeks land on the same day, so count on ${k % 7} from ${DAYS[day]}.`, `It is a <b>${ans}</b>.`], target: 75 }; },
    // tickets with a discount
    () => { const n = R(3, 6), p = R(4, 15) * 2, off = pick([10, 20, 25, 50]); const full = n * p; const pay = full * (100 - off) / 100; if (pay % 1) return null;
      return { sub: 'percentages', prompt: `Cinema tickets cost <b>£${p}</b> each. A family buys <b>${n}</b> tickets and gets <b>${off}% off</b> the total. How much do they pay?`, type: 'input', unit: '£', answer: String(pay), mis: { [String(full - off)]: 'Takes away the percentage as pounds' },
        explain: [`Full price: ${n} × £${p} = £${full}.`, `${off}% of £${full} = £${full * off / 100}.`, `They pay £${full} − £${full * off / 100} = <b>£${pay}</b>.`], target: 75 }; }
  ],
  'm-fractions': [
    () => { const d0 = pick([3, 4, 5, 6, 8, 10]), a0 = R(1, d0 - 1), g = gcd(a0, d0), d = d0 / g, a = a0 / g, k = R(2, 9), n = d * k; const who = pick([['children in a class', 'are girls', 'are boys'], ['children in a class', 'walk to school', "don't walk to school"], ['counters in a bag', 'are red', 'are not red'], ['books on a shelf', 'are fiction', 'are not fiction']]);
      return { sub: 'of', prompt: `There are <b>${n}</b> ${who[0]}. <b>${a}/${d}</b> of them ${who[1]}. How many ${who[2]}?`, type: 'input', answer: String(n - n * a / d), mis: { [String(n * a / d)]: 'Finds the fraction asked about, not the rest' },
        explain: [`${a}/${d} of ${n}: ${n} ÷ ${d} = ${k}, then × ${a} = ${k * a}.`, `The rest: ${n} − ${k * a} = <b>${n - k * a}</b>.`], target: 60 }; },
    () => { const d = pick([6, 8, 10, 12]), a = R(1, d / 2 - 1), b = R(1, d - a - 1); const n = pick(NAMES), m = pick(NAMES.filter(x => x !== n)); const left = d - a - b;
      return { sub: 'add', prompt: `${n} eats <b>${simp(a, d)}</b> of a pizza and ${m} eats <b>${simp(b, d)}</b> of it. What fraction of the pizza is left? Give your answer in its simplest form.`, type: 'input', answer: simp(left, d), accept: [simp(left, d), `${left}/${d}`],
        explain: [`Write both with the same denominator: ${a}/${d} + ${b}/${d} = ${a + b}/${d} eaten.`, `Left: ${d}/${d} − ${a + b}/${d} = ${left}/${d} = <b>${simp(left, d)}</b>.`], target: 75 }; },
    () => { const pairs = [[3, 5, 2, 3], [5, 8, 3, 5], [4, 7, 3, 5], [2, 3, 5, 7], [7, 10, 2, 3], [5, 6, 7, 9], [3, 4, 5, 7], [3, 8, 2, 5]]; const [a, b, c, d] = pick(pairs); const big = a / b > c / d ? `${a}/${b}` : `${c}/${d}`;
      return { sub: 'compare', prompt: `Which fraction is <b>larger</b>: ${a}/${b} or ${c}/${d}?`, ...mc(big, [big === `${a}/${b}` ? `${c}/${d}` : `${a}/${b}`, 'They are equal'], 3),
        explain: [`Use a common denominator: ${b * d}.`, `${a}/${b} = ${a * d}/${b * d} and ${c}/${d} = ${c * b}/${b * d}.`, `So <b>${big}</b> is larger.`], target: 60 }; }
  ],
  'm-fdp': [
    () => { const tot = pick([20, 25, 50]), sc = R(Math.ceil(tot * .4), tot - 1); const n = pick(NAMES);
      return { sub: 'pctof', prompt: `${n} scores <b>${sc}</b> out of <b>${tot}</b> in a test. What is this as a percentage?`, type: 'input', unit: '%', answer: String(sc * 100 / tot), accept: [String(sc * 100 / tot), `${sc * 100 / tot}%`],
        explain: [`Make the total 100: × ${100 / tot}.`, `${sc} × ${100 / tot} = <b>${sc * 100 / tot}%</b>.`], target: 50 }; },
    () => { const p = R(2, 20) * 20, up = pick([10, 20, 25, 50]); // multiples of £20 keep every answer in whole pounds
      return { sub: 'increase', prompt: `A bike costs <b>£${p}</b>. The price goes <b>up</b> by <b>${up}%</b>. What is the new price?`, type: 'input', unit: '£', answer: String(p + p * up / 100), accept: [String(p + p * up / 100), (p + p * up / 100).toFixed(2)], mis: { [String(p - p * up / 100)]: 'Takes the percentage away instead of adding it' },
        explain: [`${up}% of £${p} = £${p * up / 100}.`, `New price: £${p} + £${p * up / 100} = <b>£${p + p * up / 100}</b>.`], target: 60 }; },
    () => { const F = [[1, 4], [2, 5], [3, 8], [7, 20], [3, 5], [5, 8], [7, 10], [9, 20]]; const [a, b] = pick(F); const fv = a / b; let dv, pv; do { dv = R(20, 80) / 100; pv = R(20, 80); } while (Math.abs(dv - fv) < .02 || Math.abs(pv / 100 - fv) < .02 || Math.abs(dv - pv / 100) < .02);
      const items = [[`${a}/${b}`, fv], [String(dv), dv], [`${pv}%`, pv / 100]]; const big = items.reduce((x, y) => (y[1] > x[1] ? y : x));
      return { sub: 'convert', prompt: `Which is the <b>largest</b>: ${items.map(x => `<b>${x[0]}</b>`).join(', ')}?`, ...mc(big[0], items.filter(x => x !== big).map(x => x[0]), 3),
        explain: [`Change them all to decimals: ${a}/${b} = ${+fv.toFixed(3)}, ${dv} stays ${dv}, ${pv}% = ${pv / 100}.`, `The largest is <b>${big[0]}</b>.`], target: 60 }; }
  ],
  'm-ratio': [
    () => { const a = R(1, 5), b = R(2, 7); if (a === b || gcd(a, b) !== 1) return null; const k = R(2, 9);
      const c = pick([[`In a bag, the ratio of red beads to blue beads is <b>${a} : ${b}</b>. There are <b>${a * k}</b> red beads. How many blue beads are there?`, 'blue beads'],
        [`A drink is made from squash and water in the ratio <b>${a} : ${b}</b>. Mo uses <b>${a * k}</b> cups of squash. How many cups of water does he need?`, 'cups of water'],
        [`Mortar is made from cement and sand in the ratio <b>${a} : ${b}</b>. A builder uses <b>${a * k}</b> buckets of cement. How many buckets of sand are needed?`, 'buckets of sand']]);
      return { sub: 'scale', prompt: c[0], type: 'input', answer: String(b * k), mis: { [String(a * k + b)]: 'Adds instead of scaling the ratio' },
        explain: [`${a} part${a > 1 ? 's' : ''} = ${a * k}, so 1 part = ${k}.`, `${b} parts = ${b} × ${k} = <b>${b * k}</b> ${c[1]}.`], target: 60 }; },
    () => { const s = pick([2, 5, 10, 25]), cm = R(3, 19) / (Math.random() < .3 ? 2 : 1); const km = cm * s;
      return { sub: 'scale', prompt: `On a map, <b>1 cm</b> represents <b>${s} km</b>. Two towns are <b>${cm} cm</b> apart on the map. How far apart are they in real life?`, type: 'input', unit: 'km', answer: String(km),
        explain: [`Each centimetre is ${s} km.`, `${cm} × ${s} = <b>${km} km</b>.`], target: 50 }; }
  ],
  'm-factors': [
    () => { const a = pick([4, 6, 8, 10, 12]), b = pick([6, 8, 9, 10, 12, 15].filter(x => x !== a)); const L = a * b / gcd(a, b);
      return { sub: 'lcm', prompt: `Burgers come in packs of <b>${a}</b> and buns in packs of <b>${b}</b>. What is the <b>smallest</b> number of burgers you can buy so that you have exactly the same number of buns?`, type: 'input', answer: String(L), mis: { [String(a * b)]: 'Multiplies the two numbers instead of finding the lowest common multiple' },
        explain: [`You need a number in both the ${a} times table and the ${b} times table.`, `Multiples of ${a}: ${Array.from({ length: L / a }, (_, i) => a * (i + 1)).join(', ')}…`, `The first one also in the ${b} times table is <b>${L}</b> (the lowest common multiple).`], target: 75 }; },
    () => { const h = pick([3, 4, 5, 6, 8, 9, 12]), x = R(2, 6), y = R(2, 7); if (gcd(x, y) !== 1) return null; const a = h * x, b = h * y;
      return { sub: 'hcf', prompt: `Two ribbons are <b>${a} cm</b> and <b>${b} cm</b> long. They are cut into pieces that are all the same length, with nothing left over. What is the <b>longest</b> each piece can be?`, type: 'input', unit: 'cm', answer: String(h),
        explain: [`The length must divide exactly into ${a} and ${b}: it is a common factor.`, `The longest piece is the highest common factor of ${a} and ${b}: <b>${h} cm</b>.`], target: 75 }; },
    () => { const n = R(4, 9), sq = n * n, lo = sq - R(1, 5), hi = sq + R(1, 5);
      return { sub: 'square', prompt: `I am a <b>square number</b> between <b>${lo}</b> and <b>${hi}</b>. What number am I?`, type: 'input', answer: String(sq),
        explain: [`Square numbers: ${[n - 1, n, n + 1].map(i => i * i).join(', ')}…`, `Only <b>${sq}</b> (= ${n} × ${n}) is between ${lo} and ${hi}.`], target: 40 }; }
  ]
};
/** How often each topic uses a word problem instead of its usual question. */
export const WORD_SHARE = { 'm-problem-solving': 0.8, 'm-fractions': 0.4, 'm-fdp': 0.4, 'm-ratio': 0.4, 'm-factors': 0.35 };
/** The lowest level (1 = Years 3–4, 2 = Year 5, 3 = Year 6) each word problem suits, in the order listed above. */
export const WORD_MIN = {
  'm-problem-solving': [1, 1, 1, 2, 2, 2, 2, 1, 1, 2, 1, 2], // change, timetable, recipe, fractions of what's left, speed, consecutive, better value, fencing, saving, sum & difference, dates, discounts
  'm-fractions': [1, 2, 2], 'm-fdp': [2, 2, 2], 'm-ratio': [2, 2], 'm-factors': [2, 2, 2]
};
