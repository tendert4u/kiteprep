// Recommended reading by year band, the books of the month, a monthly word challenge, and advice for grown-ups.
// Well-known titles chosen for rich vocabulary and varied writing styles. Always check a book suits your own child.
export const BANDS = { y23: 'Years 2–3', y45: 'Years 4–5', y6: 'Year 6' };
export const bandOf = year => (year || 4) <= 3 ? 'y23' : year <= 5 ? 'y45' : 'y6';

const B = (title, author, genre, why) => ({ title, author, genre, why });
export const BOOKS = {
  y23: [
    B('The Owl Who Was Afraid of the Dark', 'Jill Tomlinson', 'Animal story', 'Gentle chapters full of describing words for night, sounds and feelings.'),
    B('A Bear Called Paddington', 'Michael Bond', 'Funny story', 'Polite, old-fashioned phrases and lots of humour to talk about.'),
    B('Fantastic Mr Fox', 'Roald Dahl', 'Adventure', 'Playful, inventive words and a fast plot that keeps young readers going.'),
    B('The Twits', 'Roald Dahl', 'Funny story', 'Vivid descriptions of characters: great for collecting adjectives.'),
    B('The Worst Witch', 'Jill Murphy', 'School story', 'Short chapters and school vocabulary, with plenty of dialogue.'),
    B('Flat Stanley', 'Jeff Brown', 'Funny story', 'A simple, clever idea that is easy to retell: good for summarising.'),
    B('The Hodgeheg', 'Dick King-Smith', 'Animal story', 'Wordplay and a brave hero: great for talking about how words can be mixed up.'),
    B('The Sheep-Pig', 'Dick King-Smith', 'Animal story', 'Rich, warm language and a story about kindness and good manners.'),
    B('The Iron Man', 'Ted Hughes', 'Modern classic', 'Written by a poet: powerful, rhythmic sentences to read aloud.'),
    B('The Diary of a Killer Cat', 'Anne Fine', 'Funny story', 'A diary written in a strong, cheeky voice: great for spotting tone.'),
    B('Charlotte\'s Web', 'E. B. White', 'Classic', 'Beautiful descriptive writing, and Charlotte loves explaining long words.'),
    B('The Enchanted Wood', 'Enid Blyton', 'Classic adventure', 'Magical settings and lots of classic storytelling vocabulary.'),
    B('Revolting Rhymes', 'Roald Dahl', 'Poetry', 'Funny retellings of fairy tales in rhyme: perfect for reading aloud.')
  ],
  y45: [
    B('Matilda', 'Roald Dahl', 'Modern classic', 'A heroine who loves books, with brilliant insults, adjectives and adverbs.'),
    B('Charlie and the Chocolate Factory', 'Roald Dahl', 'Modern classic', 'Inventive language and memorable characters to describe.'),
    B('The Lion, the Witch and the Wardrobe', 'C. S. Lewis', 'Fantasy classic', 'Rich, slightly old-fashioned vocabulary of the kind 11+ passages use.'),
    B('Kensuke\'s Kingdom', 'Michael Morpurgo', 'Adventure', 'Vivid island and sea description: excellent for setting vocabulary.'),
    B('Varjak Paw', 'S. F. Said', 'Adventure', 'Short, punchy chapters with exciting action verbs.'),
    B('Cogheart', 'Peter Bunzl', 'Adventure', 'Victorian-style mystery with ambitious, precise vocabulary.'),
    B('The Explorer', 'Katherine Rundell', 'Adventure', 'Gorgeous description of the Amazon rainforest and strong, surprising word choices.'),
    B('Journey to the River Sea', 'Eva Ibbotson', 'Classic adventure', 'Warm, witty writing with lots of interesting words in context.'),
    B('Five Children and It', 'E. Nesbit', 'Classic', 'Older English and long sentences: great practice for comprehension.'),
    B('The Secret Garden', 'Frances Hodgson Burnett', 'Classic', 'Classic descriptive writing about places, seasons and feelings.'),
    B('Nevermoor: The Trials of Morrigan Crow', 'Jessica Townsend', 'Fantasy', 'Huge, playful vocabulary and a gripping plot for confident readers.'),
    B('The Boy at the Back of the Class', 'Onjali Q. Raúf', 'Contemporary', 'Friendship and kindness: great for talking about characters\' feelings.'),
    B('Harry Potter and the Philosopher\'s Stone', 'J. K. Rowling', 'Fantasy', 'Long, rewarding read packed with description and invented words.'),
    B('The Wind in the Willows', 'Kenneth Grahame', 'Classic', 'Rich, old-fashioned vocabulary: read a chapter together and talk about words.'),
    B('Black Beauty', 'Anna Sewell', 'Classic', 'A classic told in the first person: good for empathy and older vocabulary.')
  ],
  y6: [
    B('Holes', 'Louis Sachar', 'Modern classic', 'A clever, interlinked plot: brilliant for inference and prediction.'),
    B('Goodnight Mister Tom', 'Michelle Magorian', 'Historical', 'Second World War evacuee story with rich emotional vocabulary.'),
    B('Skellig', 'David Almond', 'Modern classic', 'Short, beautiful, mysterious: great for talking about the writer\'s choices.'),
    B('The Hobbit', 'J. R. R. Tolkien', 'Fantasy classic', 'Wide, ambitious vocabulary and long descriptive passages.'),
    B('Treasure Island', 'Robert Louis Stevenson', 'Classic adventure', 'Older English, the kind used in 11+ and SATs passages.'),
    B('Wonder', 'R. J. Palacio', 'Contemporary', 'Told by several narrators: perfect for comparing viewpoints.'),
    B('Private Peaceful', 'Michael Morpurgo', 'Historical', 'First World War story with powerful description and emotion.'),
    B('Street Child', 'Berlie Doherty', 'Historical', 'Victorian London, based on a true story: great for setting and history vocabulary.'),
    B('Northern Lights', 'Philip Pullman', 'Fantasy', 'Challenging, rich language for confident readers.'),
    B('Tom\'s Midnight Garden', 'Philippa Pearce', 'Classic', 'Beautifully written time-slip story: excellent descriptive vocabulary.'),
    B('Rooftoppers', 'Katherine Rundell', 'Adventure', 'Unusual, vivid imagery: collect the similes and metaphors.'),
    B('Clockwork', 'Philip Pullman', 'Short novel', 'A short, cleverly built story: good for discussing structure.'),
    B('Who Let the Gods Out?', 'Maz Evans', 'Funny fantasy', 'Greek myths and laugh-out-loud writing: lots of new words and references.')
  ]
};
// Every month, for every band
export const NEWS = [
  { title: 'First News', author: 'Weekly newspaper for children', genre: 'News', why: 'Real-world vocabulary and non-fiction: 10 minutes a week builds general knowledge for comprehension.' },
  { title: 'The Week Junior', author: 'Weekly news magazine for children', genre: 'News', why: 'Short articles on news, science and nature: great for non-fiction reading and discussion.' }
];
// December specials
const DEC = { y23: B('The Snowman', 'Raymond Briggs', 'Picture book', 'Wordless: your child tells the story, choosing their own words.'), y45: null, y6: B('A Christmas Carol', 'Charles Dickens', 'Classic', 'Rich Victorian vocabulary: try a version for young readers, or read the opening together.') };
export const WORD_THEMES = [
  { theme: 'Words for feelings', examples: ['anxious', 'elated', 'furious', 'content', 'bewildered'] },
  { theme: 'Words for moving', examples: ['scurried', 'trudged', 'darted', 'lumbered', 'glided'] },
  { theme: 'Words for speaking', examples: ['muttered', 'exclaimed', 'whispered', 'insisted', 'stammered'] },
  { theme: 'Words for weather and seasons', examples: ['blustery', 'sweltering', 'drizzle', 'frosty', 'humid'] },
  { theme: 'Words for size', examples: ['colossal', 'minute', 'vast', 'towering', 'petite'] },
  { theme: 'Words for light and dark', examples: ['gloomy', 'dazzling', 'shimmering', 'murky', 'radiant'] },
  { theme: 'Words for sounds', examples: ['crackled', 'thundered', 'rustled', 'creaked', 'echoed'] },
  { theme: 'Words for character', examples: ['generous', 'stubborn', 'cunning', 'loyal', 'arrogant'] },
  { theme: 'Words for places', examples: ['desolate', 'bustling', 'ancient', 'tranquil', 'cramped'] },
  { theme: 'Words for looking', examples: ['glanced', 'peered', 'glared', 'gazed', 'squinted'] },
  { theme: 'Words for time', examples: ['eventually', 'meanwhile', 'immediately', 'gradually', 'occasionally'] },
  { theme: 'Words for celebrating', examples: ['jubilant', 'festive', 'triumphant', 'merry', 'grateful'] }
];
/** The books of the month for a year band (two from the band's list, plus a December special and a news pick). */
export function booksOfMonth(band, date = new Date()) {
  const m = date.getMonth(); const pool = BOOKS[band]; const picks = [pool[(m * 2) % pool.length], pool[(m * 2 + 1) % pool.length]];
  if (m === 11 && DEC[band]) picks[1] = DEC[band];
  return { month: date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), picks, news: NEWS[m % 2], words: WORD_THEMES[m] };
}
export const TIPS_FOR_GROWN_UPS = [
  'Aim for about 20 minutes of reading every day. Little and often beats a long session once a week.',
  'Mix it up: modern stories, classics, poetry, non-fiction and a children\'s newspaper. 11+ and SATs passages come from all of these.',
  'Classic books (written before about 1960) use the older, richer vocabulary that comprehension papers often choose. Read some together.',
  'Keep reading aloud to your child, even at 10 or 11. They can understand harder books when they listen than when they read alone.',
  'Talk about words: "What do you think \'bewildered\' means? How can you tell?" Working out meaning from context is an exam skill.',
  'Collect 3 to 5 new words a week in the word bank, then use them at dinner or in writing. A word is learned when it is used, not just met.',
  'Audiobooks count, especially for long or older books. Following the text while listening is even better.',
  'Let your child choose sometimes. Reading for pleasure is the strongest predictor of good comprehension.',
  'Ask questions that need inference: "Why do you think she said that?", "How does the writer make this scary?"',
  'Visit the library. It\'s free, and choosing from the shelves builds a reading habit.'
];
