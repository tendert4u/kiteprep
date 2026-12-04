// Original KitePrep reading passages, questions, grammar tasks and writing prompts: papers 1–5.
// Everything here was written for KitePrep. Line references in questions use {L:phrase} (one line)
// or {R:start phrase|end phrase} (a range); the builder turns them into real line numbers.
// Each question: q (prompt), m (marks), n (answer lines), a (model answer), pts (other acceptable points), g (marking guidance).

export const TEXTS_A = [
// ───────────────────────────── 1 ─────────────────────────────
{
  title: 'The Crossing', kind: 'Fiction',
  lead: 'In this story, Mira has spent the afternoon at sea with her grandfather, collecting lobster pots in his small fishing boat, the Kittiwake.',
  text: `By the time Mira noticed the colour of the sky, it was already too late to turn back.

All afternoon the sea had been kind. It had rocked the Kittiwake gently, like a hand on a cradle, while Grandpa Tomas hauled up the lobster pots one by one and Mira counted the catch into the blue crate: seven lobsters, two crabs with tempers, and a starfish she had insisted on throwing back. Now, as she straightened up to stretch her aching back, she saw that the western horizon had turned the colour of an old bruise.

‘Grandpa,’ she said.

He did not look up. ‘I know,’ he said. ‘I saw it ten minutes ago.’

That frightened her more than the clouds. Grandpa Tomas always looked up. He had a way of lifting his chin and squinting at the weather as though it were an old friend who owed him money. Now he simply tugged the engine cord, twice, three times, until the motor coughed into life, and swung the bow towards the harbour.

The first gust arrived before they had gone a hundred metres. It flattened the water into a sheet of hammered pewter and then, all at once, tore it into pieces. Spray hissed over the side. The Kittiwake lurched, and the blue crate slid across the deck and struck Mira’s shin. She hardly felt it.

‘Life jacket,’ said Grandpa. ‘Clip it. Both straps.’

She clipped it with fingers that seemed to belong to someone else.

The rain came next, not falling but flung, sideways and stinging, so thick that the cliffs vanished behind a grey curtain. Mira could no longer see the harbour wall or the white cottages above it. She could see only the next wave, rearing up in front of the bow like a wall of green glass, and then the next, and the next.

‘Watch for the light,’ Grandpa shouted over the roar. ‘The green light on the end of the wall. Tell me the moment you see it.’

So she watched. She stared into the grey until her eyes burned with salt. The boat climbed and fell, climbed and fell, and her stomach climbed and fell with it. Behind her, Grandpa was singing under his breath, the same old song he sang when he mended nets, and she realised with a jolt that he was singing to keep himself calm.

Then, low down and to the left, something blinked. A pinprick of green, there and gone, there and gone.

‘There!’ Mira screamed, pointing. ‘Grandpa, there!’

He turned the tiller without a word. Ten minutes later the harbour wall slid past them, solid and black and glorious, and the water inside was as flat as a pond.

Grandpa cut the engine. For a long moment neither of them spoke. Then he reached over and squeezed her hand, and she saw that his was shaking too.`,
  gloss: [['pewter', 'a dull grey metal'], ['bow', 'the front of a boat'], ['tiller', 'the handle used to steer a small boat']],
  qs: [
    { q: 'What had Mira and her grandfather been doing all afternoon?', m: 1, n: 1, a: 'Hauling up / collecting lobster pots and counting the catch.', pts: ['fishing for lobsters', 'checking lobster pots'], g: 'Accept any answer that refers to the lobster pots or the catch.' },
    { q: 'Find and copy a simile from the second paragraph that shows the sea was calm.', m: 1, n: 1, a: '“like a hand on a cradle”', g: 'The quotation must be copied accurately; accept “rocked the Kittiwake gently, like a hand on a cradle”.' },
    { q: 'Look at {L:old bruise}. What does “the colour of an old bruise” suggest about the sky? Give <b>two</b> ideas.', m: 2, n: 3, a: 'The clouds are dark purple, grey or yellowish, so a storm is coming; a bruise is also linked to injury, which hints that the storm will be painful or dangerous.', pts: ['dark/stormy colours', 'threatening/dangerous', 'something has gone wrong / hurt is coming'], g: '1 mark for the colour or the storm; 1 mark for the idea of danger or harm.' },
    { q: 'Why did Grandpa’s reply frighten Mira “more than the clouds” ({L:That frightened})? Explain in your own words.', m: 2, n: 3, a: 'Grandpa usually looks up cheerfully at the weather, but this time he had already seen the danger and did not even look up, so Mira realised it must be serious.', pts: ['he did not look up / was not his usual self', 'he had seen it ten minutes ago and said nothing', 'if an experienced sailor is worried, it is really dangerous'], g: '1 mark for each relevant, explained idea. Copying the text without explanation gets 1 mark at most.' },
    { q: 'Give the meaning of each word as it is used in the passage.<br>(a) lurched ({L:lurched}) &nbsp;&nbsp; (b) rearing ({L:rearing up})', m: 2, n: 2, a: '(a) lurched: moved suddenly and unsteadily / jolted to one side. (b) rearing: rising up high (like a horse on its back legs).', g: '1 mark each. Accept close synonyms: (a) jerked, swayed, tipped; (b) rising, towering.' },
    { q: '“She clipped it with fingers that seemed to belong to someone else” ({L:belong to someone}). What does this tell you about how Mira is feeling?', m: 2, n: 3, a: 'She is so frightened (and perhaps so cold) that her hands feel numb and clumsy, as if she has lost control of them.', pts: ['terrified / panicking', 'numb / shaking', 'in shock'], g: '1 mark for the feeling; 1 mark for explaining how the phrase shows it.' },
    { q: 'The rain is described as “not falling but flung” ({L:not falling but flung}). Explain why this is an effective description.', m: 2, n: 3, a: '“Flung” suggests the rain is thrown violently by the wind, as if on purpose, which is more powerful than ordinary falling rain. The repeated “f” sound (alliteration) makes the phrase sound harsh and sharp.', pts: ['contrast between falling and flung', 'personification: the storm seems to attack', 'alliteration emphasises force'], g: '1 mark for meaning/force; 1 mark for a comment on the technique (contrast, alliteration or personification).' },
    { q: 'Read {R:The rain came next|there and gone, there and gone}. How does the writer build tension in this part of the story? Refer to <b>language</b> and <b>sentence structure</b> in your answer.', m: 6, n: 10, a: 'Model answer: The writer makes the storm seem huge and frightening. The cliffs “vanished behind a grey curtain”, so Mira cannot see anything familiar, and each wave is “a wall of green glass”, a metaphor that makes the waves seem solid and impossible to get through. The repetition of “and then the next, and the next” and “climbed and fell, climbed and fell” shows that the danger never stops and copies the rocking of the boat. Tension also comes from waiting: Mira must watch “until her eyes burned with salt”. The discovery that Grandpa is singing “to keep himself calm” is worrying, because even he is afraid. Finally, the short fragment “A pinprick of green, there and gone, there and gone” makes the reader hold their breath, because the light keeps disappearing.', pts: ['loss of sight / unfamiliar world', 'metaphor of wall of glass', 'repetition and rhythm of rising and falling', 'Grandpa’s secret fear', 'short sentences / fragments', 'the light appearing and disappearing'], g: '5–6 marks: several well-chosen quotations with clear explanation of both language and structure. 3–4 marks: some relevant quotations with some explanation; may focus mostly on language. 1–2 marks: simple comments or quotations with little explanation.' },
    { q: 'What impression do you get of Grandpa Tomas from the <b>whole</b> passage? Give <b>three</b> ideas and support each with evidence.', m: 6, n: 10, a: 'Model answer: He is experienced and observant: he “saw it ten minutes ago”, before Mira did. He is calm and practical in a crisis, giving short clear orders such as “Clip it. Both straps.” He is caring and protective: he gives Mira a job to do (watching for the light), which keeps her busy, and squeezes her hand at the end. He is also brave but human: he sings to keep himself calm, and his hand is “shaking too”, which shows he was frightened but hid it from Mira.', pts: ['usually cheerful / humorous about the weather (old friend who owed him money)', 'skilful sailor', 'quiet / a man of few words (turned the tiller without a word)'], g: '2 marks per idea: 1 for a valid impression, 1 for suitable evidence. Maximum 6.' },
    { q: 'Why is the last paragraph an effective ending? Give <b>two</b> reasons.', m: 3, n: 5, a: 'After all the noise of the storm, the silence (“neither of them spoke”) shows their relief and exhaustion. The final detail that Grandpa’s hand is “shaking too” is a surprise: it reveals that he was just as frightened as Mira, which changes how we see him and brings them closer together.', pts: ['contrast: calm after the storm', 'twist / reveal about Grandpa', 'shows their bond', 'ends quietly, leaving the reader to imagine their feelings'], g: '1 mark for one reason; up to 3 marks for two well-explained reasons.' },
  ],
  grammar: [
    { q: 'Underline the <b>adverb</b> in this sentence:<br><i>Grandpa quietly mended the torn net.</i>', m: 1, a: 'quietly', why: 'An adverb tells us how, when or where something happens. “Quietly” tells us how Grandpa mended the net.' },
    { q: 'Add the missing punctuation to this sentence:<br><i>Watch for the light shouted Grandpa</i>', m: 2, a: '‘Watch for the light!’ shouted Grandpa. (or a comma instead of the exclamation mark)', why: 'The words spoken go inside inverted commas, with a comma or exclamation mark before the closing inverted comma, and the sentence ends with a full stop.' },
    { q: 'Rewrite this sentence in the <b>past tense</b>:<br><i>The waves crash against the wall and the boat rocks.</i>', m: 1, a: 'The waves crashed against the wall and the boat rocked.', why: 'Both verbs must change: crash → crashed, rocks → rocked.' },
    { q: 'Write the <b>plural</b> of each word: &nbsp; (a) <i>crab</i> &nbsp; (b) <i>cliff</i> &nbsp; (c) <i>lobster pot</i> &nbsp; (d) <i>half</i>', m: 2, a: '(a) crabs (b) cliffs (c) lobster pots (d) halves', why: 'Most nouns add -s. Some words ending in -f change to -ves (half → halves), but “cliff” simply adds -s. 2 marks for all four, 1 mark for three.' },
    { q: 'Join these two sentences using a suitable <b>conjunction</b>, without changing their meaning:<br><i>Mira was frightened. She kept watching for the light.</i>', m: 1, a: 'Mira was frightened but she kept watching for the light. (Also: although, yet, even though)', why: 'A conjunction joins clauses. “But” or “although” show the contrast between being frightened and still watching.' },
    { q: 'Circle the word that is spelled <b>incorrectly</b> and write it correctly:<br><i>The storm was so fierce that the harbour was nearly invisable.</i>', m: 1, a: 'invisible', why: 'The suffix here is -ible, not -able: in-vis-ible.' },
    { q: 'What is the <b>prefix</b> in the word <i>unfamiliar</i>, and what does it mean?', m: 2, a: 'un-, meaning “not”', why: '1 mark for the prefix, 1 mark for the meaning. “Unfamiliar” means not familiar.' },
  ],
  write: [
    'Write a story that begins: <i>“The wind dropped, and for a moment everything was completely silent.”</i>',
    'Describe a place you know well on two very different days: once in bright sunshine and once in a storm.',
  ],
  plan: ['Decide quickly what the silence means: is it the calm before something happens, or the end of danger?', 'Plan four or five paragraphs: opening, build-up, problem, climax, ending. Keep the cast small (two or three characters).', 'Use the senses, not only sight: sounds, smells and how things feel.', 'Vary sentence length. A short sentence after a long one creates tension.', 'Leave five minutes to check spelling, full stops and speech punctuation.'],
  exemplar: 'The wind dropped, and for a moment everything was completely silent. Even the gulls stopped screaming. Josh looked up from the rock pool, his net dripping, and saw that the tide had crept round the headland while he wasn’t watching. The path back to the beach was gone. In its place, a glittering strip of water widened with every breath he took. He told himself not to panic. Panicking, Dad always said, was like rowing with one oar: lots of effort and you only go round in circles.',
},
// ───────────────────────────── 2 ─────────────────────────────
{
  title: 'The Trunk in the Attic', kind: 'Fiction',
  lead: 'Leon is staying with his grandmother for the summer holidays. On a rainy afternoon, she sends him up to the attic to look for an old board game.',
  text: `The attic stairs were steep and narrow, and the seventh one groaned like an old dog when Leon stepped on it. At the top, he pushed open the little door and a breath of warm, dusty air rolled out to meet him, smelling of mothballs and forgotten summers.

He found the light switch by feel. A single bulb swung on its cord, and the shadows swung with it, stretching and shrinking across the sloping walls.

Gran had said the board game would be ‘somewhere near the front’. That was not much help. The attic was a jumble of other people’s lives: a rocking horse with one glass eye, a dressmaker’s dummy wearing a feather boa, towers of yellowing newspapers tied with string. Rain drummed on the roof tiles just above his head, steady and patient, like fingers on a table.

It was behind the rocking horse that he saw the trunk.

It was not like the other things. Everything else in the attic was furred with dust, but the lid of the trunk was clean, as though someone had wiped it recently. It was made of dark wood bound with strips of brass, and on the front was a small brass plate engraved with three letters: E.M.H.

Leon frowned. Gran’s name was Patricia Lewis. He did not know anyone called E.M.H.

He knelt down. The lock was old and heavy, but when he lifted the lid, it opened at once, without a creak. Inside, wrapped in a faded blue scarf, lay a bundle of letters tied with ribbon, a compass whose needle trembled and would not settle, and a photograph of a girl about his own age standing on a pier. She was squinting into the sun and laughing at whoever held the camera.

He turned the photograph over. On the back, in faded pencil, someone had written: <i>Evie, 1953. Before.</i>

Before what? The word sat there on its own, as if the writer had meant to add something more and then changed their mind.

Leon was still staring at it when the seventh stair groaned.

He froze. He had left Gran in the kitchen, listening to the radio. She had told him her knees would not manage the attic stairs any more. Yet someone was coming up, slowly, one step at a time.

The light bulb swung, although there was no draught. Leon slid the photograph into his pocket, closed the lid as softly as he could, and turned to face the door.

‘Leon?’ It was Gran’s voice, but it sounded strange, thin and careful. ‘Leon, love. I think it’s time I told you about my sister.’`,
  gloss: [['mothballs', 'small balls of strong-smelling chemical, used to keep moths away from clothes'], ['dressmaker’s dummy', 'a model of a body used for making clothes'], ['engraved', 'cut or carved into a hard surface']],
  qs: [
    { q: 'Why did Leon go up to the attic?', m: 1, n: 1, a: 'His grandmother sent him to find an old board game.', g: 'Accept “to look for a board game”.' },
    { q: 'Find and copy <b>two</b> words or phrases from {R:The attic stairs|forgotten summers} that appeal to the senses, other than sight.', m: 2, n: 2, a: 'Any two of: “groaned like an old dog” (sound); “warm, dusty air” (touch); “smelling of mothballs and forgotten summers” (smell).', g: '1 mark for each correct quotation.' },
    { q: 'What does the writer mean by describing the attic as “a jumble of other people’s lives” ({L:a jumble})?', m: 2, n: 3, a: 'The attic is untidy and full of many different objects, and each object once belonged to someone and tells part of their story.', pts: ['messy / disorganised', 'things from the past / memories of family members'], g: '1 mark for the idea of mess or mixture; 1 mark for the idea that the objects hold memories of people.' },
    { q: 'Give <b>two</b> ways in which the trunk is different from everything else in the attic.', m: 2, n: 2, a: 'Its lid is clean, as if wiped recently, when everything else is dusty. It opens easily, without a creak, even though it is old.', pts: ['it has a name plate with initials', 'it is well looked after'], g: '1 mark for each difference.' },
    { q: '“The lid of the trunk was clean, as though someone had wiped it recently” ({L:was clean}). What might the reader <b>infer</b> from this detail?', m: 2, n: 3, a: 'Someone, probably Gran, has been visiting the trunk often or recently, so it matters to her and holds a secret.', g: '1 mark for “someone has opened/visited it recently”; 1 mark for linking this to its importance or a secret.' },
    { q: 'Give the meaning of each word as it is used in the passage.<br>(a) trembled ({L:needle trembled}) &nbsp;&nbsp; (b) settle ({L:would not settle})', m: 2, n: 2, a: '(a) shook slightly / quivered (b) become still / stop moving.', g: '1 mark each.' },
    { q: 'Why do you think the writer gives the word “Before” a paragraph of its own ({L:Before what?})?', m: 3, n: 5, a: 'It makes the word stand out and shows that Leon (and the reader) are puzzled by it. It suggests that something important or sad happened after 1953, which creates mystery and makes us want to read on.', pts: ['emphasis', 'creates a question in the reader’s mind', 'hints at a change or loss', 'slows the pace'], g: '1 mark per developed point, up to 3.' },
    { q: 'Read {R:Leon was still staring|turned to face the door}. How does the writer make this part of the story tense? Refer to words and phrases in your answer.', m: 6, n: 10, a: 'Model answer: The writer reminds us of the groaning seventh stair from the start, so when it groans again we know someone is on the stairs. This is frightening because Gran said her knees “would not manage the attic stairs any more”, so we wonder who it can be. The phrase “slowly, one step at a time” makes the approach feel drawn out. The detail that the bulb swung “although there was no draught” adds a ghostly, unexplained feeling. Short sentences such as “He froze.” show Leon’s fear and speed up the pace. Leon hiding the photograph and closing the lid “as softly as he could” suggests he feels he is doing something forbidden.', pts: ['echo of the seventh stair', 'Gran cannot climb stairs', 'slow approach', 'unexplained swinging bulb', 'short sentences', 'Leon’s guilty actions'], g: '5–6: several relevant quotations, clearly explained. 3–4: some relevant quotations with some explanation. 1–2: simple points with little explanation.' },
    { q: 'How do Leon’s thoughts and feelings change during the passage? Use evidence from the <b>whole</b> passage.', m: 5, n: 8, a: 'Model answer: At first Leon is a little bored or unimpressed: Gran’s instructions were “not much help”. He becomes curious when he notices the clean trunk, and puzzled by the initials (“Leon frowned”). Opening the trunk, he is fascinated by the photograph and the word “Before”. Then his curiosity turns to fear when the stair groans: “He froze.” At the end he is probably surprised and uncertain when Gran says she wants to tell him about her sister.', g: '1 mark per clearly supported stage of change, up to 4; 1 further mark for showing a clear sense of development across the passage.' },
    { q: 'Using evidence from the passage, who do you think E.M.H. might be? Explain your answer.', m: 2, n: 3, a: 'E.M.H. is probably Evie, Gran’s sister: the photo in the trunk is labelled “Evie”, and Gran says at the end that she will tell Leon about her sister.', g: '1 mark for identifying Evie / Gran’s sister; 1 mark for linking two pieces of evidence.' },
  ],
  grammar: [
    { q: 'Underline the <b>two nouns</b> in this sentence:<br><i>The heavy lock opened quietly at his touch.</i>', m: 1, a: 'lock, touch', why: 'Nouns name things. “Lock” and “touch” are both used as nouns here.' },
    { q: 'Insert an <b>apostrophe</b> in the correct place:<br><i>The girls photograph was hidden in her grandmothers trunk.</i>', m: 2, a: 'The girl’s photograph was hidden in her grandmother’s trunk.', why: 'One girl owns the photograph (girl’s) and one grandmother owns the trunk (grandmother’s). 1 mark each.' },
    { q: 'Write a <b>synonym</b> for <i>ancient</i> and an <b>antonym</b> for <i>ancient</i>.', m: 2, a: 'Synonym: old / aged / antique. Antonym: new / modern / recent.', why: 'A synonym has a similar meaning; an antonym has the opposite meaning.' },
    { q: 'Change this sentence from a statement into a <b>question</b>:<br><i>Gran kept the trunk in the attic.</i>', m: 1, a: 'Did Gran keep the trunk in the attic?', why: 'Start with “Did”, change “kept” to “keep” and end with a question mark.' },
    { q: 'Which sentence uses a <b>colon</b> correctly? Tick one.<br>A &nbsp; Inside the trunk were: three things.<br>B &nbsp; Inside the trunk were three things: letters, a compass and a photograph.<br>C &nbsp; Inside: the trunk were three things.', m: 1, a: 'B', why: 'A colon introduces a list after a complete clause. In B, “Inside the trunk were three things” makes sense on its own.' },
    { q: 'Add a suitable <b>suffix</b> to each word to make an adjective: &nbsp; (a) <i>danger</i> &nbsp; (b) <i>care</i> &nbsp; (c) <i>mystery</i>', m: 3, a: '(a) dangerous (b) careful / careless (c) mysterious', why: 'Note the spelling change in “mysterious”: the y changes to i before -ous.' },
  ],
  write: [
    'Continue the story. Write what Gran tells Leon about her sister, Evie, and what happens next.',
    'Write a description of an old room or building that has not been used for many years.',
  ],
  plan: ['Use clues already in the passage: the photo on the pier, the compass, the letters, the word “Before”.', 'Decide what happened after 1953 and how much Gran reveals. A secret does not have to be sad; it can be surprising or funny.', 'Write mostly through Gran’s dialogue and Leon’s reactions. Lay out speech correctly, with a new line for each new speaker.', 'End with a change: Leon knows something new, or decides to do something (read the letters, visit the pier).'],
  exemplar: '‘Your Great-Aunt Evie,’ said Gran, lowering herself onto an old tea chest, ‘was the bravest person I ever knew, and the most annoying.’ She held out her hand for the photograph, and Leon gave it to her without a word. For a while she just looked at it, her thumb stroking the faded edge. ‘That was taken the day before she ran away to sea.’',
},
// ───────────────────────────── 3 ─────────────────────────────
{
  title: 'The Secret Language of Bees', kind: 'Non-fiction',
  lead: 'This passage is from an information book about the natural world. It explains how honeybees share information.',
  text: `On a warm summer morning, a single honeybee might visit hundreds of flowers. She is not wandering at random. She is working, and she is part of one of the most remarkable communication systems in the animal kingdom.

A honeybee colony is a crowded place. In the height of summer, a hive can contain fifty thousand bees or more, nearly all of them female worker bees. At the centre of the colony is the queen, whose job is to lay eggs: up to two thousand in a single day. The workers do everything else. They clean the hive, feed the young, guard the entrance and, in the later part of their short lives, fly out to gather food.

Finding food is not easy. Flowers bloom and fade, and a good patch of clover might be several kilometres away. A bee who finds one has a problem: how can she tell her sisters where it is? She cannot draw a map. She cannot point. Instead, she dances.

Back inside the dark hive, on the upright surface of the honeycomb, the returning bee performs what scientists call the waggle dance. She runs forward in a straight line, waggling her body from side to side, then loops back round and does it again, over and over, sometimes for several minutes. Other bees crowd around her, feeling the vibrations with their antennae.

The dance is a set of directions. The angle of the straight run tells the other bees which way to fly, measured against the direction of the sun. If the bee waggles straight upwards, the food lies directly towards the sun. If she waggles a little to the left of upwards, the food lies a little to the left of the sun. The length of the waggle tells them how far to go: the longer the waggle, the further the flight.

Remarkably, the bees adjust for the movement of the sun across the sky during the day. A bee who dances at noon will use a different angle from one who dances at nine in the morning, even if they are describing the same flowers.

The meaning of the waggle dance was worked out in the middle of the twentieth century by the Austrian scientist Karl von Frisch, who spent years watching bees in glass-sided hives. Many people at first refused to believe that insects could share such precise information. His careful experiments eventually convinced them, and in 1973 he shared a Nobel Prize for his work.

Today, bees face many dangers, from the loss of wild flowers to disease. Yet every day, in hives across the world, these tiny dancers keep passing on their messages, one waggle at a time.`,
  gloss: [['colony', 'a group of animals of the same kind living together'], ['antennae', 'the two long feelers on an insect’s head'], ['Nobel Prize', 'a famous international award for important work']],
  qs: [
    { q: 'According to the passage, roughly how many bees can live in a hive in the height of summer?', m: 1, n: 1, a: 'Fifty thousand or more.', g: 'Accept 50,000 or more.' },
    { q: 'List <b>three</b> jobs that worker bees do inside the hive.', m: 1, n: 2, a: 'Any three of: clean the hive, feed the young, guard the entrance.', pts: ['gathering food is done outside, so is not accepted here'], g: 'All three needed for the mark.' },
    { q: 'Why does the writer say a bee who finds food “has a problem” ({L:has a problem})?', m: 2, n: 3, a: 'She needs to tell the other bees exactly where the food is, but she cannot use a map or point, because she is an insect and is inside a dark hive.', g: '1 mark for needing to share the location; 1 mark for the difficulty (no map, cannot point, dark hive).' },
    { q: 'Read the paragraph beginning “Finding food is not easy”. Explain the effect of the three short sentences at the end of this paragraph.', m: 3, n: 5, a: 'The short sentences “She cannot draw a map. She cannot point. Instead, she dances.” build up the problem step by step and then deliver the surprising answer. The repetition of “She cannot” emphasises the difficulty, and the final short sentence feels like a reveal, making the reader curious to find out more.', pts: ['repetition', 'build-up to a surprise', 'pace / punchy', 'engages the reader'], g: '1 mark per relevant, explained point, up to 3.' },
    { q: 'Explain in your own words how the waggle dance tells other bees (a) which <b>direction</b> to fly and (b) how <b>far</b> to fly.', m: 4, n: 6, a: '(a) The direction of the straight “waggle” run compared with straight up on the honeycomb matches the direction of the food compared with the sun. For example, straight up means fly towards the sun. (b) The longer the waggle part of the dance lasts, the further away the food is.', g: '(a) 2 marks for a clear explanation including the link to the sun; 1 mark for a partial answer. (b) 2 marks for “the longer the waggle, the further” in own words; 1 mark if copied.' },
    { q: 'Find and copy <b>one</b> word from {R:Remarkably, the bees adjust|same flowers} that shows the writer is impressed by bees.', m: 1, n: 1, a: '“Remarkably”', g: 'Only “Remarkably” is accepted.' },
    { q: 'Why did many people at first refuse to believe Karl von Frisch? What made them change their minds?', m: 2, n: 3, a: 'They did not think that insects could share such precise information. His careful experiments eventually convinced them.', g: '1 mark for each part.' },
    { q: 'Give the meaning of each word as it is used in the passage.<br>(a) random ({L:at random}) &nbsp;&nbsp; (b) precise ({L:such precise})', m: 2, n: 2, a: '(a) without a plan or pattern (b) exact / accurate.', g: '1 mark each.' },
    { q: 'The writer calls bees “tiny dancers” in the last paragraph. Explain why this is a good way to end the passage.', m: 2, n: 3, a: 'It links back to the waggle dance, the main subject of the passage, and makes the bees sound delicate and graceful, which leaves the reader feeling fond of them, especially after the mention of the dangers they face.', g: '1 mark for the link to the dance; 1 mark for the effect on the reader.' },
    { q: 'How does the writer make this information text interesting for young readers? Give <b>three</b> techniques, with an example and an explanation for each.', m: 6, n: 10, a: 'Model answer: (1) The writer addresses the bee as “she”, like a character in a story, e.g. “She is not wandering at random”, which helps readers care about her. (2) Short, punchy sentences create drama: “Instead, she dances.” (3) Facts and numbers impress the reader: “up to two thousand [eggs] in a single day”. (4) Clear examples explain hard ideas: “If the bee waggles straight upwards, the food lies directly towards the sun.” (5) A little history adds human interest: Karl von Frisch and his Nobel Prize.', pts: ['story-like opening', 'personal pronoun “she” / “her sisters”', 'questions', 'facts and figures', 'examples', 'emotive ending about dangers'], g: '2 marks per technique: 1 for the technique with an example, 1 for explaining its effect. Maximum 6.' },
  ],
  grammar: [
    { q: 'Underline the <b>main clause</b> in this sentence:<br><i>Although the flowers were far away, the bee found them easily.</i>', m: 1, a: 'the bee found them easily', why: 'The main clause makes sense on its own. “Although the flowers were far away” is a subordinate clause.' },
    { q: 'Rewrite this sentence, putting the <b>fronted adverbial</b> at the start and adding a comma:<br><i>The bees danced on the honeycomb in the dark hive.</i>', m: 1, a: 'In the dark hive, the bees danced on the honeycomb.', why: 'A fronted adverbial is followed by a comma.' },
    { q: 'Write the correct form of the verb in brackets:<br><i>Yesterday the queen (lay) hundreds of eggs.</i>', m: 1, a: 'laid', why: 'The past tense of “lay” is “laid”. (Do not confuse it with “lie”, whose past tense is “lay”.)' },
    { q: 'Explain the difference in meaning between these two sentences:<br>A &nbsp; <i>The bee’s wings were damaged.</i> &nbsp;&nbsp; B &nbsp; <i>The bees’ wings were damaged.</i>', m: 2, a: 'In A, one bee’s wings are damaged. In B, the wings of more than one bee are damaged.', why: 'An apostrophe before the s shows one owner; after the s (on a plural) it shows more than one owner.' },
    { q: 'Write a word from the passage’s word family for each: &nbsp; (a) a noun from <i>communicate</i> &nbsp; (b) an adjective from <i>science</i> &nbsp; (c) a verb from <i>direction</i>', m: 3, a: '(a) communication (b) scientific (c) direct', why: '1 mark each. Word families share a root; suffixes change the word class.' },
    { q: 'Which word is a <b>determiner</b> in this sentence? <i>Every bee has a job.</i>', m: 1, a: 'Every (also accept “a”)', why: 'Determiners come before nouns and tell us which or how many: every, a, the, some.' },
  ],
  write: [
    'Write an information text for younger children about an animal you find fascinating. Include facts, explanations and at least one subheading.',
    'Write a story in which an animal has to pass on an important message.',
  ],
  plan: ['Choose an animal you know some facts about; accuracy matters more than quantity.', 'Plan sections with subheadings: introduction, home, food, an amazing fact, a conclusion.', 'Use the techniques from the passage: a lively opening, a direct question, an example to explain a hard idea, a memorable ending.', 'Keep sentences clear and check technical words are spelled correctly.'],
  exemplar: 'Octopuses: Masters of Disguise. Imagine being able to change colour in less than a second. Now imagine changing the texture of your skin, too, so that you look exactly like a rock or a clump of seaweed. For an octopus, this is just an ordinary day. Hidden in its skin are thousands of tiny colour cells, each one controlled by the brain.',
},
// ───────────────────────────── 4 ─────────────────────────────
{
  title: 'Labels', kind: 'Historical fiction',
  lead: 'This story is set in September 1939, at the start of the Second World War. Like many city children, Peggy has been evacuated from London to the countryside to keep her safe from bombing.',
  text: `The label was tied to the top button of Peggy’s coat with a piece of string, and it scratched her chin every time she turned her head. MARGARET ANNE COLE, it said, in her mother’s careful capitals. Then the name of her school. Then nothing else at all, because nobody knew yet where she was going.

The train had been travelling for five hours. At first the carriage had been full of noise: children swapping sweets, a boy being sick out of the window, a teacher calling out names that nobody answered. Now it was quiet. Peggy’s little brother, Alfie, had fallen asleep against her shoulder with his gas-mask box on his knees, and she did not dare move in case she woke him.

Outside, the world had changed. The grey streets and chimney pots had given way to fields, and the fields had given way to hills, enormous green hills folded over each other like blankets on an unmade bed. Peggy had never seen so much sky.

‘Mum said I was to look after you,’ she whispered to Alfie’s sleeping head. ‘So I will.’ She said it again, quietly, in case saying it twice made it more likely to be true.

The station, when they finally reached it, was hardly a station at all: a wooden platform, a hut, and a sign with a name she could not pronounce. The children were marched up a lane to the village hall, where the people of the village were waiting.

That was the worst part. The children stood in rows along one wall, holding their bags, while the grown-ups walked slowly up and down, looking. A farmer with enormous hands picked two tall boys straight away. A thin woman in a fur collar chose a pretty girl with ringlets, then wrinkled her nose at the girl’s little sister and walked on. One by one, the rows grew shorter.

Peggy gripped Alfie’s hand. ‘We stay together,’ she muttered. ‘Whatever happens.’

The hall was almost empty when a small, round woman in a flowery apron hurried in, out of breath, with flour still on her hands. She looked at the two of them for a long moment: at Peggy’s fierce, set face, at Alfie’s runny nose, at their joined hands.

‘Well,’ she said, ‘I was told I could have one. But I never was much good at doing what I was told.’

She held out her floury hand, and after a moment, Peggy took it.`,
  gloss: [['evacuated', 'moved away from a dangerous place to somewhere safer'], ['gas-mask box', 'in the war, everyone carried a gas mask in a small cardboard box'], ['ringlets', 'long, curly locks of hair']],
  qs: [
    { q: 'What information was written on Peggy’s label?', m: 1, n: 2, a: 'Her full name (Margaret Anne Cole) and the name of her school.', g: 'Both parts needed.' },
    { q: 'Why was there nothing else written on the label?', m: 1, n: 1, a: 'Because nobody knew yet where she was going.', g: '' },
    { q: 'How had the mood on the train changed by the time of the second paragraph? Use evidence in your answer.', m: 2, n: 3, a: 'At first it was noisy and busy (“full of noise”, children swapping sweets), but now it is quiet, perhaps because the children are tired or anxious.', g: '1 mark for the change from noisy to quiet; 1 mark for supporting evidence.' },
    { q: 'Look at {R:Outside, the world|so much sky}. (a) Find and copy a simile. (b) What does it suggest about the countryside?', m: 3, n: 4, a: '(a) “like blankets on an unmade bed” (b) The hills are soft, rounded and layered, and the image is cosy and homely, though “unmade” may also suggest something untidy and unfamiliar to Peggy.', g: '(a) 1 mark. (b) up to 2 marks for explaining what the simile suggests.' },
    { q: 'Why does Peggy say the words to Alfie twice ({L:She said it again})?', m: 2, n: 3, a: 'She is trying to reassure herself as well as him; she is worried she may not be able to keep the promise, and hopes that repeating it will make it come true.', g: '1 mark for reassuring herself / anxiety; 1 mark for explanation.' },
    { q: 'Give the meaning of each word as it is used in the passage.<br>(a) pronounce ({L:could not pronounce}) &nbsp;&nbsp; (b) fierce ({L:fierce})', m: 2, n: 2, a: '(a) say correctly (b) determined / intense / looking ready to fight.', g: '1 mark each.' },
    { q: 'The writer says the choosing was “the worst part” ({L:the worst part}). How does the writer show the reader why it was so upsetting for the children? Use evidence from that paragraph.', m: 5, n: 8, a: 'Model answer: The children stand “in rows along one wall” as if they are goods in a shop or animals at a market, while the adults walk “slowly up and down, looking”, which makes the children seem powerless. The adults choose by appearance: the farmer picks “tall boys” to work, and the woman chooses a “pretty girl”. The cruellest detail is that she “wrinkled her nose” at the little sister and split them up, which shows Peggy’s worst fear coming true for someone else. “One by one, the rows grew shorter” slowly builds the dread of being left until last.', g: '5: perceptive, well-supported explanation of several details. 3–4: clear explanation of two or three details. 1–2: simple comments or quotations.' },
    { q: 'What do we learn about the woman in the flowery apron from {R:The hall was almost empty|Peggy took it}? Give <b>two</b> things, with evidence.', m: 4, n: 6, a: 'She is warm and kind: she looks carefully at the children and takes both of them. She is busy and practical: she arrives “out of breath, with flour still on her hands”, perhaps from baking. She is independent or a bit rebellious: “I never was much good at doing what I was told.”', g: '2 marks per point: 1 for the quality, 1 for supporting evidence.' },
    { q: 'Explain why “Labels” is a good title for this story. Think about more than one meaning of the word.', m: 3, n: 5, a: 'Literally, the children wear labels tied to their coats like parcels. The title also suggests the way people are judged or “labelled” by how they look, as in the village hall, where the children are picked for being tall or pretty. At the end, the woman sees past the labels to the real children.', g: '1 mark for the literal meaning; up to 2 further marks for a developed figurative meaning.' },
    { q: 'How does Peggy feel at different points in the story? Refer to the <b>whole</b> passage.', m: 5, n: 8, a: 'Model answer: At the start Peggy is uncomfortable and unsure; the label scratches her and she does not know where she is going. On the train she is protective and tender towards Alfie, not daring to move. She is amazed by the countryside (“never seen so much sky”). In the hall she is anxious and determined: she grips Alfie’s hand and mutters “We stay together.” At the end she is cautious but relieved, taking the woman’s hand “after a moment”.', g: '1 mark per clearly supported feeling, up to 4; 1 further mark for showing how her feelings develop.' },
  ],
  grammar: [
    { q: 'Rewrite this sentence using <b>Standard English</b>:<br><i>We was waiting at the station for ages.</i>', m: 1, a: 'We were waiting at the station for ages.', why: 'With “we”, the past form of “to be” is “were”.' },
    { q: 'Punctuate this sentence correctly:<br><i>peggy packed her coat her gas mask and a photograph of her mum</i>', m: 2, a: 'Peggy packed her coat, her gas mask and a photograph of her mum.', why: 'A capital letter for the name and the start of the sentence, commas between items in the list, and a full stop. 2 marks for all correct, 1 mark for most.' },
    { q: 'Underline the <b>relative clause</b> in this sentence:<br><i>The woman who wore a flowery apron took both children.</i>', m: 1, a: 'who wore a flowery apron', why: 'A relative clause gives more information about a noun and often begins with who, which or that.' },
    { q: 'Write the correct homophone in each gap: <i>(their / there / they’re)</i><br><i>The children left ____ homes. ____ going to the countryside. Will ____ be enough beds?</i>', m: 2, a: 'their; They’re; there', why: '“Their” shows belonging; “they’re” means they are; “there” is a place or used in “there is/are”. 2 marks for all three, 1 mark for two.' },
    { q: 'Change this sentence into the <b>passive voice</b>:<br><i>A farmer chose the two tall boys.</i>', m: 2, a: 'The two tall boys were chosen by a farmer.', why: 'In the passive voice, the thing that the action is done to becomes the subject. 1 mark for the structure, 1 mark for the correct verb form “were chosen”.' },
    { q: 'What word class is <i>slowly</i> in: <i>The grown-ups walked slowly up and down.</i>', m: 1, a: 'adverb', why: 'It describes how they walked.' },
  ],
  write: [
    'Imagine you are Peggy. Write a letter home to your mother, telling her about your first week in the countryside.',
    'Write a story about a time when someone had to be brave in an unfamiliar place.',
  ],
  plan: ['Use the conventions of a letter: an address and date, “Dear Mum”, paragraphs, a suitable sign-off.', 'Stay in role: a 1939 child would not mention phones or the internet. Think about what Peggy would notice: animals, fresh food, the quiet, homesickness.', 'Include feelings as well as events; a letter home might hide some worries so as not to upset Mum.', 'Use a mix of past tense (what happened) and present tense (how things are now).'],
  exemplar: 'Dear Mum, I hope you are well and that the house is still standing. Alfie and I are living with Mrs Pugh, who is round and floury and laughs like a kettle coming to the boil. She has a cow called Duchess, and Alfie is in love with her (the cow, not Mrs Pugh, though it is a near thing).',
},
// ───────────────────────────── 5 ─────────────────────────────
{
  title: 'Low Tide', kind: 'Poem', poem: true,
  lead: 'Read this poem carefully. It describes a beach when the tide has gone out.',
  text: `The sea has packed its bags and gone,
slipped out while we were sleeping,
and left the beach it lived upon
in someone else’s keeping.

Now gulls patrol the shining sand
like guards on silver duty,
and every pool’s a looking-glass
that hoards a scrap of beauty:

a crab, a shrimp, a ribbon weed,
a pebble striped like toffee,
a crumpled can, a plastic lid,
the dregs of someone’s coffee.

The rocks lie bare, their backs exposed,
bearded with green and brown,
like sleeping giants who have dozed
since the moon first pulled the water down.

We wander out where boats once swam,
our footprints soft and sinking,
and hear the hush, and feel the calm,
and catch ourselves just thinking

how far the shining water goes,
how long the moon has led it,
and whether, if the ocean knows,
it minds the mess we’ve left it.

But listen: far beyond the bay,
a whisper, then a sighing.
The sea is turning, on its way,
its silver banners flying.`,
  gloss: [['looking-glass', 'an old word for a mirror'], ['hoards', 'collects and keeps, often secretly'], ['dregs', 'the last bits left at the bottom of a cup']],
  qs: [
    { q: 'In the first verse, what does the poet mean by saying the sea “has packed its bags and gone”?', m: 1, n: 2, a: 'The tide has gone out, as if the sea were a person leaving on a journey.', g: 'Must show understanding that the tide has gone out.' },
    { q: 'Name the technique used in “The sea has packed its bags and gone” and explain its effect.', m: 2, n: 3, a: 'Personification. It makes the sea seem like a living person who has gone away, so the beach feels empty and the reader imagines the sea will return like a traveller.', g: '1 mark for personification; 1 mark for the effect.' },
    { q: 'Look at the second verse. Why does the poet compare the gulls to “guards”?', m: 2, n: 3, a: 'The gulls walk up and down the beach as if they are patrolling and in charge of it while the sea is away (“in someone else’s keeping”).', g: '1 mark for the patrolling movement; 1 mark for the link to guarding the beach in the sea’s absence.' },
    { q: 'Read the third verse. How does the list change partway through, and why do you think the poet does this?', m: 3, n: 5, a: 'The list starts with natural, beautiful things (a crab, a shrimp, a pebble “striped like toffee”) and then changes to litter (a crumpled can, a plastic lid, coffee dregs). This contrast surprises the reader and introduces the poem’s concern about pollution and the mess people leave behind.', g: '1 mark for identifying natural → rubbish; up to 2 marks for explaining the purpose.' },
    { q: 'Find and copy a simile from the fourth verse. What picture does it create in your mind?', m: 2, n: 3, a: '“like sleeping giants who have dozed” — the rocks seem huge, ancient and still, with the seaweed like beards, as though they could wake up.', g: '1 mark for the quotation; 1 mark for explaining the image.' },
    { q: 'Give the meaning of each word as it is used in the poem.<br>(a) exposed ({L:exposed}) &nbsp;&nbsp; (b) patrol ({L:patrol})', m: 2, n: 2, a: '(a) uncovered / not hidden (b) walk around to keep watch.', g: '1 mark each.' },
    { q: 'How does the mood of the poem change in the fifth and sixth verses (from “We wander out” to “left it”)?', m: 3, n: 5, a: 'It becomes quieter and more thoughtful. The poet describes the “hush” and “calm” and starts “thinking” about big questions: how far the sea goes and whether it “minds the mess we’ve left it”. The mood shifts from playful description to a gentle feeling of guilt or concern.', g: '1 mark for calm/reflective; 1 mark for evidence; 1 mark for the guilt/concern about the mess.' },
    { q: 'Explain how the last verse is different from the rest of the poem.', m: 3, n: 5, a: 'It begins with “But listen”, which turns the reader’s attention away from the empty beach. The sea is returning (“turning, on its way”), and it is described powerfully and proudly, with “silver banners flying”, like an army or a parade. The mood becomes more exciting and hopeful after the quiet middle section.', g: '1 mark per developed point, up to 3.' },
    { q: 'Comment on the poem’s rhyme and rhythm. How do they suit the subject?', m: 3, n: 5, a: 'The poem uses a regular pattern, with alternate lines rhyming (gone/upon, sleeping/keeping). The steady rhythm is like the regular movement of the tide coming and going, and the light, bouncy rhymes give it a playful, musical feel, which makes the serious point about litter more memorable.', g: '1 mark for describing the pattern; up to 2 marks for linking it to the subject or effect.' },
    { q: 'What do you think is the poet’s main message? Support your answer with evidence from the <b>whole</b> poem.', m: 5, n: 8, a: 'Model answer: The poet wants us to appreciate the beauty and power of the sea, and to feel responsible for looking after it. The beach is full of beauty: pools that hoard “a scrap of beauty”, a pebble “striped like toffee”. But the list of rubbish and the question about whether the ocean “minds the mess we’ve left it” show that humans are spoiling it. The sea is ancient and powerful (it has moved since “the moon first pulled the water down”), and its return in the last verse reminds us that nature is bigger than us.', g: '5: a clear message supported by well-chosen evidence from across the poem. 3–4: a clear message with some support. 1–2: a simple message with little evidence.' },
  ],
  grammar: [
    { q: 'Underline the <b>adjectives</b> in this line:<br><i>The rocks lie bare, bearded with green and brown.</i>', m: 2, a: 'bare, green, brown', why: 'Adjectives describe nouns. “Green” and “brown” describe the colour of the seaweed. 2 marks for all three, 1 mark for two.' },
    { q: 'Rewrite this sentence, replacing the underlined words with a <b>pronoun</b>:<br><i>The gulls patrolled the sand. <u>The gulls</u> looked like guards.</i>', m: 1, a: 'They looked like guards.', why: 'A pronoun replaces a noun to avoid repetition.' },
    { q: 'Explain why an apostrophe is used in each of these words: &nbsp; (a) <i>pool’s</i> (in “every pool’s a looking-glass”) &nbsp; (b) <i>we’ve</i>', m: 2, a: '(a) contraction of “pool is” (b) contraction of “we have”', why: 'In both cases the apostrophe shows missing letters, not possession.' },
    { q: 'Write a sentence using the word <i>shore</i> and a different sentence using <i>sure</i>.', m: 2, a: 'e.g. We walked along the shore. / Are you sure the tide is turning?', why: 'Homophones sound the same but have different meanings and spellings. 1 mark per correct sentence.' },
    { q: 'Add a <b>subordinate clause</b> to this sentence:<br><i>We collected shells</i> ______________________.', m: 1, a: 'e.g. We collected shells while the tide was out.', why: 'A subordinate clause begins with a word such as while, because, when, although, and does not make sense on its own.' },
    { q: 'Which of these words is a <b>verb</b> in the poem? &nbsp; <i>beauty &nbsp;&nbsp; silver &nbsp;&nbsp; hoards &nbsp;&nbsp; soft</i>', m: 1, a: 'hoards', why: '“Hoards” is an action: the pool hoards (keeps) beauty.' },
  ],
  write: [
    'Write a poem or a piece of descriptive writing called <i>High Tide</i>.',
    'Write a persuasive letter to your local council asking them to do more to keep beaches, parks or rivers clean.',
  ],
  plan: ['For a poem: choose a pattern (rhyme or free verse) and stick to it. Use personification, similes and the senses, as in “Low Tide”.', 'Think about a change across the poem, e.g. the sea arriving, reaching its height, then beginning to turn.', 'For the letter: open with your reason for writing, give three clear reasons with evidence or examples, answer an objection, and end with a polite but firm request.', 'Check spelling of key words and use paragraphs.'],
  exemplar: 'High Tide. The sea comes home in a hurry, / shouldering through the bay, / it rattles the boats on their moorings / and sweeps the sandcastles away. / It climbs the steps of the harbour, / it slaps at the sea wall’s face, / then settles, proud and silver, / back in its rightful place.',
},
];
