// 11+ Maths syllabus — question generators with worked explanations.
// Every generator returns { prompt, choices?, answer, accept?, explain[], visual?, target }
import { R, pick, shuffle, fmt, gcd, mc } from '../util.js';
import { WORD_PROBLEMS, WORD_SHARE, WORD_MIN } from './maths-words.js';

// SUB carries the subtopic of the question being built (set with S() inside each generator).
let SUB = 'core'; const S = s => (SUB = s);
const Q = (o) => Object.assign({ target: 45, sub: SUB }, o);
const frac = (n, d) => `<span class="frac"><span>${n}</span><span>${d}</span></span>`;
const NAMES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands', 'millions'];

export const MATHS = [
  {
    id: 'm-place-value', title: 'Place value & rounding', strand: 'Number',
    lesson: {
      ideas: ['Every digit has a value that depends on its column: ones, tens, hundreds, thousands and beyond.',
        'Decimals continue to the right of the point: tenths, hundredths, thousandths.',
        'To round, look at the digit just to the right of the place you are rounding to. 5 or more rounds up; 4 or less rounds down.'],
      tip: 'Underline the digit you are rounding to, then circle its right-hand neighbour. The neighbour decides!'
    },
    gen(level = 2) {
      const t = S(level === 1 ? pick(['value', 'round']) : pick(['value', 'round', 'decimal']));
      if (t === 'value') {
        const n = level === 1 ? R(100, 9999) : level === 2 ? R(10000, 999999) : R(100000, 9999999); // Years 3–4 work with numbers to 10,000
        const s = String(n); const i = R(0, s.length - 2); const d = s[i];
        if (d === '0') return this.gen(level);
        const place = s.length - 1 - i; const val = +d * 10 ** place;
        return Q({ diagram: { type: 'pv', s, i }, prompt: `What is the value of the digit <b>${d}</b> (underlined) in <span class="bignum">${s.slice(0, i)}<u>${d}</u>${s.slice(i + 1)}</span>?`.replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1'),
          ...mc(fmt(val), [fmt(val / 10), fmt(val * 10), d, fmt(val / 100)]), mis: { [fmt(val / 10)]: 'Places the digit one column too far right', [fmt(val * 10)]: 'Places the digit one column too far left', [d]: 'Gives the digit, not the value it stands for', [fmt(val / 100)]: 'Confuses place-value columns' },
          explain: [`Count the columns from the right: ones, tens, hundreds, thousands…`, `The ${d} is in the <b>${NAMES[place]}</b> column.`, `So it is worth ${d} × ${fmt(10 ** place)} = <b>${fmt(val)}</b>.`], target: 30 });
      }
      if (t === 'round') {
        const to = pick(level === 1 ? [10, 100] : level === 2 ? [10, 100, 1000] : [100, 1000, 10000]); let n = level === 1 ? R(100, 9999) : level === 2 ? R(1000, 99999) : R(10000, 999999); if (n % to === 0) n += R(1, to - 1); // never a number that is already rounded
        const ans = Math.round(n / to) * to; const down = Math.floor(n / to) * to;
        const nb = Math.floor(n % to / (to / 10));
        return Q({ diagram: { type: 'nl-round', v: n, lo: down, hi: down + to, ans, vl: fmt(n), lol: fmt(down), hil: fmt(down + to) }, prompt: `Round <b>${fmt(n)}</b> to the nearest <b>${fmt(to)}</b>.`,
          mis: { [fmt(ans === down ? down + to : down)]: 'Rounds the wrong way: check the digit to the right', [fmt(Math.round(n / (to * 10)) * to * 10)]: 'Rounds to the wrong place value', [fmt(Math.round(n / (to / 10)) * to / 10)]: 'Rounds to the wrong place value' }, ...mc(fmt(ans), [fmt(ans === down ? down + to : down), fmt(Math.round(n / (to * 10)) * to * 10), fmt(Math.round(n / (to / 10)) * to / 10), fmt(ans + to), fmt(ans - to), fmt(ans + 2 * to), fmt(n)]),
          explain: [`We are rounding to the nearest ${fmt(to)}. The two choices are ${fmt(down)} and ${fmt(down + to)}.`, `Look at the next digit to the right: it is <b>${nb}</b>.`, nb >= 5 ? `${nb} is 5 or more, so round <b>up</b> to <b>${fmt(ans)}</b>.` : `${nb} is 4 or less, so round <b>down</b> to <b>${fmt(ans)}</b>.`], target: 35 });
      }
      const n = ((R(100, 9999) * 10 + R(1, 9)) / 1000); const dp = pick([1, 2]);
      const ans = n.toFixed(dp); const other = (Math.trunc(n * 10 ** dp) / 10 ** dp).toFixed(dp);
      const lo = Math.floor(Math.round(n * 1000) / 10 ** (3 - dp)) / 10 ** dp, hi = lo + 10 ** -dp;
      return Q({ diagram: { type: 'nl-round', v: n, lo, hi, ans: +ans, vl: n.toFixed(3), lol: lo.toFixed(dp), hil: hi.toFixed(dp) }, prompt: `Round <b>${n.toFixed(3)}</b> to <b>${dp}</b> decimal place${dp > 1 ? 's' : ''}.`,
        ...mc(ans, [other === ans ? (+ans + 10 ** -dp).toFixed(dp) : other, n.toFixed(dp === 1 ? 2 : 1), Math.round(n), n.toFixed(3)]),
        explain: [`${dp} decimal place${dp > 1 ? 's' : ''} means keep ${dp} digit${dp > 1 ? 's' : ''} after the point.`, `Look at the next digit along: <b>${n.toFixed(3)[n.toFixed(3).indexOf('.') + dp + 1]}</b>.`, `5 or more rounds up, 4 or less rounds down, giving <b>${ans}</b>.`], target: 35 });
    }
  },
  {
    id: 'm-calculation', title: 'Mental & written calculation', strand: 'Number',
    lesson: {
      ideas: ['Line up columns carefully for written addition and subtraction — ones under ones.', 'For multiplication, split numbers into friendly parts: 34 × 6 = 30 × 6 + 4 × 6.', 'Division is the inverse of multiplication — check your answer by multiplying back.'],
      tip: 'Estimate first! If 398 × 5 should be about 2,000, an answer of 199 is clearly wrong.'
    },
    gen(level = 2) {
      const op = pick(['+', '−', '×', '÷']); S({ '+': 'add', '−': 'subtract', '×': 'multiply', '÷': 'divide' }[op]);
      if (op === '+') { const a = R(1000, level > 2 ? 99999 : 9999), b = R(100, 9999); return Q({ diagram: { type: 'column', a, b, op: '+' }, prompt: `Calculate <b>${fmt(a)} + ${fmt(b)}</b>`, type: 'input', answer: String(a + b), explain: [`Write the numbers in columns, ones under ones.`, `Add from the right, carrying when a column makes 10 or more.`, `${fmt(a)} + ${fmt(b)} = <b>${fmt(a + b)}</b>. Estimate check: about ${fmt(Math.round(a / 1000) * 1000 + Math.round(b / 1000) * 1000)} ✓`], target: 50 }); }
      if (op === '−') { const a = R(2000, 9999), b = R(100, a - 100); return Q({ diagram: { type: 'column', a, b, op: '−' }, prompt: `Calculate <b>${fmt(a)} − ${fmt(b)}</b>`, type: 'input', answer: String(a - b), explain: [`Bigger number on top, start with the ones column.`, `If the top digit is smaller, exchange 1 from the next column.`, `${fmt(a)} − ${fmt(b)} = <b>${fmt(a - b)}</b>. Check: ${fmt(a - b)} + ${fmt(b)} = ${fmt(a)} ✓`], target: 50 }); }
      if (op === '×') { const a = R(12, level > 1 ? 999 : 99), b = R(3, level > 2 ? 48 : 12); const t = Math.floor(a / 10) * 10, o = a % 10; return Q({ diagram: { type: 'grid-mult', a, b }, prompt: `Calculate <b>${a} × ${b}</b>`, type: 'input', answer: String(a * b), explain: [`Split ${a} into ${t} and ${o}.`, `${t} × ${b} = ${fmt(t * b)} and ${o} × ${b} = ${o * b}.`, `Add the parts: ${fmt(t * b)} + ${o * b} = <b>${fmt(a * b)}</b>.`], target: 50 }); }
      const b = R(3, 12), q = R(12, level > 1 ? 250 : 60), a = b * q; return Q({ diagram: { type: 'share', total: a, parts: b, each: q }, prompt: `Calculate <b>${fmt(a)} ÷ ${b}</b>`, type: 'input', answer: String(q), explain: [`Ask: how many ${b}s make ${fmt(a)}?`, `Use short division (bus stop), working left to right and carrying remainders.`, `${fmt(a)} ÷ ${b} = <b>${q}</b>. Check: ${q} × ${b} = ${fmt(a)} ✓`], target: 50 });
    }
  },
  {
    id: 'm-factors', title: 'Factors, multiples & primes', strand: 'Number',
    lesson: {
      ideas: ['Factors divide exactly into a number. Multiples are in its times table.', 'A prime number has exactly two factors: 1 and itself. 2 is the only even prime.', 'Square numbers: 1, 4, 9, 16, 25… Cube numbers: 1, 8, 27, 64, 125…'],
      tip: 'Find factors in pairs: 1 × 36, 2 × 18, 3 × 12, 4 × 9, 6 × 6 — stop when the pairs meet.'
    },
    gen() {
      const t = S(pick(['prime', 'hcf', 'lcm', 'square']));
      const isP = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
      if (t === 'prime') {
        const primes = []; for (let i = 20; i < 100; i++) if (isP(i)) primes.push(i);
        const p = pick(primes); const non = shuffle([21, 27, 33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91, 93].filter(x => x !== p));
        return Q({ prompt: `Which of these numbers is <b>prime</b>?`, ...mc(p, non), explain: [`A prime has exactly two factors: 1 and itself.`, `Test each number by dividing by 3, 7 and so on. For example ${non[0]} = ${(() => { for (let i = 3; i < non[0]; i++) if (non[0] % i === 0) return `${i} × ${non[0] / i}`; })()}, so it is not prime.`, `<b>${p}</b> cannot be divided exactly by anything except 1 and ${p}, so it is prime.`], target: 40 });
      }
      if (t === 'hcf') {
        const h = R(2, 12), a = h * R(2, 6), b0 = h * R(2, 7); const b = b0 === a ? a + h : b0; const H = gcd(a, b);
        return Q({ diagram: { type: 'venn', a, b, fa: fac(a), fb: fac(b), H }, prompt: `What is the <b>highest common factor</b> of ${a} and ${b}?`, type: 'input', answer: String(H), explain: [`List factors of ${a}: ${fac(a).join(', ')}.`, `List factors of ${b}: ${fac(b).join(', ')}.`, `The biggest number in both lists is <b>${H}</b>.`], target: 50 });
      }
      if (t === 'lcm') {
        const a = R(3, 9), b = R(4, 12); if (a === b) return this.gen(); const L = a * b / gcd(a, b);
        return Q({ diagram: { type: 'multiples', a, b, L }, prompt: `What is the <b>lowest common multiple</b> of ${a} and ${b}?`, type: 'input', answer: String(L), explain: [`Multiples of ${a}: ${Array.from({ length: L / a + 1 }, (_, i) => a * (i + 1)).join(', ')}…`, `Multiples of ${b}: ${Array.from({ length: L / b + 1 }, (_, i) => b * (i + 1)).join(', ')}…`, `The first number in both lists is <b>${L}</b>.`], target: 45 });
      }
      const n = R(4, 12); const sq = n * n; const c = R(2, 5);
      return Q({ diagram: { type: 'square', n, c }, prompt: `What is <b>${n}² + ${c}³</b>?`, type: 'input', answer: String(sq + c ** 3), explain: [`${n}² means ${n} × ${n} = ${sq}.`, `${c}³ means ${c} × ${c} × ${c} = ${c ** 3}.`, `${sq} + ${c ** 3} = <b>${sq + c ** 3}</b>.`], target: 40 });
    }
  },
  {
    id: 'm-fractions', title: 'Fractions', strand: 'Fractions, decimals & %',
    lesson: {
      ideas: ['Equivalent fractions: multiply or divide the top and bottom by the same number.', 'To find a fraction of an amount: divide by the denominator, multiply by the numerator.', 'To add fractions, first make the denominators the same.'],
      tip: '"Divide by the bottom, times by the top" — that finds any fraction of an amount.'
    },
    gen(level = 2) {
      const t = S(level === 1 ? 'of' : pick(['of', 'simplify', 'add'])); // Years 3–4: fractions of amounts only
      if (t === 'of') { const d = level === 1 ? pick([2, 3, 4, 5, 10]) : R(3, 9), n = level === 1 ? (Math.random() < .6 ? 1 : R(1, d - 1)) : R(1, d - 1), k = level === 1 ? R(2, 10) : R(3, 15), amt = d * k; return Q({ diagram: { type: 'fbar', n, d, amt }, prompt: `What is ${frac(n, d)} of <b>${amt}</b>?`, type: 'input', answer: String(n * k), explain: [`Divide by the bottom number: ${amt} ÷ ${d} = ${k}. That is one ${d}th.`, `Multiply by the top number: ${k} × ${n} = <b>${n * k}</b>.`], target: 35 }); }
      if (t === 'simplify') { const a = R(1, 7), b = R(a + 1, 9); if (gcd(a, b) !== 1) return this.gen(); const k = R(2, 8); return Q({ diagram: { type: 'fbar-eq', a, b, k }, prompt: `Write ${frac(a * k, b * k)} in its <b>simplest form</b>.`, mis: { [`${b}/${a}`]: 'Flips the numerator and denominator', [`${a * 2}/${b * 2}`]: 'Stops simplifying too early' }, ...mc(`${a}/${b}`, [`${a * k / gcd(a * k, 2) }/${b * k / gcd(a * k, 2)}`, `${b}/${a}`, `${a + 1}/${b}`, `${a}/${b + 1}`, `${a * 2}/${b * 2}`]), explain: [`Find the highest common factor of ${a * k} and ${b * k}: it is ${k}.`, `Divide top and bottom by ${k}: ${a * k} ÷ ${k} = ${a}, ${b * k} ÷ ${k} = ${b}.`, `Simplest form: <b>${a}/${b}</b>.`], target: 40 }); }
      const d1 = pick([2, 3, 4, 5, 6]), d2 = pick([3, 4, 6, 8, 10, 12].filter(x => x !== d1)); const n1 = R(1, d1 - 1), n2 = R(1, d2 - 1);
      const L = d1 * d2 / gcd(d1, d2); const top = n1 * L / d1 + n2 * L / d2; const g = gcd(top, L);
      const ans = top / g === L / g ? '1' : (top / g > L / g ? `${Math.floor(top / L)} ${(top % L) / gcd(top % L, L)}/${L / gcd(top % L, L)}` : `${top / g}/${L / g}`);
      const accept = [`${top / g}/${L / g}`, `${top}/${L}`];
      return Q({ diagram: { type: 'fbar-add', n1, d1, n2, d2, L }, prompt: `Calculate ${frac(n1, d1)} + ${frac(n2, d2)}. Give your answer in its simplest form.`, type: 'input', answer: ans, accept, explain: [`Make the denominators the same. The lowest common multiple of ${d1} and ${d2} is ${L}.`, `${n1}/${d1} = ${n1 * L / d1}/${L} and ${n2}/${d2} = ${n2 * L / d2}/${L}.`, `Add the tops: ${n1 * L / d1} + ${n2 * L / d2} = ${top}, so ${top}/${L}${g > 1 || top > L ? ` = <b>${ans}</b>` : ''}.`, `Answer: <b>${ans}</b> (type fractions like 3/4, mixed numbers like 1 1/2).`], target: 70 });
    }
  },
  {
    id: 'm-fdp', title: 'Decimals & percentages', strand: 'Fractions, decimals & %',
    lesson: {
      ideas: ['Per cent means "out of 100". 35% = 35/100 = 0.35.', '10% = divide by 10. 5% = half of 10%. 1% = divide by 100.', 'Build any percentage from 10%, 5% and 1% chunks.'],
      tip: 'For 35% of £60: 10% is £6, so 30% is £18, 5% is £3. Total £21.'
    },
    gen() {
      const t = S(pick(['pctof', 'convert', 'discount']));
      if (t === 'pctof') { const p = pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 60, 75]), base = R(2, 30) * 20; const ans = base * p / 100; return Q({ diagram: { type: 'pct-bar', p, base }, prompt: `What is <b>${p}%</b> of <b>${base}</b>?`, type: 'input', answer: String(ans), explain: [`10% of ${base} = ${base / 10}.`, p % 10 === 5 ? `5% is half of 10% = ${base / 20}.` : `${p}% = ${p / 10} lots of 10%.`, `So ${p}% of ${base} = <b>${fmt(ans)}</b>.`], target: 45 }); }
      if (t === 'convert') { const [f, d, p] = pick([['1/4', '0.25', '25%'], ['3/4', '0.75', '75%'], ['1/5', '0.2', '20%'], ['2/5', '0.4', '40%'], ['1/8', '0.125', '12.5%'], ['3/10', '0.3', '30%'], ['7/20', '0.35', '35%'], ['1/2', '0.5', '50%'], ['3/5', '0.6', '60%'], ['9/25', '0.36', '36%']]);
        return Q({ diagram: { type: 'grid100', f, d, p }, prompt: `Write <b>${f}</b> as a percentage.`, ...mc(p, [d, `${parseFloat(d) * 10}%`, `${f.split('/')[0]}%`, `${parseFloat(p) + 5}%`]), mis: { [d]: 'Writes the decimal instead of the percentage', [`${f.split('/')[0]}%`]: 'Uses the numerator as the percentage', [`${parseFloat(d) * 10}%`]: 'Multiplies by 10 instead of 100' }, explain: [`Turn the fraction into hundredths (or divide the top by the bottom).`, `${f} = ${d} as a decimal.`, `Multiply by 100 to get a percentage: <b>${p}</b>.`], target: 30 }); }
      const price = R(4, 30) * 5, p = pick([10, 20, 25, 30, 40, 50]); const off = price * p / 100;
      return Q({ diagram: { type: 'pct-bar', p, base: price, mode: 'discount' }, prompt: `A coat costs <b>£${price}</b>. In a sale it is reduced by <b>${p}%</b>. What is the sale price?`, type: 'input', answer: String(price - off), unit: '£', explain: [`Find ${p}% of £${price}: 10% = £${price / 10}, so ${p}% = £${fmt(off)}.`, `Take it away: £${price} − £${fmt(off)} = <b>£${fmt(price - off)}</b>.`], target: 60 });
    }
  },
  {
    id: 'm-ratio', title: 'Ratio & proportion', strand: 'Ratio & algebra',
    lesson: {
      ideas: ['A ratio compares parts: 2 : 3 means for every 2 of one thing there are 3 of the other.', 'To share in a ratio, add the parts, find one part, then multiply.', 'Proportion problems: find the value of ONE first (the unitary method).'],
      tip: 'Draw a bar model — one box per part — then split the total equally between the boxes.'
    },
    gen() {
      if (S(Math.random() < .55 ? 'share' : 'unitary') === 'share') { let a, b; do { a = R(1, 5); b = R(1, 6); } while (a === b || gcd(a, b) !== 1); const k = R(3, 15), tot = (a + b) * k; const nm = pick([['Amy', 'Ben'], ['Zara', 'Leo'], ['Priya', 'Tom']]); return Q({ diagram: { type: 'ratio-bar', a, b, k, tot, names: nm }, prompt: `${nm[0]} and ${nm[1]} share <b>${tot}</b> sweets in the ratio <b>${a} : ${b}</b>. How many sweets does ${nm[1]} get?`, type: 'input', answer: String(b * k), explain: [`Total parts: ${a} + ${b} = ${a + b}.`, `One part: ${tot} ÷ ${a + b} = ${k}.`, `${nm[1]} has ${b} parts: ${b} × ${k} = <b>${b * k}</b>.`], target: 50 }); }
      const n = R(3, 8), cost = n * R(2, 9) * 10, m = R(2, 12); const one = cost / n;
      return Q({ diagram: { type: 'unitary', n, cost, m }, prompt: `<b>${n}</b> notebooks cost <b>${fmt(cost)}p</b>. How much do <b>${m}</b> notebooks cost, in pence?`, type: 'input', answer: String(one * m), explain: [`Find the cost of ONE notebook: ${fmt(cost)} ÷ ${n} = ${one}p.`, `Multiply by ${m}: ${one} × ${m} = <b>${fmt(one * m)}p</b>.`], target: 50 });
    }
  },
  {
    id: 'm-algebra', title: 'Algebra & sequences', strand: 'Ratio & algebra',
    lesson: {
      ideas: ['A letter stands for an unknown number. 3n means 3 × n.', 'Solve equations by doing the inverse to both sides: undo + with −, undo × with ÷.', 'For a linear sequence the nth term is (difference) × n + (adjustment).'],
      tip: 'Keep the scales balanced — whatever you do to one side, do to the other.'
    },
    gen() {
      const t = S(pick(['solve', 'sub', 'nth']));
      if (t === 'solve') { const a = R(2, 9), x = R(2, 15), b = R(1, 30); return Q({ diagram: { type: 'balance', a, b, rhs: a * x + b }, prompt: `Solve: <b>${a}x + ${b} = ${a * x + b}</b>. What is x?`, type: 'input', answer: String(x), explain: [`Subtract ${b} from both sides: ${a}x = ${a * x}.`, `Divide both sides by ${a}: x = ${a * x} ÷ ${a} = <b>${x}</b>.`, `Check: ${a} × ${x} + ${b} = ${a * x + b} ✓`], target: 50 }); }
      if (t === 'sub') { const a = R(2, 6), b = R(2, 9); const p = R(2, 8), q = R(1, 9); return Q({ prompt: `If a = ${a} and b = ${b}, what is <b>${p}a + ${q}b</b>?`, type: 'input', answer: String(p * a + q * b), explain: [`${p}a means ${p} × a = ${p} × ${a} = ${p * a}.`, `${q}b means ${q} × ${b} = ${q * b}.`, `Add them: ${p * a} + ${q * b} = <b>${p * a + q * b}</b>.`], target: 40 }); }
      const d = R(2, 9), c = R(-5, 9); const terms = [1, 2, 3, 4].map(n => d * n + c); const k = pick([10, 20, 50]);
      return Q({ diagram: { type: 'seq', terms, ops: [`+${d}`, `+${d}`, `+${d}`, '…'], ans: d * k + c, ansStage: 3, under: terms.map((_, i) => `${d}×${i + 1}${c >= 0 ? '+' + c : '−' + (-c)}`), underStage: 2, qtag: `${k}th term` }, prompt: `The sequence starts <b>${terms.join(', ')}, …</b> What is the <b>${k}th</b> term?`, type: 'input', answer: String(d * k + c), explain: [`The terms go up by ${d} each time, so the rule starts with ${d}n.`, `${d} × 1 = ${d}, but the first term is ${terms[0]}, so adjust by ${c >= 0 ? '+' + c : c}. Rule: ${d}n ${c >= 0 ? '+ ' + c : '− ' + (-c)}.`, `${k}th term: ${d} × ${k} ${c >= 0 ? '+ ' + c : '− ' + (-c)} = <b>${d * k + c}</b>.`], target: 60 });
    }
  },
  {
    id: 'm-measures', title: 'Measures, time & money', strand: 'Measurement',
    lesson: {
      ideas: ['1 km = 1,000 m, 1 m = 100 cm, 1 kg = 1,000 g, 1 litre = 1,000 ml.', 'Time is NOT decimal: 60 minutes in an hour, so count on to the next hour first.', '24-hour clock: add 12 to afternoon hours (3 pm = 15:00).'],
      tip: 'For time differences, count up to the next o\'clock, then whole hours, then the rest.'
    },
    gen() {
      const t = S(pick(['convert', 'time', 'money']));
      if (t === 'convert') { const [big, small, f] = pick([['km', 'm', 1000], ['m', 'cm', 100], ['kg', 'g', 1000], ['litres', 'ml', 1000]]); const v = R(11, 99) / 10; return Q({ prompt: `How many <b>${small}</b> are in <b>${v} ${big}</b>?`, type: 'input', answer: String(Math.round(v * f)), explain: [`1 ${big.replace(/s$/, '')} = ${fmt(f)} ${small}.`, `Multiply: ${v} × ${fmt(f)} = <b>${fmt(Math.round(v * f))} ${small}</b>.`], target: 35 }); }
      if (t === 'time') { const h = R(8, 15), m = pick([5, 10, 15, 20, 35, 40, 45, 50]); const dur = R(35, 170); const end = h * 60 + m + dur; const eh = Math.floor(end / 60), em = end % 60; const pad = x => String(x).padStart(2, '0');
        return Q({ diagram: { type: 'timeline', h, m, eh, em }, prompt: `A film starts at <b>${pad(h)}:${pad(m)}</b> and finishes at <b>${pad(eh)}:${pad(em)}</b>. How long is the film in <b>minutes</b>?`, type: 'input', answer: String(dur), explain: [`Count up to the next o'clock: ${pad(h)}:${pad(m)} → ${pad(h + 1)}:00 is ${60 - m} minutes.`, `Then ${pad(h + 1)}:00 → ${pad(eh)}:00 is ${eh - h - 1} hour(s) = ${(eh - h - 1) * 60} minutes, then ${em} more minutes.`, `Total: ${60 - m} + ${(eh - h - 1) * 60} + ${em} = <b>${dur} minutes</b>.`], target: 60 }); }
      const items = [['pencil', R(15, 60)], ['ruler', R(40, 120)], ['rubber', R(20, 70)]]; const q = items.map(() => R(1, 4)); const tot = items.reduce((s, it, i) => s + it[1] * q[i], 0); const paid = Math.ceil(tot / 500) * 500;
      return Q({ prompt: `Sam buys ${items.map((it, i) => `${q[i]} ${it[0]}${q[i] > 1 ? 's' : ''} at ${it[1]}p each`).join(', ')}. He pays with <b>£${paid / 100}</b>. How much change does he get, in pence?`, type: 'input', answer: String(paid - tot), explain: [...items.map((it, i) => `${q[i]} × ${it[1]}p = ${q[i] * it[1]}p`), `Total: ${tot}p. £${paid / 100} = ${paid}p.`, `Change: ${paid} − ${tot} = <b>${paid - tot}p</b>.`], target: 75 });
    }
  },
  {
    id: 'm-geometry', title: 'Angles & shapes', strand: 'Geometry',
    lesson: {
      ideas: ['Angles on a straight line add to 180°. Angles round a point add to 360°.', 'Angles in a triangle add to 180°; in a quadrilateral 360°.', 'Interior angles of a polygon: (sides − 2) × 180°.'],
      tip: 'Mark every angle you know on the diagram before you calculate anything.'
    },
    gen() {
      const t = S(pick(['tri', 'line', 'poly', 'iso']));
      if (t === 'tri') { const a = R(30, 90), b = R(20, 150 - a); return Q({ diagram: { type: 'tri-angles', a, b }, prompt: `Two angles in a triangle are <b>${a}°</b> and <b>${b}°</b>. What is the third angle?`, type: 'input', answer: String(180 - a - b), visual: triSvg(a, b), explain: [`Angles in a triangle add up to 180°.`, `${a} + ${b} = ${a + b}.`, `180 − ${a + b} = <b>${180 - a - b}°</b>.`], target: 35 }); }
      if (t === 'line') { const a = R(20, 160); return Q({ diagram: { type: 'line-angles', a }, prompt: `Angle x and an angle of <b>${a}°</b> sit together on a straight line. What is x?`, type: 'input', answer: String(180 - a), explain: [`Angles on a straight line add up to 180°.`, `x = 180 − ${a} = <b>${180 - a}°</b>.`], target: 25 }); }
      if (t === 'iso') { const top = R(20, 140) & ~1; return Q({ diagram: { type: 'iso', top }, prompt: `An isosceles triangle has a top angle of <b>${top}°</b>. What size is each of the two equal base angles?`, type: 'input', answer: String((180 - top) / 2), explain: [`The two base angles of an isosceles triangle are equal.`, `They share 180 − ${top} = ${180 - top}°.`, `Each is ${180 - top} ÷ 2 = <b>${(180 - top) / 2}°</b>.`], target: 40 }); }
      const [n, name] = pick([[5, 'pentagon'], [6, 'hexagon'], [8, 'octagon'], [10, 'decagon']]);
      return Q({ diagram: { type: 'polygon', n, name }, prompt: `What is the size of each interior angle of a <b>regular ${name}</b>?`, mis: { [360 / n]: 'Uses the exterior angle instead of the interior angle', [(n - 2) * 180]: 'Gives the total of all the angles, not each one' }, ...mc((n - 2) * 180 / n, [360 / n, (n - 2) * 180, 180 - 360 / n + 10, 120, 108, 135].filter(x => x !== (n - 2) * 180 / n)), explain: [`A ${name} has ${n} sides. Total of interior angles = (${n} − 2) × 180 = ${(n - 2) * 180}°.`, `It is regular, so share equally: ${(n - 2) * 180} ÷ ${n} = <b>${(n - 2) * 180 / n}°</b>.`], target: 50 });
    }
  },
  {
    id: 'm-area', title: 'Perimeter, area & volume', strand: 'Geometry',
    lesson: {
      ideas: ['Perimeter is the distance all the way round — add every side.', 'Area of a rectangle = length × width. Triangle = ½ × base × height.', 'Volume of a cuboid = length × width × height (cubic units).'],
      tip: 'For L-shapes, split into two rectangles. Find any missing sides first.'
    },
    gen() {
      const t = S(pick(['rect', 'tri', 'vol', 'lshape']));
      if (t === 'rect') { const l = R(4, 25), w = R(3, 15); const askP = Math.random() < .5; return Q({ diagram: { type: 'rect', l, w, ask: askP ? 'perimeter' : 'area' }, prompt: `A rectangle is <b>${l} cm</b> long and <b>${w} cm</b> wide. What is its <b>${askP ? 'perimeter' : 'area'}</b>?`, type: 'input', answer: String(askP ? 2 * (l + w) : l * w), explain: askP ? [`Perimeter = add all four sides.`, `${l} + ${w} + ${l} + ${w} = <b>${2 * (l + w)} cm</b>.`] : [`Area = length × width.`, `${l} × ${w} = <b>${l * w} cm²</b>.`], target: 30 }); }
      if (t === 'tri') { const b = R(2, 12) * 2, h = R(3, 15); return Q({ diagram: { type: 'tri-area', b, h }, prompt: `A triangle has a base of <b>${b} cm</b> and a perpendicular height of <b>${h} cm</b>. What is its area in cm²?`, type: 'input', answer: String(b * h / 2), explain: [`Area of a triangle = ½ × base × height.`, `${b} × ${h} = ${b * h}, then halve it: <b>${b * h / 2} cm²</b>.`], target: 35 }); }
      if (t === 'vol') { const a = R(2, 10), b = R(2, 8), c = R(2, 6); return Q({ diagram: { type: 'cuboid', a, b, c }, prompt: `A box is <b>${a} cm</b> by <b>${b} cm</b> by <b>${c} cm</b>. What is its volume in cm³?`, type: 'input', answer: String(a * b * c), explain: [`Volume = length × width × height.`, `${a} × ${b} = ${a * b}, then × ${c} = <b>${a * b * c} cm³</b>.`], target: 35 }); }
      const W = R(8, 14), H = R(8, 12), cw = R(2, W - 4), ch = R(2, H - 4);
      const ans = W * H - cw * ch, aA = (W - cw) * H, aB = cw * (H - ch);
      return Q({ diagram: { type: 'lshape', W, H, cw, ch }, prompt: `An L-shape is a <b>${W} cm × ${H} cm</b> rectangle with a <b>${cw} cm × ${ch} cm</b> rectangle cut from one corner. What is its area in cm²?`, type: 'input', answer: String(ans),
        mis: { [String(W * H)]: 'Forgets to remove the cut-out corner', [String(W * H + cw * ch)]: 'Adds the cut-out instead of taking it away', [String(2 * (W + H))]: 'Finds the perimeter instead of the area' },
        explain: [`Split the L-shape into two rectangles, <b>A</b> and <b>B</b>, with a dashed line.`, `Find the missing sides. A is ${W - cw} cm wide (${W} − ${cw}) and ${H} cm tall. B is ${cw} cm wide and ${H - ch} cm tall (${H} − ${ch}).`, `Area of A: ${W - cw} × ${H} = ${aA} cm².`, `Area of B: ${cw} × ${H - ch} = ${aB} cm².`, `Add the two areas: ${aA} + ${aB} = <b>${ans} cm²</b>. Check another way: ${W} × ${H} − ${cw} × ${ch} = ${ans} ✓`], target: 75 });
    }
  },
  {
    id: 'm-statistics', title: 'Statistics & data', strand: 'Statistics',
    lesson: {
      ideas: ['Mean = total ÷ how many numbers.', 'Median = the middle value when the numbers are in order.', 'Mode = the most common value. Range = biggest − smallest.'],
      tip: 'Always put the numbers in order first — it helps with median, mode and range.'
    },
    gen() {
      const n = pick([5, 5, 7]); let nums = Array.from({ length: n }, () => R(2, 30)); const t = S(pick(['mean', 'median', 'range']));
      if (t === 'mean') { const tot = nums.reduce((a, b) => a + b, 0); const fix = (n - tot % n) % n; nums[0] += fix; const T = tot + fix; return Q({ diagram: { type: 'bars', nums: nums.slice(), kind: 'mean' }, prompt: `Find the <b>mean</b> of: ${nums.join(', ')}`, type: 'input', answer: String(T / n), explain: [`Add them up: ${nums.join(' + ')} = ${T}.`, `Divide by how many there are (${n}): ${T} ÷ ${n} = <b>${T / n}</b>.`], target: 50 }); }
      const s = nums.slice().sort((a, b) => a - b);
      if (t === 'median') return Q({ diagram: { type: 'bars', nums: nums.slice(), kind: 'median' }, prompt: `Find the <b>median</b> of: ${nums.join(', ')}`, mis: { [nums[(n - 1) / 2]]: 'Forgets to put the numbers in order first', [Math.round(s.reduce((a, b) => a + b, 0) / n)]: 'Confuses the median with the mean', [s[n - 1] - s[0]]: 'Confuses the median with the range' }, ...mc(s[(n - 1) / 2], [nums[(n - 1) / 2], Math.round(s.reduce((a, b) => a + b, 0) / n), s[n - 1] - s[0], s[(n - 1) / 2 + 1], s[(n - 1) / 2 - 1], s[(n - 1) / 2] + 1, s[(n - 1) / 2] + 2, s[(n - 1) / 2] - 1]), explain: [`Put them in order: ${s.join(', ')}.`, `The middle one (position ${(n + 1) / 2}) is <b>${s[(n - 1) / 2]}</b>.`], target: 40 });
      return Q({ diagram: { type: 'bars', nums: nums.slice(), kind: 'range' }, prompt: `Find the <b>range</b> of: ${nums.join(', ')}`, type: 'input', answer: String(s[n - 1] - s[0]), explain: [`Biggest: ${s[n - 1]}. Smallest: ${s[0]}.`, `Range = ${s[n - 1]} − ${s[0]} = <b>${s[n - 1] - s[0]}</b>.`], target: 30 });
    }
  },
  {
    id: 'm-problem-solving', title: 'Multi-step problem solving', strand: 'Problem solving',
    lesson: {
      ideas: ['Read the whole question twice. Underline what you are asked to find.', 'Break it into small steps and write each step down.', 'Check the units and whether your answer is sensible.'],
      tip: 'RUCSAC: Read, Understand, Choose, Solve, Answer, Check.'
    },
    gen() {
      const t = S(pick(['age', 'bus', 'reverse']));
      if (t === 'age') { const k = R(3, 5), s = R(4, 10), y = R(2, 8); return Q({ diagram: { type: 'compare', k, s, y, names: ['Mum', 'Ella'] }, prompt: `Mum is <b>${k} times</b> as old as Ella. Ella is ${s}. How old will Mum be in <b>${y}</b> years?`, type: 'input', answer: String(k * s + y), explain: [`Mum now: ${k} × ${s} = ${k * s}.`, `In ${y} years: ${k * s} + ${y} = <b>${k * s + y}</b>.`], target: 45 }); }
      if (t === 'bus') { const per = pick([29, 33, 45, 52]), kids = R(100, 400); const buses = Math.ceil(kids / per); return Q({ diagram: { type: 'groups', kids, per, buses }, prompt: `<b>${kids}</b> children go on a school trip. Each coach holds <b>${per}</b>. How many coaches are needed?`, type: 'input', answer: String(buses), explain: [`${kids} ÷ ${per} = ${(kids / per).toFixed(2)}.`, `You can't have part of a coach and nobody can be left behind, so round <b>up</b>: <b>${buses}</b> coaches.`], target: 50 }); }
      const x = R(3, 20), a = R(2, 5), b = R(3, 20); return Q({ diagram: { type: 'flow', a, b, out: a * x + b }, prompt: `I think of a number, multiply it by <b>${a}</b>, then add <b>${b}</b>. The answer is <b>${a * x + b}</b>. What was my number?`, type: 'input', answer: String(x), explain: [`Work backwards using inverses.`, `Undo "+ ${b}": ${a * x + b} − ${b} = ${a * x}.`, `Undo "× ${a}": ${a * x} ÷ ${a} = <b>${x}</b>.`], target: 45 });
    }
  },
  {
    id: 'm-arithmetic', title: 'Arithmetic (SATs Paper 1)', strand: 'Arithmetic', sats: true,
    lesson: {
      ideas: ['Long multiplication: multiply by the ones, then by the tens (remember the zero placeholder), then add the two rows.', 'Long division: work out multiples of the divisor first, then subtract chunks or use the bus-stop method.', 'Order of operations: brackets first, then × and ÷, then + and −.'],
      tip: 'In the arithmetic paper, show your working: a mark can still be given for the right method even if one digit slips.'
    },
    gen(level = 2) {
      const t = S(level === 1 ? pick(['longmult', 'decimal', 'order', 'fracmul']) : pick(['longmult', 'longdiv', 'fracmul', 'fracdiv', 'decimal', 'percent', 'order']));
      if (t === 'longmult') {
        const a = level === 1 ? R(23, 99) : R(124, level > 2 ? 4999 : 999), b = R(12, level > 2 ? 89 : 49); const tb = Math.floor(b / 10) * 10, ob = b % 10;
        return Q({ diagram: { type: 'grid-mult', a: b, b: a }, prompt: `Calculate <b>${fmt(a)} × ${b}</b>`, type: 'input', answer: String(a * b),
          mis: { [String(a * ob + a * Math.floor(b / 10))]: 'Forgets the zero placeholder when multiplying by the tens', [String(a * b + a * ob)]: 'Adds a row twice' },
          explain: [`Split ${b} into ${tb} and ${ob}.`, `${fmt(a)} × ${tb} = ${fmt(a * tb)} and ${fmt(a)} × ${ob} = ${fmt(a * ob)}.`, `Add the two rows: ${fmt(a * tb)} + ${fmt(a * ob)} = <b>${fmt(a * b)}</b>.`], target: 75 });
      }
      if (t === 'longdiv') {
        const d = R(11, level > 2 ? 36 : 25), q = R(level > 2 ? 102 : 21, level > 2 ? 399 : 99), n = d * q;
        return Q({ prompt: `Calculate <b>${fmt(n)} ÷ ${d}</b>`, type: 'input', answer: String(q),
          explain: [`Write out some multiples of ${d}: ${[1, 2, 3, 4, 5, 10].map(k => `${k}×${d}=${k * d}`).join(', ')}.`, `Work left to right: how many ${d}s go into each part of ${fmt(n)}, carrying the remainder.`, `${fmt(n)} ÷ ${d} = <b>${q}</b>. Check: ${q} × ${d} = ${fmt(n)} ✓`], target: 90 });
      }
      if (t === 'fracmul') {
        const a = R(1, 4), b = R(a + 1, 7), c = R(1, 5), d = R(c + 1, 9); const top = a * c, bot = b * d, g = gcd(top, bot);
        return Q({ prompt: `Calculate ${frac(a, b)} × ${frac(c, d)}. Give your answer in its simplest form.`, type: 'input', answer: `${top / g}/${bot / g}`, accept: [`${top}/${bot}`],
          mis: { [`${a + c}/${b + d}`]: 'Adds the tops and bottoms instead of multiplying', [`${a * d}/${b * c}`]: 'Flips a fraction when multiplying (that\'s for dividing)' },
          explain: [`Multiply the numerators: ${a} × ${c} = ${top}.`, `Multiply the denominators: ${b} × ${d} = ${bot}.`, `${top}/${bot}${g > 1 ? ` simplifies (÷${g}) to <b>${top / g}/${bot / g}</b>` : ` is already in its simplest form: <b>${top}/${bot}</b>`}.`], target: 50 });
      }
      if (t === 'fracdiv') {
        const a = R(1, 6), b = R(a + 1, 9), w = R(2, 5); const bot = b * w, g = gcd(a, bot);
        return Q({ prompt: `Calculate ${frac(a, b)} ÷ ${w}. Give your answer in its simplest form.`, type: 'input', answer: `${a / g}/${bot / g}`, accept: [`${a}/${bot}`],
          mis: { [`${a * w}/${b}`]: 'Multiplies instead of dividing' },
          explain: [`Dividing by ${w} is the same as multiplying by 1/${w}.`, `${a}/${b} × 1/${w} = ${a}/${bot}.`, `${g > 1 ? `Simplify (÷${g}): ` : ''}<b>${a / g}/${bot / g}</b>.`], target: 45 });
      }
      if (t === 'decimal') {
        const k = pick(['mul', 'sub', 'add']);
        if (k === 'mul') { const a = R(12, 99) / 10, b = R(3, 9); const ans = Math.round(a * b * 10) / 10; return Q({ prompt: `Calculate <b>${a} × ${b}</b>`, type: 'input', answer: String(ans), explain: [`Ignore the decimal point: ${a * 10} × ${b} = ${Math.round(a * 10 * b)}.`, `There was one decimal place, so put it back: <b>${ans}</b>.`, `Estimate check: about ${Math.round(a)} × ${b} = ${Math.round(a) * b} ✓`], target: 45 }); }
        const a = R(500, 2999) / 100, b = R(105, 1999) / 100; const big = Math.max(a, b), small = Math.min(a, b);
        const ans = k === 'sub' ? Math.round((big - small) * 100) / 100 : Math.round((a + b) * 100) / 100;
        return Q({ diagram: null, prompt: `Calculate <b>${big.toFixed(2)} ${k === 'sub' ? '−' : '+'} ${small.toFixed(2)}</b>`, type: 'input', answer: String(ans), accept: [ans.toFixed(2)],
          explain: [`Line up the decimal points, one under the other.`, `${k === 'sub' ? 'Subtract' : 'Add'} column by column from the right, ${k === 'sub' ? 'exchanging' : 'carrying'} where needed.`, `${big.toFixed(2)} ${k === 'sub' ? '−' : '+'} ${small.toFixed(2)} = <b>${ans.toFixed(2)}</b>.`], target: 50 });
      }
      if (t === 'percent') {
        const p = pick([5, 15, 20, 25, 35, 45, 60, 75]), base = R(4, 48) * 20; const ans = base * p / 100;
        return Q({ diagram: { type: 'pct-bar', p, base }, prompt: `Calculate <b>${p}% of ${base}</b>`, type: 'input', answer: String(ans), explain: [`10% of ${base} = ${base / 10}.`, p % 10 === 5 ? `5% is half of 10% = ${base / 20}.` : `${p}% = ${p / 10} lots of 10%.`, `So ${p}% of ${base} = <b>${fmt(ans)}</b>.`], target: 45 });
      }
      const a = R(2, 12), b = R(2, 9), c = R(2, 9); const form = pick(['a+b×c', '(a+b)×c', 'a×c−b']);
      const ans = form === 'a+b×c' ? a + b * c : form === '(a+b)×c' ? (a + b) * c : a * c - b; const str = form.replace('a', a).replace('b', b).replace('c', c);
      return Q({ prompt: `Calculate <b>${str}</b>`, type: 'input', answer: String(ans), mis: form === 'a+b×c' ? { [String((a + b) * c)]: 'Works left to right instead of doing × first' } : {},
        explain: [`Order of operations: brackets first, then × and ÷, then + and −.`, form === 'a+b×c' ? `${b} × ${c} = ${b * c} first.` : form === '(a+b)×c' ? `Brackets first: ${a} + ${b} = ${a + b}.` : `${a} × ${c} = ${a * c} first.`, `Then finish: <b>${ans}</b>.`], target: 35 });
    }
  }
];

function fac(n) { const f = []; for (let i = 1; i <= n; i++) if (n % i === 0) f.push(i); return f; }
function triSvg(a, b) {
  return `<svg viewBox="0 0 220 130" width="220" class="geo" role="img" aria-label="Triangle"><polygon points="20,115 200,115 ${70 + b / 3},18" class="geo-shape"/><text x="38" y="108" class="geo-t">${a}°</text><text x="165" y="108" class="geo-t">${b}°</text><text x="${62 + b / 3}" y="45" class="geo-t">?</text></svg>`;
}

// Word problems: the same skills in many contexts and wordings (see maths-words.js).
for (const t of MATHS) {
  const W = WORD_PROBLEMS[t.id]; if (!W) continue; const base = t.gen;
  t.gen = function (level = 2) {
    const ok = W.filter((g, i) => (WORD_MIN[t.id]?.[i] || 1) <= level); // only word problems suited to this level
    if (ok.length && Math.random() < WORD_SHARE[t.id]) for (let i = 0; i < 8; i++) { const q = pick(ok)(level); if (q) { S(q.sub); return Q(q); } }
    return base.call(this, level);
  };
}

// Position and direction
import { POSITION } from './maths-position.js';
MATHS.push(...POSITION);
