// 11+ Verbal Reasoning: insert a letter, missing word, move a letter and make a word.
// Every word bank below was written for KitePrep and checked by hand: each question has exactly one answer.
import { R, pick, shuffle, mc } from '../util.js';

const Q = (o) => Object.assign({ target: 40, sub: 'core' }, o);
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// [end of word 1, start of word 2, end of word 3, start of word 4, the letter]: a+L, L+b, c+L and L+d are all words.
const INSERT = [['CA', 'AP', 'BEA', 'ENT', 'T'], ['BAN', 'OOR', 'CAR', 'UST', 'D'], ['GA', 'NOW', 'BU', 'AND', 'S'], ['PIN', 'ITE', 'DES', 'ING', 'K'],
  ['CLA', 'ARK', 'TO', 'INK', 'P'], ['FIS', 'AT', 'DIS', 'ILL', 'H'], ['DRU', 'OON', 'FAR', 'ILK', 'M'], ['BEL', 'AMP', 'FOO', 'OST', 'L'],
  ['GRI', 'EST', 'SEE', 'ICE', 'N'], ['STA', 'AIN', 'DOO', 'ING', 'R'], ['FRO', 'OLD', 'BA', 'ATE', 'G'], ['CRO', 'ALL', 'SNO', 'IND', 'W'],
  ['CRA', 'ELL', 'CLU', 'OAT', 'B'], ['WIN', 'ATE', 'KIN', 'OOR', 'D'], ['HEA', 'OAD', 'MEA', 'ALL', 'T']];

// [the whole word, the three-letter word taken out of it, a sentence]
const MISSING = [['SOLDIERS', 'DIE', 'The {W} marched across the square.'], ['BROTHER', 'THE', 'My big {W} is twelve.'], ['KITCHEN', 'KIT', 'The {W} smelled of fresh bread.'],
  ['ELEPHANT', 'ANT', 'An {W} has a long trunk.'], ['SCARF', 'CAR', 'She wrapped a warm {W} round her neck.'], ['LADDER', 'ADD', 'Dad climbed the {W} to reach the roof.'],
  ['FRIDGE', 'RID', 'Put the milk back in the {W}.'], ['WINTER', 'WIN', 'Snow often falls in {W}.'], ['TEACHER', 'TEA', 'Our {W} read us a story.'],
  ['PILLOW', 'ILL', 'I rested my head on the soft {W}.'], ['PENCIL', 'PEN', 'Sharpen your {W} before the test.'], ['FRIEND', 'END', 'My best {W} came round for tea.'],
  ['CANDLE', 'CAN', 'Blow out the {W} on your cake.'], ['HAMMER', 'HAM', 'Use a {W} to knock in the nail.'], ['MOTHER', 'THE', 'My {W} works at the hospital.'],
  ['WEATHER', 'EAT', 'The {W} was sunny all week.'], ['MONKEY', 'KEY', 'A {W} swung through the trees.'], ['GARDEN', 'DEN', 'We planted seeds in the {W}.']];
const THREE = ['DIE', 'THE', 'KIT', 'ANT', 'CAR', 'ADD', 'RID', 'WIN', 'TEA', 'ILL', 'PEN', 'END', 'CAN', 'HAM', 'EAT', 'KEY', 'DEN', 'OWL', 'SUN', 'BOX', 'HAT', 'JOG'];

// [first word, second word, letter that moves, new first word, new second word]: no other letter works.
const MOVE = [['BLAND', 'OAT', 'B', 'LAND', 'BOAT'], ['SPEAR', 'HOT', 'S', 'PEAR', 'SHOT'], ['CHAIR', 'ROW', 'C', 'HAIR', 'CROW'], ['PLACE', 'AMP', 'L', 'PACE', 'LAMP'],
  ['STALK', 'PAN', 'S', 'TALK', 'SPAN'], ['BEARD', 'RAW', 'D', 'BEAR', 'DRAW'], ['FLAME', 'ARK', 'L', 'FAME', 'LARK'], ['WHEAT', 'ART', 'W', 'HEAT', 'WART'],
  ['GLOVE', 'OLD', 'G', 'LOVE', 'GOLD'], ['SWING', 'TOP', 'S', 'WING', 'STOP'], ['STEAM', 'HOE', 'S', 'TEAM', 'SHOE'], ['PRICE', 'ART', 'P', 'RICE', 'PART'],
  ['STOOL', 'LAP', 'S', 'TOOL', 'SLAP']];

// Make a word: [word A, middle word, word B]. Rule 'front': first two letters of A + last two of B.
// Rule 'join': last two letters of A + first two of B.
const MAKE = {
  front: [['CAKE', 'CART', 'PORT'], ['BEAN', 'BEST', 'LAST'], ['PINK', 'PIGS', 'LEGS'], ['HAND', 'HATS', 'BATS'], ['FARM', 'FAST', 'MIST'], ['DOLL', 'DOOR', 'POOR'],
    ['SHIP', 'SHOP', 'STOP'], ['LAMP', 'LACE', 'RICE'], ['BOAT', 'BOLD', 'COLD'], ['TENT', 'TEAR', 'YEAR'], ['RING', 'RIDE', 'MADE'], ['CORN', 'COAT', 'BEAT']],
  join: [['MOON', 'ONCE', 'CELL'], ['MIST', 'STOP', 'OPEN'], ['COIN', 'INTO', 'TOWN'], ['MEAL', 'ALSO', 'SOCK'], ['SHOP', 'OPEN', 'ENDS'], ['IDEA', 'EAST', 'STEP'], ['ACHE', 'HERE', 'REST']]
};
// Every word in the make-a-word banks is a real word, so they double as believable wrong options.
const REAL4 = [...new Set(Object.values(MAKE).flat(2))];
const RULE = { front: (a, b) => a.slice(0, 2) + b.slice(2), join: (a, b) => a.slice(2) + b.slice(0, 2) };
const RULE_SAY = { front: 'the first two letters of the left word, then the last two letters of the right word', join: 'the last two letters of the left word, then the first two letters of the right word' };

export const VR_MORE = [
  { id: 'v-insert-letter', title: 'Insert a letter', strand: 'Word skills',
    lesson: { ideas: ['One letter finishes the first word of each pair AND starts the second word.', 'The same letter must work for BOTH pairs of words.', 'Try the easiest gap first, list the letters that work there, then test each one in the other gaps.'], tip: 'Say each word out loud with your letter in. If any one of the four isn’t a real word, cross that letter out.' },
    gen() { const [a, b, c, d, L] = pick(INSERT); const others = shuffle(ABC.split('').filter(x => x !== L));
      return Q({ sub: 'insert', prompt: `Find the <b>one letter</b> that will end the first word and start the second word in <b>both</b> pairs.<div class="wgrp"><span>${a} ( ? ) ${b}</span><span>${c} ( ? ) ${d}</span></div>`, ...mc(L, others, 5),
        explain: [`Try letters in the first gap: the letter has to make a word ending ${a}… and a word starting …${b}.`, `<b>${L}</b> works: ${a}${L} and ${L}${b}.`, `Check the second pair too: ${c}${L} and ${L}${d}. All four are real words, so the letter is <b>${L}</b>.`] }); } },
  { id: 'v-missing-word', title: 'Missing three-letter word', strand: 'Word skills',
    lesson: { ideas: ['The word in capitals has three letters missing, and those letters spell a word on their own.', 'Read the whole sentence and work out which word would make sense.', 'Then spot which three letters have gone: they stay together, in order.'], tip: 'Say the sentence with your full word in it. The missing letters must make a real three-letter word.' },
    gen() { const [word, w3, s] = pick(MISSING); const i = word.indexOf(w3); const shown = word.slice(0, i) + word.slice(i + 3);
      return Q({ sub: 'missing', prompt: `Three letters that spell a word have been taken out of the word in capitals. Which three-letter word is missing?<div class="sentence">${s.replace('{W}', `<b>${shown}</b>`)}</div>`, ...mc(w3, shuffle(THREE.filter(x => x !== w3)), 5),
        explain: [`Read the sentence: which word would make sense where <b>${shown}</b> is?`, `The word is <b>${word}</b>.`, `Take ${shown} away from ${word} and the letters left over are <b>${w3}</b>: ${word.slice(0, i)}<u>${w3}</u>${word.slice(i + 3)}.`] }); } },
  { id: 'v-move-letter', title: 'Move a letter', strand: 'Word skills',
    lesson: { ideas: ['Take ONE letter out of the first word and put it into the second word.', 'Both new words must be real words, and the other letters stay in the same order.', 'Try each letter of the first word in turn: does what is left still make a word?'], tip: 'Start with the first word: often only one or two letters can be taken out and still leave a real word.' },
    gen() { const [w1, w2, L, n1, n2] = pick(MOVE); const opts = [...new Set(w1.split(''))].filter(x => x !== L);
      return Q({ sub: 'move', prompt: `Move <b>one letter</b> from the first word into the second word to make two new words. Which letter moves?<div class="wgrp"><span>${w1}</span><span>${w2}</span></div>`, ...mc(L, shuffle(opts), 5),
        explain: [`Try taking each letter out of ${w1}. Only some leave a real word.`, `Take out <b>${L}</b>: ${w1} becomes <b>${n1}</b>.`, `Put ${L} into ${w2}: it becomes <b>${n2}</b>. Both are real words, so the letter is <b>${L}</b>.`] }); } },
  { id: 'v-make-word', title: 'Make a word', strand: 'Codes',
    lesson: { ideas: ['In the first two groups, the middle word is made from letters of the two outside words.', 'Number the letters of each outside word 1 2 3 4, then find where each letter of the middle word came from.', 'Use exactly the same positions in the last group.'], tip: 'Write the numbers under the letters. The rule is always the same in all three groups.' },
    gen() { const rule = pick(['front', 'front', 'join']); const [e1, e2, t] = shuffle(MAKE[rule]).slice(0, 3); const ans = t[1];
      const box = (x, mid) => `<span>${x[0]} (${mid}) ${x[2]}</span>`;
      const shared = w => [...w].filter((c, i) => c === ans[i]).length; // letters in the same place as the answer
      const ds = shuffle(REAL4.filter(w => w !== ans && w !== t[0] && w !== t[2])).sort((a, b) => shared(b) - shared(a));
      return Q({ sub: rule, prompt: `Find the word that completes the last group in the same way as the first two.<div class="wgrp">${box(e1, e1[1])}${box(e2, e2[1])}${box(t, '?')}</div>`, ...mc(ans, ds, 5),
        explain: [`Look at the first group: ${e1[1]} is made from ${e1[0]} and ${e1[2]}.`, `The rule is: ${RULE_SAY[rule]}. Check with the second group: ${e2[0]} and ${e2[2]} make ${e2[1]} ✓`, `Use the same rule on ${t[0]} and ${t[2]}: <b>${ans}</b>.`] }); } }
];
export const _VR_MORE_BANKS = { INSERT, MISSING, MOVE, MAKE, RULE };
