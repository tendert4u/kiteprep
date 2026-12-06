// Subtopic (skill) names and the prerequisite map used to find root-cause gaps and order learning.
export const SUBTOPICS = {
  'm-place-value': { value: 'Digit values', round: 'Rounding whole numbers', decimal: 'Rounding decimals' },
  'm-arithmetic': { longmult: 'Long multiplication', longdiv: 'Long division', fracmul: 'Multiplying fractions', fracdiv: 'Dividing fractions', decimal: 'Decimal calculation', percent: 'Percentages', order: 'Order of operations' },
  'e-gps': { passive: 'Active & passive', subjunctive: 'Subjunctive', relative: 'Relative clauses', tense: 'Tenses', type: 'Sentence types', modal: 'Modal verbs', fronted: 'Fronted adverbials', prefix: 'Prefixes' },
  'm-calculation': { add: 'Addition', subtract: 'Subtraction', multiply: 'Multiplication', divide: 'Division' },
  'm-factors': { prime: 'Prime numbers', hcf: 'Highest common factor', lcm: 'Lowest common multiple', square: 'Squares & cubes' },
  'm-fractions': { of: 'Fractions of amounts', simplify: 'Simplifying fractions', add: 'Adding fractions' },
  'm-fdp': { pctof: 'Percentages of amounts', convert: 'Converting fractions to %', discount: 'Percentage discounts' },
  'm-ratio': { share: 'Sharing in a ratio', unitary: 'Unitary method' },
  'm-algebra': { solve: 'Solving equations', sub: 'Substitution', nth: 'nth term of sequences' },
  'm-measures': { convert: 'Unit conversion', time: 'Time intervals', money: 'Money & change' },
  'm-geometry': { tri: 'Angles in a triangle', line: 'Angles on a line', poly: 'Polygon angles', iso: 'Isosceles triangles' },
  'm-area': { rect: 'Rectangles: perimeter & area', tri: 'Area of triangles', vol: 'Volume of cuboids', lshape: 'Compound shapes' },
  'm-statistics': { mean: 'Mean', median: 'Median', range: 'Range' },
  'm-problem-solving': { age: 'Age problems', bus: 'Rounding in context', reverse: 'Working backwards' },
  'e-grammar': { noun: 'Nouns', verb: 'Verbs', adjective: 'Adjectives', adverb: 'Adverbs', pronoun: 'Pronouns', preposition: 'Prepositions', conjunction: 'Conjunctions' },
  'e-punctuation': { apostrophes: 'Apostrophes', speech: 'Speech marks', commas: 'Commas', colons: 'Colons' },
  'e-comprehension': { retrieval: 'Finding information (retrieval)', inference: 'Reading between the lines (inference)', vocabulary: 'Words in context', language: 'Author\'s purpose & language' },
  'e-figurative': { simile: 'Similes', metaphor: 'Metaphors', personification: 'Personification', alliteration: 'Alliteration', onomatopoeia: 'Onomatopoeia', hyperbole: 'Hyperbole' },
  'v-number-series': { add: 'Adding patterns', grow: 'Growing differences', mult: 'Multiplying patterns', alt: 'Alternating series' },
  'v-letter-sums': { 'letter-sums': 'Letter sums', 'number-links': 'Number connections' },
  'v-logic': { ordering: 'Ordering puzzles', days: 'Days & time puzzles' },
  'v-make-word': { front: 'Front and back letters', join: 'Joining the middle' },
  'n-cubes': { dice: 'Dice', nets: 'Opposite faces on a net' },
  'n-counting': { triangles: 'Counting triangles', squares: 'Counting squares', rectangles: 'Counting rectangles' },
  'n-nets': { shape: 'Naming 3D shapes from nets', 'cube-net': 'Cube nets' },
  'm-position': { read: 'Reading coordinates', translate: 'Translations', reflect: 'Reflections', compass: 'Compass directions' },
  'n-odd-one-out': { dots: 'Counting elements', fill: 'Shading', shape: 'Shape type', sides: 'Number of sides' }
};
export const subName = (topic, sub) => (SUBTOPICS[topic] || {})[sub] || null;

// topic -> topics that should be secure first
export const PREREQS = {
  'm-calculation': ['m-place-value'], 'm-arithmetic': ['m-calculation', 'm-fractions'], 'e-gps': ['e-grammar'], 'm-factors': ['m-calculation'], 'm-fractions': ['m-factors'], 'm-fdp': ['m-fractions'],
  'm-ratio': ['m-fractions', 'm-calculation'], 'm-algebra': ['m-calculation'], 'm-measures': ['m-calculation'], 'm-geometry': ['m-calculation'],
  'm-area': ['m-calculation'], 'm-statistics': ['m-calculation'], 'm-problem-solving': ['m-calculation', 'm-fractions'],
  'e-antonyms': ['e-synonyms'], 'e-cloze': ['e-synonyms', 'e-grammar'], 'e-comprehension': ['e-cloze'], 'e-figurative': ['e-grammar'], 'e-punctuation': ['e-grammar'],
  'v-letter-codes': ['v-letter-series'], 'v-analogies': ['e-synonyms'], 'v-odd-two-out': ['e-synonyms'], 'v-compound': ['e-spelling'], 'v-hidden-words': ['e-spelling'],
  'v-letter-sums': ['m-calculation'], 'v-number-series': ['m-calculation'],
  'n-analogies': ['n-series'], 'n-matrices': ['n-series'], 'n-reflection': ['n-rotation'], 'n-codes': ['n-odd-one-out'],
  'v-insert-letter': ['e-spelling'], 'v-missing-word': ['e-spelling'], 'v-move-letter': ['e-spelling'], 'v-make-word': ['v-letter-codes'],
  'n-cubes': ['n-rotation'], 'n-nets': ['m-geometry'], 'm-position': ['m-geometry']
};
