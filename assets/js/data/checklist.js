// The 11+ syllabus checklist: 61 skills across the four subjects, in the order tutors usually work through them.
// Each skill points at the KitePrep topic (and, where there is one, the skill within it) that teaches it, so its
// lesson can be opened. A skill with `topics: []` would show as "lesson coming soon" (none do now); any skill
// can be ticked off by a parent or tutor. Descriptions are our own words.
const S = (id, title, about, topics = [], sub = null) => ({ id, title, about, topics, sub });
export const CHECKLIST = {
  vr: [
    S('vr-insert-letter', 'Insert a letter', 'Find the one letter that ends the first word and starts the second, for two pairs of words.', ['v-insert-letter']),
    S('vr-two-odd', 'Two odd ones out', 'Spot the two words in a group of five that don’t belong with the other three.', ['v-odd-two-out']),
    S('vr-related-words', 'Related words', 'Pick one word from each group that go together most closely.', ['v-analogies']),
    S('vr-closest-meaning', 'Closest meaning', 'Choose the two words, one from each group, that mean nearly the same.', ['e-synonyms']),
    S('vr-hidden-word', 'Hidden word', 'Find a four-letter word hidden across the end of one word and the start of the next.', ['v-hidden-words']),
    S('vr-missing-word', 'Missing word', 'Find the three letters, themselves a word, missing from a word in a sentence.', ['v-missing-word']),
    S('vr-letters-numbers', 'Letters for numbers', 'Letters stand for numbers: work out a sum and give the answer as a letter.', ['v-letter-sums'], 'letter-sums'),
    S('vr-move-letter', 'Move a letter', 'Move one letter from the first word to the second to make two new real words.', ['v-move-letter']),
    S('vr-letter-series', 'Letter series', 'Continue a series of letters or letter pairs that follows a pattern through the alphabet.', ['v-letter-series']),
    S('vr-word-connections', 'Word connections', 'Complete a pair of words so it follows the same link as the first pair.', ['v-analogies']),
    S('vr-number-series', 'Number series', 'Find the next number in a sequence: adding, growing, multiplying or alternating patterns.', ['v-number-series']),
    S('vr-compound', 'Compound words', 'Join a word from each group to make one new word.', ['v-compound']),
    S('vr-make-word', 'Make a word', 'Make a new word from the letters of other words, following the same rule as the example.', ['v-make-word']),
    S('vr-letter-connections', 'Letter connections', 'Find the letter pair that follows the same code or link as the examples.', ['v-letter-codes']),
    S('vr-reading-info', 'Reading information', 'Read a short set of facts and work out what must be true (ordering and time puzzles).', ['v-logic']),
    S('vr-opposites', 'Opposite meanings', 'Choose the two words, one from each group, that are most opposite in meaning.', ['e-antonyms']),
    S('vr-complete-sum', 'Complete the sum', 'Find the missing number that makes both sides of a calculation equal.', ['m-calculation']),
    S('vr-related-numbers', 'Related numbers', 'Work out how numbers in a set are linked, then complete the last set the same way.', ['v-letter-sums'], 'number-links'),
    S('vr-word-number-codes', 'Word–number codes', 'Crack the number code for a set of words, then code or decode another word.', ['v-number-codes']),
    S('vr-complete-word', 'Complete the word', 'Fill the missing letters so the word makes sense in the sentence.', ['e-cloze']),
    S('vr-same-meaning', 'Same meaning', 'Find the one word that fits the meaning of both pairs of words.', ['e-synonyms'])
  ],
  nvr: [
    S('nvr-analogy', 'Analogy', 'The first shape changes into the second: change the third shape in the same way.', ['n-analogies']),
    S('nvr-classification', 'Classification', 'See what a group of shapes has in common and pick the one that belongs.', ['n-odd-one-out']),
    S('nvr-cube-dice', 'Cube and dice', 'Picture which faces of a cube or dice are next to or opposite each other.', ['n-cubes']),
    S('nvr-series-odd', 'Series and odd one out', 'Spot the pattern in a series of shapes, and the shape that breaks it.', ['n-series', 'n-odd-one-out']),
    S('nvr-figure-counting', 'Figure counting and image formation', 'Count shapes hidden in a figure, and see how pieces fit together to make an image.', ['n-counting']),
    S('nvr-codebreaking', 'Codebreaking', 'Each feature of a shape has a code letter: work out the code for a new shape.', ['n-codes']),
    S('nvr-nets', '3D shapes and nets', 'Match a flat net to the 3D shape it folds into.', ['n-nets']),
    S('nvr-symmetry-rotation', 'Symmetry and rotation', 'Reflect a shape in a mirror line, or turn it, and pick the result.', ['n-reflection', 'n-rotation']),
    S('nvr-grid', 'Complete the grid', 'Find the missing square in a grid where shapes change along rows and columns.', ['n-matrices']),
    S('nvr-sequence', 'Complete the sequence', 'Pick the shape that comes next, or fills the gap, in a sequence.', ['n-series']),
    S('nvr-similar', 'Similar figures', 'Choose the figure that is most like the given ones, ignoring size or turn.', ['n-odd-one-out'])
  ],
  maths: [
    S('m-place-value', 'Number and place value', 'Digit values, reading and ordering large numbers and decimals, and rounding.', ['m-place-value']),
    S('m-add-sub', 'Addition and subtraction', 'Mental and written methods, including large numbers and decimals.', ['m-calculation'], 'add'),
    S('m-multiplication', 'Multiplication', 'Times tables, long multiplication, factors, multiples and primes.', ['m-calculation', 'm-factors'], 'multiply'),
    S('m-division', 'Division', 'Short and long division, remainders, and dividing decimals.', ['m-calculation'], 'divide'),
    S('m-fractions', 'Fractions', 'Equivalent and simplified fractions, fractions of amounts, and adding fractions.', ['m-fractions']),
    S('m-decimals', 'Decimals', 'Place value in decimals, ordering, and converting between fractions and decimals.', ['m-fdp'], 'convert'),
    S('m-percentages', 'Percentages', 'Percentages of amounts, discounts, and converting to and from fractions.', ['m-fdp'], 'pctof'),
    S('m-measurement', 'Measurement', 'Converting units of length, mass and capacity, time intervals and money.', ['m-measures']),
    S('m-shapes', 'Geometry: properties of shapes', 'Angles in triangles, on lines and in polygons; properties of 2D and 3D shapes.', ['m-geometry']),
    S('m-position', 'Geometry: position and direction', 'Coordinates, translations and reflections on a grid, and compass directions.', ['m-position']),
    S('m-statistics', 'Statistics', 'Reading tables and charts; mean, median and range.', ['m-statistics']),
    S('m-ratio', 'Ratio and proportion', 'Sharing in a ratio, scaling recipes, and the unitary method.', ['m-ratio']),
    S('m-algebra', 'Algebra', 'Solving equations, substitution and the nth term of sequences.', ['m-algebra']),
    S('m-speed', 'Distance, time and speed', 'Using speed = distance ÷ time, and working with timetables and journeys.', ['m-measures'], 'time'),
    S('m-word-problems', 'Worded maths problems', 'Multi-step problems in words: choosing the operations and checking the answer.', ['m-problem-solving']),
    S('m-volume', 'Quantity and volume', 'Perimeter, area and the volume of cuboids, including compound shapes.', ['m-area'], 'vol')
  ],
  english: [
    S('e-creative', 'Creative writing for different purposes and audiences', 'Planning and writing stories, descriptions and persuasive pieces for a given reader.', ['e-writing']),
    S('e-dialogue', 'Writing dialogue', 'Setting out speech correctly with speech marks and new lines for each speaker.', ['e-punctuation'], 'speech'),
    S('e-punctuation', 'Punctuation', 'Commas, apostrophes, colons, semicolons, brackets and dashes.', ['e-punctuation']),
    S('e-grammar', 'Grammar', 'Word classes, clauses, tenses, and active and passive sentences.', ['e-grammar', 'e-gps']),
    S('e-vocabulary', 'Vocabulary', 'Knowing and using ambitious words, synonyms and antonyms.', ['e-synonyms', 'e-antonyms']),
    S('e-spelling', 'Spelling', 'Spotting and correcting spelling mistakes; tricky patterns and rules.', ['e-spelling']),
    S('e-cloze', 'Cloze activities', 'Choosing the word or letters that complete a passage.', ['e-cloze']),
    S('e-sentences', 'Sentence construction', 'Building varied, correct sentences, and ordering words into a sentence.', ['e-gps'], 'type'),
    S('e-rc-theme', 'Reading comprehension: theme recognition', 'Working out the main ideas and themes of a text.', ['e-comprehension'], 'inference'),
    S('e-rc-compare', 'Reading comprehension: text comparison', 'Comparing two texts or characters and explaining the differences.', ['e-comprehension']),
    S('e-rc-language', 'Reading comprehension: language analysis', 'Explaining how the writer’s word choices and figurative language create effects.', ['e-comprehension', 'e-figurative'], 'language'),
    S('e-rc-opinions', 'Reading comprehension: forming opinions', 'Giving a view about a text and backing it up with evidence.', ['e-comprehension'], 'inference'),
    S('e-rc-summary', 'Reading comprehension: summarising and concluding', 'Picking out key points and summing up what a text shows.', ['e-comprehension'], 'retrieval')
  ]
};
export const CHECKLIST_ORDER = ['vr', 'nvr', 'maths', 'english'];
export const SKILLS = Object.fromEntries(CHECKLIST_ORDER.flatMap(s => CHECKLIST[s].map(x => [x.id, { ...x, subject: s }])));
export const SKILL_COUNT = Object.keys(SKILLS).length;
