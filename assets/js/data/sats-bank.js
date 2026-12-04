// KS2 SATs standard check (Kite Club Studio): original texts and questions written for KitePrep at the end-of-Year-6
// standard. Nothing here is copied from a real SATs paper. Reading questions cover the KS2 reading content domains
// (word meaning, retrieval, summary, inference, prediction, structure, language for effect).
// Each reading question: [skill, question, right answer, three wrong answers, explanation].

export const SATS_PASSAGES = [
  { key: 'ferry', title: 'The Night Ferry', kind: 'story', text: [
    'The ferry lurched sideways, and Esme grabbed the rail so tightly that her knuckles turned the colour of candle wax. Beyond the salt-smeared window, the sea was a heaving black field, ploughed into furrows by the wind.',
    '“Twenty minutes,” said Grandad, without looking up from his crossword. “Twenty minutes and we’ll see the harbour lights.” He tapped his pen against the page as if a storm were simply a slightly inconvenient clue.',
    'Esme was not convinced. Every time the bow climbed a wave, her stomach climbed with it; every time it dropped, she was certain it would keep on dropping until the whole ferry, crossword and all, was swallowed by the dark. She had begged to stay at home. She had argued that islands were for puffins, not for people who got seasick on swings.',
    'Then the lights went out.',
    'For a moment there was nothing but the roar of the engine and the hiss of spray against glass. Somewhere at the back of the lounge, a baby began to wail. Esme felt Grandad’s hand close around hers: warm, dry and completely steady.',
    '“Do you know,” he said quietly, “your grandmother crossed this water every week for thirty years, in boats half this size? She used to say the sea was only loud, not cruel.” He squeezed her fingers. “Loud things are mostly just showing off.”',
    'Esme laughed in spite of herself, a small hiccup of a laugh. When the lights flickered back on, she noticed that the crying baby had fallen asleep, and that the man opposite had stopped gripping his seat. Perhaps everyone, she thought, had been waiting for someone else to be brave first.',
    'By the time the harbour lights appeared, blurred gold through the rain, Esme had filled in three answers of the crossword herself.',
  ], qs: [
    ['retrieval', 'Who used to cross the water every week?', 'Esme’s grandmother', ['Esme’s grandad', 'The man opposite', 'The ferry captain'], 'Paragraph 6: “your grandmother crossed this water every week for thirty years”.'],
    ['vocab-context', 'In paragraph 1, the word “lurched” is closest in meaning to…', 'rolled suddenly', ['sailed smoothly', 'slowed down', 'turned around'], 'A ferry that “lurched sideways” in a storm moved suddenly and unsteadily.'],
    ['language-effect', '“her knuckles turned the colour of candle wax.” What does this description show?', 'Esme was gripping the rail very hard because she was frightened.', ['Esme’s hands were cold from the sea spray.', 'Esme had been burned by a candle.', 'The lights on the ferry were very dim.'], 'Gripping something tightly drains the colour from your knuckles; the writer uses this to show Esme’s fear.'],
    ['inference', 'Why does Grandad keep doing his crossword during the storm?', 'To show Esme that there is nothing to be afraid of.', ['Because he has not noticed the storm.', 'Because he wants to finish it before they arrive.', 'Because he is too frightened to look out of the window.'], 'He treats the storm as “a slightly inconvenient clue” and later comforts Esme: his calm is meant to reassure her.'],
    ['language-effect', 'Grandad says, “Loud things are mostly just showing off.” What is he suggesting about the storm?', 'It sounds frightening but is not really dangerous.', ['It will get much worse before it ends.', 'The ferry engine is too noisy.', 'Esme should stop complaining.'], 'He repeats his wife’s idea that the sea is “only loud, not cruel”: noise is not the same as danger.'],
    ['structure', 'Why is “Then the lights went out.” written as a paragraph on its own?', 'To make a sudden, dramatic moment stand out.', ['To start a new day in the story.', 'To introduce a new character.', 'To show that the story is about to end.'], 'A one-line paragraph slows the reader down and makes the turning point feel sudden and dramatic.'],
    ['summarise', 'Which sentence best sums up the story?', 'With her grandad’s help, Esme finds courage during a frightening crossing.', ['Esme and her grandad finish a crossword on a ferry.', 'A storm damages a ferry and the passengers are rescued.', 'Esme decides she never wants to visit the island again.'], 'The story moves from Esme’s fear to her laughing and joining in the crossword, helped by Grandad.'],
    ['prediction', 'Based on the ending, what is Esme most likely to do on the next crossing?', 'Feel calmer and perhaps help someone else who is scared.', ['Refuse to get on the ferry.', 'Stay in the car for the whole journey.', 'Ask the captain to turn back.'], 'She has realised that others were “waiting for someone else to be brave first”, and she ends the story calm and joining in.'],
  ] },
  { key: 'hedgehogs', title: 'Hedgehogs in Trouble', kind: 'information text', text: [
    'Hedgehogs are one of Britain’s best-loved wild animals, yet many people have never seen one. That is partly because hedgehogs are nocturnal: they spend the day asleep in nests of leaves and come out after dark to feed.',
    'What do hedgehogs eat? Although they are often pictured nibbling apples, hedgehogs are insectivores. Their favourite meals are beetles, caterpillars, earthworms and slugs, which they find by sniffing along hedges, lawns and flowerbeds. A single hedgehog can travel a kilometre or more in one night while it searches for food.',
    'An adult hedgehog is covered in thousands of sharp spines, which are really stiff, hollow hairs. When it is threatened, a hedgehog tucks in its head and legs and rolls into a tight, prickly ball. This works well against foxes and badgers, but it offers no protection at all against cars.',
    'A falling population',
    'Sadly, hedgehog numbers in Britain have fallen sharply over recent decades, especially in the countryside. Scientists believe there are several reasons. Hedges and wild field edges have been removed, so there are fewer places to nest and feed. Busy roads cut through their territory. In towns, gardens are increasingly separated by solid fences and walls, which trap hedgehogs in spaces too small to find enough food.',
    'How you can help',
    'The good news is that gardens can become a lifeline. One of the simplest things a family can do is to make a small hole, about the size of a CD case, at the bottom of a fence. Linking gardens like this creates a “hedgehog highway”. Leaving a corner of the garden untidy, with a pile of leaves or logs, gives hedgehogs somewhere safe to sleep. Shallow dishes of water help in hot weather, but milk should never be given: hedgehogs cannot digest it properly.',
    'Every small change adds up. If enough neighbours join in, a whole street can become a place where hedgehogs are able to thrive again.',
  ], qs: [
    ['retrieval', 'According to the text, what are a hedgehog’s spines?', 'Stiff, hollow hairs', ['Thin bones', 'Hard scales', 'Pointed claws'], 'Paragraph 3: “sharp spines, which are really stiff, hollow hairs”.'],
    ['vocab-context', '“hedgehogs are insectivores.” This means hedgehogs…', 'mainly eat insects and other small creatures', ['are only awake at night', 'live in groups', 'mainly eat fruit'], 'The next sentence lists beetles, caterpillars, earthworms and slugs: an insectivore eats insects and similar small creatures.'],
    ['retrieval', 'Why should hedgehogs never be given milk?', 'They cannot digest it properly.', ['It makes them too sleepy.', 'It attracts foxes to the garden.', 'It is too expensive to buy.'], 'Final section: “hedgehogs cannot digest it properly”.'],
    ['inference', 'Why does the writer say that rolling into a ball offers “no protection at all against cars”?', 'A ball of spines cannot stop a car, so roads are a serious danger.', ['Cars are frightened of hedgehogs.', 'Hedgehogs roll away from cars quickly.', 'Drivers can always see hedgehogs in the dark.'], 'Rolling up defends against animals, but a car will simply run over it: this explains why roads are a threat.'],
    ['structure', 'What is the main purpose of the subheadings “A falling population” and “How you can help”?', 'To show the reader what each section is about.', ['To tell a story about one hedgehog.', 'To give instructions for building a nest.', 'To list facts about foxes and badgers.'], 'Subheadings organise an information text so the reader knows what each section covers.'],
    ['retrieval', 'Which reason for the falling hedgehog population is mentioned in the text?', 'Solid fences trap hedgehogs in small spaces.', ['Hedgehogs are hunted for their spines.', 'Hedgehogs eat too many apples.', 'Winters in Britain have become much colder.'], 'Paragraph 5 lists the reasons: lost hedges, busy roads, and solid fences and walls that trap hedgehogs.'],
    ['language-effect', 'Why does the writer describe gardens as “a lifeline”?', 'To show that gardens can help save hedgehogs.', ['To show that gardens are dangerous.', 'To suggest that hedgehogs live in ropes.', 'To explain how fences are built.'], 'A lifeline is something that rescues or saves someone; the writer is persuading readers that gardens can save hedgehogs.'],
    ['inference', 'How does the writer want the reader to feel by the end of the text?', 'Hopeful and ready to help', ['Bored and uninterested', 'Angry with their neighbours', 'Afraid of hedgehogs'], 'The ending says “Every small change adds up” and imagines a street where hedgehogs thrive again: it is hopeful and encourages action.'],
  ] },
  { key: 'oak', title: 'The Old Oak Remembers', kind: 'poem', text: [
    'I have stood on this hill for three hundred years,\nwhile kings came and went like the swallows;\nI have shaded the shepherds, the lovers, the deer,\nand the wind has made harps of my hollows.',
    'The children who climbed me grew silver and slow,\nand their children climbed after, and theirs;\nI have held every secret they whispered below,\nlocked tight in my rings and my years.',
    'They built a grey road where my acorns once fell,\nand the lorries now rattle my roots,\nbut a jay in the morning still rings like a bell\nand a squirrel still steals my new shoots.',
    'So climb, if you like, to my uppermost bough\nand look out as far as you’re able:\nthe world will keep changing, as it’s changing now,\nbut I will stay patient and stable.',
  ], qs: [
    ['retrieval', 'How long has the oak stood on the hill?', 'Three hundred years', ['Thirty years', 'Since the road was built', 'One hundred years'], 'Line 1: “I have stood on this hill for three hundred years”.'],
    ['language-effect', 'Who is speaking in the poem?', 'The oak tree', ['A shepherd', 'A child who climbs the tree', 'A jay'], 'The poem is written in the first person (“I have stood…”) from the tree’s point of view: this is personification.'],
    ['language-effect', '“kings came and went like the swallows.” What does this simile suggest?', 'Kings seemed to arrive and leave quickly compared with the tree’s long life.', ['Kings used to keep swallows as pets.', 'Kings only visited the hill in summer.', 'The swallows were more important than the kings.'], 'Swallows arrive and leave every year; to a tree that lives for centuries, kings pass just as quickly.'],
    ['vocab-context', 'In verse 2, “grew silver and slow” means the children…', 'grew old', ['became rich', 'got lost', 'became shy'], 'Silver hair and moving slowly are signs of old age: the children grew up and grew old.'],
    ['inference', 'What has changed near the oak?', 'A road has been built where its acorns used to fall.', ['The hill has been flattened.', 'All the animals have left.', 'The tree has been cut down.'], 'Verse 3: “They built a grey road where my acorns once fell”.'],
    ['structure', 'How is the third verse different in mood from the first two?', 'It mentions something unwelcome (the road and lorries) before ending more cheerfully.', ['It is the only verse that rhymes.', 'It is written by a different speaker.', 'It describes the tree being planted.'], 'The road and rattling lorries are a less happy change, but the jay and squirrel bring back the sense that life goes on.'],
    ['summarise', 'What is the main idea of the poem?', 'The world changes around the oak, but it stays patient and strong.', ['Oak trees should never be climbed.', 'Roads are more useful than trees.', 'Squirrels damage oak trees.'], 'The last verse sums it up: “the world will keep changing… but I will stay patient and stable.”'],
    ['inference', 'How does the oak feel about the children who climb it?', 'Fond and protective', ['Annoyed and impatient', 'Frightened', 'Jealous'], 'It remembers generations of climbers, keeps their secrets safe and invites the reader to climb: it is fond of them.'],
  ] },
];

// Grammar and punctuation (KS2 GPS standard). [skill, question, right, wrong×3, explanation]
export const SATS_GPS = [
  // word classes and terminology
  ['gps-word-classes', 'Which word is a determiner in this sentence?\nThose cyclists raced past the school.', 'Those', ['cyclists', 'raced', 'past'], '“Those” comes before the noun “cyclists” and tells us which ones: it is a determiner.'],
  ['gps-word-classes', 'Which word is a preposition in this sentence?\nThe cat hid beneath the old wooden shed.', 'beneath', ['hid', 'old', 'wooden'], 'A preposition shows the relationship between words, often place or time: “beneath” the shed.'],
  ['gps-word-classes', 'Which word is used as an adverb in this sentence?\nThe nervous pupil answered the question confidently.', 'confidently', ['nervous', 'answered', 'question'], '“Confidently” tells us how the pupil answered: it is an adverb.'],
  ['gps-word-classes', 'Which word is a subordinating conjunction?\nWe stayed indoors because the rain was torrential.', 'because', ['stayed', 'indoors', 'torrential'], '“Because” introduces a subordinate clause that gives a reason: it is a subordinating conjunction.'],
  ['gps-word-classes', 'Which is the expanded noun phrase in this sentence?\nMaya carried a heavy basket of ripe plums up the hill.', 'a heavy basket of ripe plums', ['carried a heavy basket', 'up the hill', 'Maya carried'], 'An expanded noun phrase is a noun (basket) with extra words describing it: “a heavy basket of ripe plums”.'],
  ['gps-word-classes', 'Which word is a possessive pronoun?\nThe blue scooter is mine, but the red one is Sam’s.', 'mine', ['blue', 'scooter', 'red'], '“Mine” replaces “my scooter” and shows ownership: it is a possessive pronoun.'],
  // clauses
  ['gps-clauses', 'Which sentence contains a relative clause?', 'The girl who won the race was delighted.', ['The girl won the race and was delighted.', 'After winning the race, the girl was delighted.', 'The girl was delighted to win the race.'], '“who won the race” is a relative clause: it starts with the relative pronoun “who” and tells us more about the girl.'],
  ['gps-clauses', 'What is the subordinate clause in this sentence?\nAlthough it was late, the children kept reading.', 'Although it was late', ['the children kept reading', 'kept reading', 'it was late, the children'], '“Although it was late” cannot stand alone as a sentence: it is the subordinate clause.'],
  ['gps-clauses', 'Which relative pronoun completes the sentence?\nThe museum, ______ opened last year, has a dinosaur skeleton.', 'which', ['who', 'whose', 'when'], 'Use “which” for things (the museum); “who” is for people.'],
  ['gps-clauses', 'Which sentence is a command?', 'Close the gate behind you.', ['You closed the gate behind you.', 'Did you close the gate behind you?', 'What a heavy gate that is!'], 'A command tells someone to do something and usually starts with an imperative verb: “Close”.'],
  ['gps-clauses', 'Which sentence uses a coordinating conjunction to join two main clauses?', 'The wind howled, but the tent stayed up.', ['When the wind howled, the tent stayed up.', 'The tent that stayed up was ours.', 'Despite the howling wind, the tent stayed up.'], '“but” joins two clauses that could each be a sentence on its own: it is a coordinating conjunction.'],
  // verb forms
  ['gps-verbs', 'Which sentence is written in the passive voice?', 'The window was broken by the football.', ['The football broke the window.', 'The boys were playing football.', 'The football will break the window.'], 'In the passive voice the thing affected comes first and the doer comes after “by”: “The window was broken by the football.”'],
  ['gps-verbs', 'Which verb form completes the sentence in the present perfect?\nWe ______ our homework already.', 'have finished', ['finished', 'are finishing', 'will finish'], 'The present perfect uses “have” or “has” with the past participle: “have finished”.'],
  ['gps-verbs', 'Which sentence uses the past progressive?', 'Ali was reading when the bell rang.', ['Ali reads every evening.', 'Ali has read the whole book.', 'Ali will read tomorrow.'], 'The past progressive uses “was” or “were” with an -ing verb: “was reading”.'],
  ['gps-verbs', 'Which sentence uses the subjunctive form?', 'If I were the captain, I would choose you.', ['If I was the captain, I would choose you.', 'If I am the captain, I will choose you.', 'When I be the captain, I will choose you.'], 'The subjunctive uses “were” for imagined situations, even with “I”: “If I were…”.'],
  ['gps-verbs', 'Which modal verb shows that something is certain?', 'The sun will rise tomorrow.', ['The sun might rise tomorrow.', 'The sun could rise tomorrow.', 'The sun may rise tomorrow.'], '“Will” shows certainty; “might”, “could” and “may” show possibility.'],
  ['gps-verbs', 'Which sentence is written in the active voice?', 'The chef cooked a delicious meal.', ['A delicious meal was cooked by the chef.', 'The meal was eaten by the guests.', 'The tables were cleared by the waiters.'], 'In the active voice the doer (the chef) comes first and does the action.'],
  // punctuation
  ['gps-punctuation', 'Which sentence uses a colon correctly?', 'Pack these items: a torch, a map and a whistle.', ['Pack: these items a torch, a map and a whistle.', 'Pack these: items a torch, a map and a whistle.', 'Pack these items a torch: a map and a whistle.'], 'A colon can introduce a list after a complete clause: “Pack these items:”.'],
  ['gps-punctuation', 'Which sentence uses a semi-colon correctly?', 'The tide was coming in; we hurried back to the car.', ['The tide was; coming in we hurried back to the car.', 'The tide; was coming in we hurried back to the car.', 'The tide was coming in we hurried; back to the car.'], 'A semi-colon joins two closely linked main clauses that could each be a sentence.'],
  ['gps-punctuation', 'Which sentence uses brackets for parenthesis correctly?', 'My aunt (who lives in Leeds) is visiting.', ['My aunt (who lives) in Leeds is visiting.', '(My aunt who lives) in Leeds is visiting.', 'My aunt who (lives in Leeds is visiting).'], 'Brackets go around extra information that could be removed and still leave a complete sentence.'],
  ['gps-punctuation', 'Where should the hyphen go to make the meaning clear?\nThe man eating shark swam away.', 'man-eating shark', ['man eating-shark', 'the-man eating shark', 'shark swam-away'], '“man-eating” describes the shark; without the hyphen it sounds as if a man is eating a shark.'],
  ['gps-punctuation', 'Which sentence is punctuated correctly?', '“Can we go swimming?” asked Leila.', ['“Can we go swimming” asked Leila?', '“Can we go swimming?” Asked Leila.', 'Can we go swimming? “asked Leila.”'], 'The question mark goes inside the inverted commas, and “asked” continues the sentence with a lower-case letter.'],
  ['gps-punctuation', 'Which shows the toys belonging to more than one child?', 'the children’s toys', ['the childrens’ toys', 'the childrens toys', 'the child’s toys'], '“Children” is already plural and does not end in s, so add ’s: the children’s toys.'],
  ['gps-punctuation', 'Which sentence uses a dash correctly?', 'The cake was a disaster – it had sunk in the middle.', ['The cake – was a disaster it had sunk in the middle.', 'The – cake was a disaster it had sunk in the middle.', 'The cake was a disaster it had – sunk in the middle.'], 'A single dash can mark a break between two linked clauses, adding an explanation.'],
  // vocabulary and word structure
  ['gps-vocab', 'Which prefix makes the word “legal” mean the opposite?', 'il', ['un', 'dis', 'mis'], '“illegal” means not legal. Before words starting with l, the prefix is usually il-.'],
  ['gps-vocab', 'Which word is a synonym of “reluctant”?', 'unwilling', ['eager', 'careful', 'rapid'], '“Reluctant” means not wanting to do something, so “unwilling” means nearly the same.'],
  ['gps-vocab', 'Which word is an antonym of “scarce”?', 'plentiful', ['rare', 'hidden', 'small'], '“Scarce” means in short supply; the opposite is “plentiful”.'],
  ['gps-vocab', 'Which word belongs to the same word family as “sign”?', 'signature', ['sing', 'sight', 'single'], '“signature” shares the root “sign” (and its meaning: writing your name).'],
  ['gps-vocab', 'Which sentence is the most formal?', 'Visitors are requested to remain seated.', ['Please stay sitting down, everyone!', 'Don’t get up, OK?', 'Sit tight, folks.'], 'Formal language avoids contractions and chatty words: “are requested to remain seated”.'],
  ['gps-vocab', 'Which suffix turns the verb “appear” into a noun?', 'ance', ['ful', 'ly', 'ish'], 'appear + ance = appearance, a noun.'],
];

// Spelling (KS2 standard). [word, sentence]. Year 5 and 6 statutory list words and Year 5/6 spelling rules,
// each in an original sentence. The sentence must contain the word exactly once.
export const SATS_SPELLING = {
  list: [
    ['accommodate', 'The hotel can accommodate up to forty guests.'],
    ['achieve', 'With practice, you can achieve your goal.'],
    ['ancient', 'We found an ancient coin buried in the field.'],
    ['available', 'Tickets are available from the office.'],
    ['committee', 'The school committee met after lunch.'],
    ['conscience', 'Her conscience told her to return the money.'],
    ['definite', 'We need a definite answer by Friday.'],
    ['desperate', 'The thirsty hikers were desperate for water.'],
    ['embarrass', 'Please do not embarrass me in front of my friends.'],
    ['environment', 'We must protect the environment for the future.'],
    ['familiar', 'The song sounded strangely familiar.'],
    ['government', 'The government announced a new law.'],
    ['immediately', 'Come inside immediately, the storm is starting.'],
    ['necessary', 'It is necessary to wear a helmet when cycling.'],
    ['frequently', 'Buses run frequently on Saturdays.'],
    ['parliament', 'Laws are debated in parliament.'],
    ['persuade', 'Can you persuade your brother to join us?'],
    ['recommend', 'I recommend this book to everyone in the class.'],
    ['rhythm', 'Clap along to the rhythm of the drum.'],
    ['sincerely', 'I sincerely hope you feel better soon.'],
    ['temperature', 'The temperature dropped below freezing.'],
    ['vegetable', 'A carrot is a root vegetable.'],
  ],
  rules: [
    ['vicious', 'The guard dog looked vicious but was really very gentle.'],
    ['ambitious', 'She has an ambitious plan to climb the mountain.'],
    ['official', 'The official result was announced at noon.'],
    ['essential', 'Water is essential for all living things.'],
    ['observant', 'An observant pupil spotted the mistake.'],
    ['hesitancy', 'There was a slight hesitancy in his voice.'],
    ['innocence', 'The suspect insisted on his innocence.'],
    ['adorable', 'The puppy was absolutely adorable.'],
    ['sensible', 'Wearing a coat in the rain is sensible.'],
    ['deceive', 'The magician tried to deceive the audience.'],
    ['doubtful', 'It is doubtful that the match will go ahead.'],
    ['solemn', 'The ceremony was quiet and solemn.'],
    ['transferred', 'The money was transferred to the charity.'],
    ['reference', 'Use the dictionary for reference.'],
  ],
};

// Estimated scaled scores. Built from the Standards and Testing Agency's published KS2 scaled score conversion tables
// for 2024, 2025 and 2026: for each 5% of the available raw marks, the average scaled score across the three years
// (79 stands for "below the lowest scaled score of 80"). Real tests convert raw marks with a new table every year.
// Raw marks for 100 (expected standard) in those years: reading 27, 28, 25 of 50; grammar, punctuation and spelling
// 35, 35, 34 of 70; mathematics 54, 58, 56 of 110. For 110: reading 40, 40, 39; GPS 53, 54, 55; maths 93, 95, 94.
export const SATS_SCALE_SOURCE = 'Standards and Testing Agency, “Key stage 2 tests: scaled score conversion tables” (2024, 2025 and 2026), and “Understanding scaled scores at key stage 2” (GOV.UK, updated 6 July 2026).';
const pts = a => a.map((v, i) => [i * 5, v]);
export const SATS_CURVES = {
  gps: pts([79, 80.7, 84, 86.3, 89.3, 91.7, 93.3, 95, 96.7, 98.3, 100, 101, 103, 105, 107, 108.7, 111.3, 114.7, 117.7, 120, 120]),
  reading: pts([79, 79, 83, 86, 88, 90, 92, 94, 95.7, 97, 99, 101, 102, 104, 106, 108.3, 110.3, 112.7, 116.3, 120, 120]),
  maths: pts([79, 81.7, 85.3, 87.7, 90.3, 92.3, 94, 95.3, 96.7, 98.3, 99.3, 100.7, 102, 103.3, 104.7, 106, 107.7, 109.7, 112, 115.3, 120]),
};
// Marks available in the real tests, used to weight this check's sections the same way.
export const SATS_MARKS = { arithmetic: 40, reasoning: 70, reading: 50, grammar: 50, spelling: 20 };
