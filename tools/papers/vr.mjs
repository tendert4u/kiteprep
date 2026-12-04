// 11+ Verbal Reasoning practice papers (multiple choice, A–E). 60 questions in 45 minutes: twelve question
// types, five of each, each type introduced by a worked example. Word questions come from the KitePrep banks in
// vr-banks.mjs (no item is used twice across the ten papers); the other types are generated and checked in code,
// including a brute-force check that every logic puzzle has exactly one answer.
import { rng, shell, cover, answerSheet, keyTable, esc } from './lib.mjs';
import { SYN, ANT, COMP, ODD, ANA, HID, HID_EXTRA } from './vr-banks.mjs';

export const NAME = 'Verbal Reasoning';
export const ANSWERS = 'Answers and explanations';
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', L = i => AZ[((i % 26) + 26) % 26], I = c => AZ.indexOf(c);
const LET = 'ABCDE';
const NAMES = ['Asha', 'Ben', 'Cara', 'Dev', 'Emil', 'Fay', 'Gus', 'Hana', 'Ivo', 'Jade', 'Kit', 'Lola', 'Milo', 'Nell', 'Omar', 'Pia', 'Raf', 'Suki', 'Tom', 'Vera'];

/** Put the right answer among the distractors in a random position. */
function mc(r, answer, wrong) {
  const opts = r.shuffle([answer, ...wrong.slice(0, 4)]);
  if (new Set(opts.map(String)).size !== 5) throw new Error('duplicate options: ' + opts.join(','));
  return { opts, key: LET[opts.indexOf(answer)] };
}
const take = (bank, no, k) => bank.slice((no - 1) * 5 + k, (no - 1) * 5 + k + 1)[0]; // item k (0–4) for paper no

// ── word types ────────────────────────────────────────────────────────────
const word = {
  hidden: (r, no, k) => {
    const [sent, ans] = take(HID, no, k).split('|'); const letters = sent.toLowerCase().replace(/[^a-z ]/g, '');
    const crosses = w => { const flat = letters.replace(/ /g, ''); const bounds = []; let p = 0; for (const t of letters.split(' ')) { p += t.length; bounds.push(p); }
      for (let i = flat.indexOf(w); i >= 0; i = flat.indexOf(w, i + 1)) if (bounds.some(b => b > i && b < i + w.length)) return true; return false; };
    if (!crosses(ans)) throw new Error(`hidden word ${ans} not found across a boundary in “${sent}”`);
    const flat = letters.replace(/ /g, ''); const pool = r.shuffle([...new Set([...HID.map(h => h.split('|')[1]), ...HID_EXTRA])].filter(w => w !== ans && !flat.includes(w)));
    const { opts, key } = mc(r, ans, pool);
    const at = letters.split(' '); let shown = '';
    for (let i = 0; i < at.length - 1; i++) { const a = at[i], b = at[i + 1], j = (a + b).indexOf(ans); if (j >= 0 && j < a.length && j + 4 > a.length) { const cut = a.length - j; shown = `${a.slice(0, j)}<u><b>${a.slice(j)}</b></u> <u><b>${b.slice(0, 4 - cut)}</b></u>${b.slice(4 - cut)}`; break; } }
    return { q: `<i>${esc(sent)}</i>`, opts, key, why: `Look across the words “${shown}”: the underlined letters spell <b>${ans}</b>.` };
  },
  syn: (r, no, k) => { const [w, a, d] = take(SYN, no, k).split('|'); const { opts, key } = mc(r, a, d.split(',')); return { q: `<b>${w}</b>`, opts, key, why: `“${w}” means much the same as “${a}”.` }; },
  ant: (r, no, k) => { const [w, a, d] = take(ANT, no, k).split('|'); const { opts, key } = mc(r, a, d.split(',')); return { q: `<b>${w}</b>`, opts, key, why: `The opposite of “${w}” is “${a}”. The other words mean something similar to “${w}” or are not opposites.` }; },
  comp: (r, no, k) => { const [a, ends, d] = take(COMP, no, k).split('|'); const e = ends.split(','); const { opts, key } = mc(r, a, d.split(',')); return { q: `( ? ) <b>${e.join(' &nbsp; ')}</b>`, opts, key, why: `“${a}” makes ${e.map(x => a + x).join(', ')}.` }; },
  odd: (r, no, k) => { const [w, two, why] = take(ODD, no, k).split('|'); const ws = r.shuffle(w.split(',')); const pair = two.split(','); const t = pair.join(' and ');
    // options are pairs of words; the answer is the odd pair, the others are plausible wrong pairs
    const others = ws.filter(x => !pair.includes(x)); const wrong = r.shuffle([[others[0], others[1]], [others[0], pair[0]], [pair[1], others[2]], [others[1], others[2]], [others[2], pair[0]]].map(p => p.join(' and ')));
    const { opts, key } = mc(r, t, wrong.filter(x => x !== t)); return { q: ws.join(' &nbsp; '), opts, key, why: `${why[0].toUpperCase() + why.slice(1)}.` }; },
  ana: (r, no, k) => { const [rel, d, why] = take(ANA, no, k).split('|'); const [[a, b], [c, ans]] = rel.split('::').map(x => x.split(':')); const { opts, key } = mc(r, ans, d.split(','));
    return { q: `<b>${a}</b> is to <b>${b}</b> as <b>${c}</b> is to ( ? )`, opts, key, why: `The link is: ${why}. ${a} → ${b}, so ${c} → <b>${ans}</b>.` }; },
};

// ── generated types ───────────────────────────────────────────────────────
const gen = {
  letterSeries: (r) => {
    const kind = r.pick(['pair', 'single', 'pairMixed']);
    if (kind === 'single') { const s = r.R(0, 25), d = r.pick([2, 3, 4, 5, -2, -3]), inc = r.pick([0, 1]); const seq = []; let x = s, dd = d; for (let i = 0; i < 6; i++) { seq.push(L(x)); x += dd; dd += inc * Math.sign(d); }
      const ans = seq[5]; const wrong = [L(I(ans) + 1), L(I(ans) - 1), L(I(ans) + 2), L(I(ans) - 2), L(I(ans) + 3)].filter(w => w !== ans);
      const { opts, key } = mc(r, ans, wrong); return { q: `${seq.slice(0, 5).join(' &nbsp; ')} &nbsp; ( ? )`, opts, key, why: inc ? `The steps grow by one each time (${d > 0 ? '+' : '−'}${Math.abs(d)}, ${d > 0 ? '+' : '−'}${Math.abs(d) + 1}, …), wrapping round the alphabet where needed. Next: <b>${ans}</b>.` : `Each letter moves ${Math.abs(d)} place${Math.abs(d) > 1 ? 's' : ''} ${d > 0 ? 'forward' : 'back'} in the alphabet (wrapping from Z to A). Next: <b>${ans}</b>.` }; }
    const s1 = r.R(0, 25), d1 = r.pick([1, 2, 3, -1, -2]), s2 = r.R(0, 25), d2 = kind === 'pair' ? d1 : r.pick([2, 3, 4, -3, -1].filter(v => v !== d1));
    const term = i => L(s1 + i * d1) + L(s2 + i * d2); const seq = [0, 1, 2, 3, 4].map(term); const ans = seq[4];
    const wrong = [L(s1 + 4 * d1 + 1) + L(s2 + 4 * d2), L(s1 + 4 * d1) + L(s2 + 4 * d2 - 1), L(s2 + 4 * d2) + L(s1 + 4 * d1), L(s1 + 3 * d1 + 1) + L(s2 + 4 * d2 + 1), L(s1 + 4 * d1 - 1) + L(s2 + 4 * d2 + 1)].filter(w => w !== ans);
    const { opts, key } = mc(r, ans, [...new Set(wrong)]);
    return { q: `${seq.slice(0, 4).join(' &nbsp; ')} &nbsp; ( ? )`, opts, key, why: `Look at each letter separately. First letters: ${seq.map(p => p[0]).slice(0, 4).join(', ')} (${d1 > 0 ? '+' : '−'}${Math.abs(d1)} each time). Second letters: ${seq.map(p => p[1]).slice(0, 4).join(', ')} (${d2 > 0 ? '+' : '−'}${Math.abs(d2)} each time). Next: <b>${ans}</b>.` };
  },
  letterCode: (r) => {
    const words = ['LAMP', 'FROG', 'MINT', 'CAKE', 'BOAT', 'DUSK', 'PLUM', 'WING', 'SHIP', 'TRAY', 'BELT', 'CORN', 'FISH', 'GOLD', 'HAWK', 'JUMP', 'KNOT', 'MILK', 'NEST', 'ROPE', 'SALT', 'TIDE', 'VASE', 'WOLF', 'BARN', 'CLAY', 'DRUM', 'FERN'];
    const [w1, w2] = r.sample(words, 2); const mode = r.pick(['shift', 'shift', 'alt', 'mirror']); const k = r.pick([1, 2, 3, -1, -2]);
    const enc = w => w.split('').map((c, i) => mode === 'mirror' ? L(25 - I(c)) : L(I(c) + (mode === 'alt' ? (i % 2 ? -k : k) : k))).join('');
    const decode = r.next() < .4; const ans = decode ? w2 : enc(w2);
    const near = s => s.split('').map((c, i) => i === r.R(0, 3) ? L(I(c) + r.pick([1, -1])) : c).join('');
    const wrong = new Set(); while (wrong.size < 4) { const x = near(ans); if (x !== ans) wrong.add(x); }
    const { opts, key } = mc(r, ans, [...wrong]);
    const rule = mode === 'mirror' ? 'each letter is swapped for its “mirror” letter in the alphabet (A↔Z, B↔Y, C↔X …)' : mode === 'alt' ? `the 1st and 3rd letters move ${Math.abs(k)} ${k > 0 ? 'forward' : 'back'}, and the 2nd and 4th letters move ${Math.abs(k)} ${k > 0 ? 'back' : 'forward'}` : `each letter moves ${Math.abs(k)} place${Math.abs(k) > 1 ? 's' : ''} ${k > 0 ? 'forward' : 'back'} in the alphabet`;
    return { q: decode ? `If the code for <b>${w1}</b> is <b>${enc(w1)}</b>, what does <b>${enc(w2)}</b> stand for?` : `If the code for <b>${w1}</b> is <b>${enc(w1)}</b>, what is the code for <b>${w2}</b>?`, opts, key, why: `Compare ${w1} with ${enc(w1)}: ${rule}. ${decode ? `Work backwards from ${enc(w2)} to get <b>${w2}</b>.` : `So ${w2} becomes <b>${enc(w2)}</b>.`}` };
  },
  numSeries: (r) => {
    const kind = r.pick(['lin', 'grow', 'mul', 'alt', 'sq', 'fib']); let s, rule;
    if (kind === 'lin') { const a = r.R(2, 40), d = r.pick([3, 4, 6, 7, 9, 11, -4, -6]); s = [0, 1, 2, 3, 4, 5].map(i => a + i * d + (d < 0 ? 50 : 0)); rule = `${d > 0 ? 'add' : 'subtract'} ${Math.abs(d)} each time`; }
    else if (kind === 'grow') { const a = r.R(1, 12), d = r.R(1, 4); rule = `the differences go up by 1 each time (+${d}, +${d + 1}, +${d + 2} …)`; s = [a]; for (let i = 0; i < 5; i++) s.push(s[i] + d + i); }
    else if (kind === 'mul') { const a = r.R(1, 5), m = r.pick([2, 3]); s = [a]; for (let i = 0; i < 5; i++) s.push(s[i] * m); rule = `multiply by ${m} each time`; }
    else if (kind === 'alt') { const a = r.R(10, 30), b = r.R(1, 9), p = r.R(2, 5), q = r.R(1, 4); s = []; for (let i = 0; i < 6; i++) s.push(i % 2 ? b + (i - 1) / 2 * q : a + i / 2 * p); rule = `two sequences are mixed together: ${s.filter((_, i) => !(i % 2)).join(', ')} (+${p}) and ${s.filter((_, i) => i % 2).join(', ')} (+${q})`; }
    else if (kind === 'sq') { const o = r.R(1, 6), c = r.pick([0, 1, -1]); s = [0, 1, 2, 3, 4, 5].map(i => (i + o) ** 2 + c); rule = `square numbers${c ? ` ${c > 0 ? 'plus' : 'minus'} 1` : ''}: ${o}², ${o + 1}², ${o + 2}² …`; }
    else { const a = r.R(1, 4), b = r.R(2, 6); s = [a, b]; for (let i = 2; i < 6; i++) s.push(s[i - 1] + s[i - 2]); rule = 'add the two previous numbers to get the next'; }
    const ans = s[5]; const wrong = [ans + 1, ans - 1, ans + 2, ans - 2, ans + (s[5] - s[4]), ans - 3].filter(v => v !== ans && v >= 0);
    const { opts, key } = mc(r, ans, [...new Set(wrong)]);
    return { q: `${s.slice(0, 5).join(' &nbsp; ')} &nbsp; ( ? )`, opts, key, why: `Rule: ${rule}. The next number is <b>${ans}</b>.` };
  },
  letterSum: (r) => {
    for (;;) { const vals = r.shuffle([2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 18, 20, 24]).slice(0, 5); const v = {}; LET.split('').forEach((c, i) => (v[c] = vals[i]));
      const [x, y, z] = r.shuffle(LET.split('')).slice(0, 3); const form = r.pick(['x*y-z', 'x+y-z', 'x*y/z', '(x+y)/z', 'x*y+z']);
      const val = eval(form.replace('x', v[x]).replace('y', v[y]).replace('z', v[z])); const hit = LET.split('').filter(c => v[c] === val);
      if (hit.length !== 1) continue; const shown = form.replace('x', x).replace('y', y).replace('z', z).replace(/\*/g, ' × ').replace(/\//g, ' ÷ ').replace(/\+/g, ' + ').replace(/-/g, ' − ');
      return { q: `If A = ${v.A}, B = ${v.B}, C = ${v.C}, D = ${v.D} and E = ${v.E}, what is the answer to this sum written as a letter?<br><b>${shown} = ( ? )</b>`, opts: [...LET], key: hit[0], why: `Replace the letters with numbers: ${form.replace('x', v[x]).replace('y', v[y]).replace('z', v[z]).replace(/\*/g, ' × ').replace(/\//g, ' ÷ ').replace(/\+/g, ' + ').replace(/-/g, ' − ')} = ${val}, and ${val} is <b>${hit[0]}</b>.` }; }
  },
  brackets: (r) => {
    const rules = [[(a, b) => a + b, 'the middle number is the sum of the outside numbers'], [(a, b) => a * b, 'the middle number is the product of the outside numbers'], [(a, b) => a * 2 + b, 'double the first number, then add the second'], [(a, b) => (a + b) * 2, 'add the outside numbers, then double'], [(a, b) => a * b - a, 'multiply the outside numbers, then subtract the first'], [(a, b) => a * a - b, 'square the first number, then subtract the second']];
    const [f, desc] = r.pick(rules); const ps = [0, 1, 2].map(() => [r.R(2, 9), r.R(2, 9)]); const ans = f(...ps[2]);
    const wrong = [ans + 1, ans - 1, ans + 2, ps[2][0] + ps[2][1] === ans ? ans + 3 : ps[2][0] + ps[2][1], ps[2][0] * ps[2][1] === ans ? ans - 2 : ps[2][0] * ps[2][1]].filter(v => v !== ans && v > 0);
    const { opts, key } = mc(r, ans, [...new Set(wrong)]);
    return { q: `(${ps[0][0]} [${f(...ps[0])}] ${ps[0][1]}) &nbsp;&nbsp; (${ps[1][0]} [${f(...ps[1])}] ${ps[1][1]}) &nbsp;&nbsp; (${ps[2][0]} [ ? ] ${ps[2][1]})`, opts, key, why: `In each bracket, ${desc}: e.g. ${ps[0][0]} and ${ps[0][1]} give ${f(...ps[0])}. So ${ps[2][0]} and ${ps[2][1]} give <b>${ans}</b>.` };
  },
  logic: (r, no, k) => {
    const t = (no + k) % 3;
    if (t === 0) { // ordering: find the unique order from clues, brute force
      const ppl = r.sample(NAMES, 5); const prop = r.pick([['taller', 'tallest', 'shortest'], ['older', 'oldest', 'youngest'], ['faster', 'fastest', 'slowest']]);
      for (;;) { const order = r.shuffle(ppl); const clues = []; const all = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if (i < j) all.push([order[i], order[j]]);
        for (const c of r.shuffle(all)) { clues.push(c); const sols = perms(ppl).filter(p => clues.every(([a, b]) => p.indexOf(a) < p.indexOf(b))); if (sols.length === 1) break; }
        if (clues.length > 6) continue;
        const askPos = r.pick([1, 2, 3]); const ans = order[askPos]; const ord = ['', 'second', 'third', 'fourth'][askPos];
        const { opts, key } = mc(r, ans, ppl.filter(p => p !== ans));
        return { q: `${clues.map(([a, b]) => `${a} is ${prop[0]} than ${b}.`).join(' ')}<br>Who is the <b>${ord} ${prop[1]}</b>?`, opts, key, why: `Put the clues together to make one order, from ${prop[1]} to ${prop[2]}: ${order.join(', ')}. The ${ord} ${prop[1]} is <b>${ans}</b>.` }; }
    }
    if (t === 1) { // seating in a row with left/right clues
      const ppl = r.sample(NAMES, 4);
      for (;;) { const seat = r.shuffle(ppl); const cands = [];
        for (const a of ppl) for (const b of ppl) if (a !== b) { cands.push({ s: `${a} sits next to ${b}.`, f: p => Math.abs(p.indexOf(a) - p.indexOf(b)) === 1 }); cands.push({ s: `${a} sits somewhere to the left of ${b}.`, f: p => p.indexOf(a) < p.indexOf(b) }); }
        for (const a of ppl) { cands.push({ s: `${a} sits at one end.`, f: p => p.indexOf(a) === 0 || p.indexOf(a) === 3 }); cands.push({ s: `${a} does not sit at an end.`, f: p => p.indexOf(a) === 1 || p.indexOf(a) === 2 }); }
        const clues = []; for (const c of r.shuffle(cands.filter(c => c.f(seat)))) { clues.push(c); if (perms(ppl).filter(p => clues.every(x => x.f(p))).length === 1) break; }
        if (clues.length > 4 || perms(ppl).filter(p => clues.every(x => x.f(p))).length !== 1) continue;
        const pos = r.R(0, 3); const ans = seat[pos]; const where = ['first seat on the left', 'second seat from the left', 'third seat from the left', 'seat on the far right'][pos];
        const { opts, key } = mc(r, ans, [...ppl.filter(p => p !== ans), 'cannot tell']);
        return { q: `Four friends sit in a row of four seats, facing you. ${clues.map(c => c.s).join(' ')}<br>Who sits in the <b>${where}</b>?`, opts, key, why: `Only one arrangement fits every clue. From left to right: ${seat.join(', ')}. So the answer is <b>${ans}</b>.` }; }
    }
    // table + statements: which statement must be true?
    const ppl = r.sample(NAMES, 4), acts = r.sample(['swimming', 'chess', 'football', 'drama', 'art', 'music'], 3);
    for (;;) { const has = ppl.map(() => acts.map(() => r.next() < .5)); const S = [];
      const cnt = j => has.filter(h => h[j]).length;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) S.push([`${ppl[i]} does ${acts[j]}.`, has[i][j]]);
      for (let j = 0; j < 3; j++) S.push([`Exactly ${cnt(j)} ${cnt(j) === 1 ? 'child does' : 'children do'} ${acts[j]}.`, true], [`Exactly ${cnt(j) + 1} children do ${acts[j]}.`, false]);
      for (let i = 0; i < 4; i++) { const n = has[i].filter(Boolean).length; S.push([`${ppl[i]} does ${n === 0 ? 'none' : n === 3 ? 'all' : 'more than one'} of the activities.`, n === 0 || n === 3 || n > 1], [`${ppl[i]} does exactly ${n === 1 ? 2 : 1} activit${n === 1 ? 'ies' : 'y'}.`, false]); }
      const T = r.shuffle(S.filter(s => s[1] && !s[0].startsWith(ppl[0] + ' does ' + acts[0]))), F = r.shuffle(S.filter(s => !s[1]));
      if (!T.length || F.length < 4) continue; const ans = T[0][0];
      const { opts, key } = mc(r, ans, F.slice(0, 4).map(s => s[0]));
      const tbl = `<table class="t" style="margin:1.5mm 0;font-size:10pt"><tr><th></th>${acts.map(a => `<th>${a}</th>`).join('')}</tr>${ppl.map((p, i) => `<tr><th>${p}</th>${has[i].map(h => `<td>${h ? '✓' : ''}</td>`).join('')}</tr>`).join('')}</table>`;
      return { q: `The table shows which clubs four children go to.${tbl}Which statement is <b>true</b>?`, opts, key, long: true, why: `Check each statement against the table. Only “${ans}” is true.` }; }
  },
};
function perms(a) { if (a.length <= 1) return [a]; return a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])); }

// ── the paper ─────────────────────────────────────────────────────────────
const TYPES = [
  ['hidden', 'Hidden words', 'In each sentence, a four-letter word is hidden across the end of one word and the start of the next. The letters must stay in order. Which word is hidden?', '<i>We saw his kite.</i> &nbsp; A wise &nbsp; B wish &nbsp; C kite &nbsp; D swan &nbsp; E hike &nbsp;→ <b>B</b>: sa<u>w his</u> hides <b>wish</b>.'],
  ['syn', 'Closest meaning', 'Choose the word that is closest in meaning to the word in bold.', '<b>happy</b> &nbsp; A cheerful &nbsp; B angry &nbsp; C tired &nbsp; D quick &nbsp; E sad &nbsp;→ <b>A</b> (cheerful)'],
  ['ant', 'Opposite meaning', 'Choose the word that is most opposite in meaning to the word in bold.', '<b>early</b> &nbsp; A soon &nbsp; B late &nbsp; C quick &nbsp; D first &nbsp; E prompt &nbsp;→ <b>B</b> (late)'],
  ['comp', 'Compound words', 'Find the word that can go in front of <u>each</u> of the three words to make three new words.', '( ? ) <b>cake &nbsp; pot &nbsp; cup</b> &nbsp; A egg &nbsp; B tea &nbsp; C jam &nbsp; D pan &nbsp; E hot &nbsp;→ <b>B</b> (teacake, teapot, teacup)'],
  ['odd', 'Odd two out', 'Three of the words are related in some way. Choose the pair of words that do <u>not</u> belong with the other three.', 'red &nbsp; blue &nbsp; table &nbsp; green &nbsp; chair &nbsp;→ <b>table and chair</b> (the others are colours)'],
  ['ana', 'Word analogies', 'Find the word that completes the second pair in the same way as the first pair.', '<b>up</b> is to <b>down</b> as <b>in</b> is to ( ? ) &nbsp; A inside &nbsp; B out &nbsp; C over &nbsp; D into &nbsp; E under &nbsp;→ <b>B</b> (opposites)'],
  ['letterSeries', 'Letter sequences', 'Find the next letter or pair of letters in the series. Use the alphabet to help you.', 'AB &nbsp; CD &nbsp; EF &nbsp; GH &nbsp;( ? ) &nbsp;→ <b>IJ</b> (both letters move on 2 each time)'],
  ['letterCode', 'Letter codes', 'Work out the code and use it to answer the question.', 'If the code for <b>CAT</b> is <b>DBU</b>, what is the code for <b>DOG</b>? &nbsp;→ <b>EPH</b> (each letter moves 1 forward)'],
  ['numSeries', 'Number sequences', 'Find the next number in the sequence.', '3 &nbsp; 7 &nbsp; 11 &nbsp; 15 &nbsp; 19 &nbsp;( ? ) &nbsp;→ <b>23</b> (add 4 each time)'],
  ['letterSum', 'Letters for numbers', 'Each letter stands for a number. Work out the sum and give the answer as a letter.', 'A = 2, B = 3, C = 6, D = 8, E = 10. &nbsp; A × B = ( ? ) &nbsp;→ 2 × 3 = 6 = <b>C</b>'],
  ['brackets', 'Number connections', 'The numbers in each group are connected in the same way. Find the missing number.', '(2 [5] 3) &nbsp; (4 [9] 5) &nbsp; (6 [ ? ] 1) &nbsp;→ <b>7</b> (the middle number is the sum)'],
  ['logic', 'Problem solving', 'Read the information carefully and choose the correct answer.', 'Ali is older than Bo. Cy is older than Ali. Who is the youngest? &nbsp;→ <b>Bo</b> (order: Cy, Ali, Bo)'],
];

function build(no) {
  const out = [];
  TYPES.forEach(([t, title, how, ex], ti) => {
    const items = [];
    for (let k = 0; k < 5; k++) { const r = rng(no * 100003 + ti * 101 + k * 7); items.push(word[t] ? word[t](r, no, k) : gen[t](r, no, k)); }
    out.push({ t, title, how, ex, items });
  });
  return out;
}

export function paper(no) {
  const blocks = build(no); let n = 0; const keys = [], whys = [];
  const body = blocks.map(b => `<div class="block"><h3>${b.title}</h3><p class="how">${b.how}</p><div class="ex"><b class="t">Example</b> &nbsp; ${b.ex}</div></div>` + b.items.map(it => { n++; keys.push(it.key); whys.push({ n, it, title: b.title });
    return `<div class="mcq"><div class="qn">${n}.</div><div><div>${it.q}</div><div class="opts">${it.opts.map((o, i) => `<span><b>${LET[i]}</b>${o}</span>`).join('')}</div></div></div>`; }).join('')).join('');
  const alpha = `<div style="font-family:'DejaVu Sans Mono',monospace;letter-spacing:.42em;text-align:center;border:1px solid #999;padding:1.5mm;margin:0 0 3mm;font-size:10.5pt">${AZ}</div>`;
  const instr = ['Write your name and the date at the top of this page.', 'There are <b>60 questions</b> in 12 sections. Each section starts with an example that shows you what to do.', 'For each question choose <b>one</b> answer, A, B, C, D or E, and mark it on the answer sheet at the back of this booklet.', 'Work quickly but carefully. If you get stuck, move on and come back at the end. You do not lose marks for wrong answers, so give an answer for every question.', 'You may use spare paper or the margins for working out. The alphabet is printed at the top of each section to help you.', 'You have <b>45 minutes</b>.'];
  const questions = shell(`KitePrep 11+ Verbal Reasoning Paper ${no}`, cover({ subject: 'Verbal Reasoning', no, minutes: 45, marks: 60, count: 60, instructions: instr, style: 'Multiple choice' }) + `<section class="sec">${alpha}${body}<div class="endnote">End of paper. Check your answer sheet.</div></section>` + answerSheet(`Verbal Reasoning Practice Paper ${no}`, 60));
  const exp = whys.map(({ n, it, title }, i) => `${i % 5 === 0 ? `<h2>${title}</h2>` : ''}<div class="item"><div class="qn">${n}.</div><div><span class="a"><span class="lab">Answer: </span>${it.key} &nbsp; ${typeof it.opts[LET.indexOf(it.key)] === 'string' && it.opts[LET.indexOf(it.key)].length < 60 ? `(${it.opts[LET.indexOf(it.key)]})` : ''}</span><ol class="steps"><li>${it.why}</li></ol></div></div>`).join('');
  const answers = shell(`KitePrep 11+ Verbal Reasoning Paper ${no} answers`, cover({ subject: 'Verbal Reasoning', no, kind: 'Answers and explanations', marks: 60, count: 60, answers: true, instructions: ['Use the quick key to mark the answer sheet: one mark per correct answer, no marks taken off for wrong answers.', 'Then read the explanation for every question your child got wrong. Ask them to explain the method back to you in their own words.', 'Look for patterns: if most errors are in one section, practise that question type before the next paper.', 'As a rough guide: 51–60 very secure; 42–50 good; below 42, revisit the sections with most errors. This is a guide only, not a prediction of any exam result.'] }) + `<section class="ab"><h2>Quick key</h2>${keyTable(keys)}${exp}</section>`);
  return { questions, answers, count: 60, marks: 60, keys };
}
