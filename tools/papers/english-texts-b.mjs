// Original KitePrep reading passages, questions, grammar tasks and writing prompts: papers 6–10.
// Same format as english-texts-a.mjs.

export const TEXTS_B = [
// ───────────────────────────── 6 ─────────────────────────────
{
  title: 'The Diary of a New Girl', kind: 'Diary',
  lead: 'These are diary entries written by Amara, who has just started at a large secondary school where she does not know anybody.',
  text: `<b>Sunday 3rd September</b>

Uniform laid out on the chair. Blazer still smells of the shop. Tie: impossible. Watched a video called ‘How to Tie a School Tie in Ten Seconds’ eleven times and it still looks like a dead fish. Mum says nobody will notice. Mum is wrong about many things.

Can’t sleep. My stomach feels like a washing machine on the spin cycle.

<b>Monday 4th September</b>

Well. I survived. Just.

The school is enormous. On the tour in July it looked big, but that was when it was empty. Today there were about a thousand people in it, all walking very fast in different directions, as if they had been told a secret and I had not. The corridors all look the same. I got lost twice before lunch, once so badly that I ended up in the staff car park.

My form tutor is called Mr Okafor. He has a beard like a hedge and a very loud laugh, and he remembered everyone’s name by the end of registration, which I thought was some kind of magic trick. He told us that by Christmas we would know the school better than he does. I am not sure I believe him.

Lunch was the worst part. I stood holding my tray for what felt like a year, looking for somewhere to sit. Everybody seemed to have a friend already. In the end I sat at the very end of a table and pretended to be extremely interested in my pasta.

Then a girl with bright green glasses sat down opposite me and said, ‘Is this the table for people who are pretending to be interested in their lunch?’ I laughed so suddenly that I nearly choked.

Her name is Rosa. She is also new. She also cannot tie her tie. (Hers looks like a dead eel, which is worse than a fish.) She likes drawing comics and hates mushrooms, and she says her big brother told her that the third-floor toilets are haunted, which I am almost certain is a lie.

We have Science together, and Art, and we are going to meet by the library tomorrow at 8.25.

<b>Tuesday 5th September</b>

Rosa was there at 8.20. So was I.

Mr Okafor tied both our ties without saying anything, then winked. Got lost only once today. Progress.`,
  gloss: [['form tutor', 'the teacher who looks after a class group and takes the register'], ['registration', 'the time at the start of the day when the register is taken']],
  qs: [
    { q: 'What two things does Amara say about her blazer and her tie on Sunday?', m: 2, n: 2, a: 'The blazer still smells of the shop (it is new). The tie is impossible to tie / looks like a dead fish.', g: '1 mark for each.' },
    { q: '“Mum is wrong about many things.” What does this sentence suggest about Amara’s mood?', m: 1, n: 2, a: 'She is anxious and a bit grumpy, and does not feel reassured by Mum.', g: 'Accept nervous, irritable, unconvinced.' },
    { q: 'Find and copy a simile Amara uses to describe how she feels on Sunday night. Explain what it shows.', m: 2, n: 3, a: '“like a washing machine on the spin cycle” — her stomach is churning and turning over with nerves.', g: '1 mark for the quotation; 1 mark for the explanation.' },
    { q: 'Why does the school seem much bigger on Monday than it did in July?', m: 1, n: 2, a: 'In July it was empty; on Monday it was full of about a thousand people.', g: '' },
    { q: '“…as if they had been told a secret and I had not” ({L:told a secret}). What does this tell you about how Amara feels?', m: 2, n: 3, a: 'She feels left out and confused, as though everyone else knows where to go and what to do except her.', g: '1 mark for left out / confused; 1 mark for explanation.' },
    { q: 'Give <b>three</b> things we learn about Mr Okafor from the whole passage.', m: 3, n: 4, a: 'He has a beard like a hedge; he has a loud laugh; he learned everyone’s name by the end of registration; he is encouraging (says they will know the school better than him by Christmas); he is kind (he ties their ties without saying anything and winks).', g: '1 mark each for any three.' },
    { q: 'Look at the paragraph beginning “Lunch was the worst part”. How does the writer show that this was a difficult moment for Amara?', m: 4, n: 6, a: 'The exaggeration “for what felt like a year” shows how slowly time passed when she was embarrassed. “Everybody seemed to have a friend already” shows she felt alone. Sitting at “the very end of a table” suggests she wanted to hide, and pretending to be “extremely interested in my pasta” is a funny but sad detail that shows she was trying not to look lonely.', g: '1 mark per relevant, explained detail, up to 4.' },
    { q: 'Give the meaning of each word as it is used in the passage.<br>(a) enormous ({L:enormous}) &nbsp;&nbsp; (b) Progress ({L:Progress})', m: 2, n: 2, a: '(a) very large (b) improvement / moving forward.', g: '1 mark each.' },
    { q: 'Why do you think Amara and Rosa become friends so quickly? Use evidence in your answer.', m: 3, n: 5, a: 'Rosa uses a joke that matches exactly what Amara was doing (“pretending to be interested in their lunch”), so Amara laughs and relaxes. They have things in common: both are new and neither can tie a tie. Rosa is friendly and funny, telling stories about the haunted toilets.', g: '1 mark per supported reason, up to 3.' },
    { q: 'The Tuesday entry is very short. Why do you think the writer ends the passage like this? What has changed for Amara?', m: 4, n: 6, a: 'The short sentences match a calmer, more confident mood: she no longer needs to write so much about her worries. Both girls arrive early (8.20), showing they are keen to see each other. Mr Okafor’s kindness and getting lost “only once” show she is settling in, and “Progress” sums up the change in one hopeful word.', g: '1–2 marks for a basic comment on the change; 3–4 for a clear explanation that links the style of the entry to Amara’s new feelings.' },
    { q: 'How does the writer use <b>humour</b> in the diary? Give <b>three</b> examples and explain why each is funny.', m: 6, n: 9, a: 'Model answer: (1) Exaggeration: she watched the ten-second video “eleven times” and the tie still looks “like a dead fish”. (2) Getting so lost she “ended up in the staff car park”, an unexpected and embarrassing place. (3) Rosa’s comment about the table for people “pretending to be interested in their lunch” turns Amara’s awkwardness into a shared joke. (4) The comparison of Rosa’s tie to “a dead eel, which is worse than a fish” is silly and playful.', g: '2 marks per example: 1 for a suitable example, 1 for explaining the humour. Maximum 6.' },
  ],
  grammar: [
    { q: 'The diary often uses <b>sentence fragments</b> (incomplete sentences), e.g. <i>Tie: impossible.</i> Rewrite this fragment as a full sentence: <i>Got lost only once today.</i>', m: 1, a: 'I got lost only once today.', why: 'A full sentence needs a subject (I) as well as a verb.' },
    { q: 'Why are <b>brackets</b> used in this sentence? <i>(Hers looks like a dead eel, which is worse than a fish.)</i>', m: 1, a: 'To add extra information / an aside that is not essential to the main text.', why: 'Brackets (parentheses) hold extra information or a comment.' },
    { q: 'Correct the spelling mistakes in this sentence. There are <b>three</b>.<br><i>On the frist day I definately felt nervus.</i>', m: 3, a: 'first, definitely, nervous', why: '1 mark each. Tip: “definitely” contains the word “finite”.' },
    { q: 'Rewrite this sentence in the <b>first person</b>:<br><i>She sat at the end of the table.</i>', m: 1, a: 'I sat at the end of the table.', why: 'The first person uses I / we.' },
    { q: 'Add a suitable <b>conjunction</b>: <i>I laughed ____ Rosa’s joke was so unexpected.</i>', m: 1, a: 'because (also: since, as)', why: 'The conjunction gives the reason for laughing.' },
    { q: 'Write <b>one</b> word that means the same as <i>enormous</i> and <b>one</b> that means the opposite.', m: 2, a: 'e.g. huge / vast / gigantic; tiny / small / minute', why: '1 mark for the synonym and 1 mark for the antonym.' },
    { q: 'Identify the <b>tense</b> of this sentence: <i>We are going to meet by the library tomorrow.</i>', m: 1, a: 'future (using “going to”)', why: 'It describes something that will happen.' },
  ],
  write: [
    'Write three diary entries about a time when something new happened to you: a new place, a new person, or a new activity.',
    'Write a guide for children who are about to start at your school, giving them advice to help them settle in.',
  ],
  plan: ['A diary is personal: write in the first person, use the past tense for events and the present tense for feelings.', 'Use dated entries to show time passing and feelings changing, as in Amara’s diary.', 'Include small, specific details (the smell of a new blazer, a tie like a dead fish) rather than general statements.', 'Humour works well, but the reader should still understand how you felt.'],
  exemplar: 'Saturday 9th March. Tomorrow is my first ever climbing lesson. I have packed my water bottle three times. I have also looked up “how many people fall off climbing walls” and immediately wished I hadn’t. Dad says the ropes would hold an elephant. I am not an elephant, which is somehow not as comforting as he thinks.',
},
// ───────────────────────────── 7 ─────────────────────────────
{
  title: 'The Clockwork Wren', kind: 'Fantasy fiction',
  lead: 'Ada lives with her father above his clock repair shop. In this story, she discovers something unusual in his workshop.',
  text: `Every clock in Father’s workshop ticked at a slightly different speed, so that the whole room sounded like gentle rain falling on a tin roof. Ada loved that sound. She had fallen asleep to it every night of her eleven years.

Tonight, however, something was wrong. One tick was missing.

She crept downstairs in her stockinged feet, past the grandfather clock with the moon on its face, past the cuckoo clock whose cuckoo had long ago lost its voice, to the workbench at the back where Father kept the things he was still mending. There, under a glass dome, sat the wren.

It was no bigger than her thumb. Its body was made of brass so polished that it glowed like a coal, and each tiny feather had been cut separately from copper foil and fixed in place with a rivet no larger than a grain of sand. Its eyes were two chips of green glass. In its back was a small keyhole.

Father had found it in a box of broken watches at the market three weeks ago. Since then he had worked on it every night, long after Ada had gone to bed, and every morning he had looked a little older and a little more tired. ‘It doesn’t want to be mended,’ he had muttered once, rubbing his eyes. ‘Or it wants something I don’t understand.’

The missing tick, Ada realised, had been the wren’s. All week it had ticked under its glass dome, faint and patient. Now it was silent.

She lifted the dome. The key was lying beside the bird, a tiny thing of twisted silver. Her hand shook as she fitted it into the keyhole. One turn. Two. Three.

Nothing happened.

Then, very slowly, the wren lifted its head. Its green eyes caught the lamplight and held it. Its beak opened, and out of it came a sound that Ada would remember for the rest of her life: not a whistle, not a chirp, but a long, silvery thread of song that seemed to unwind from somewhere very far away, like a voice calling across water.

All around the workshop, the clocks fell silent, one by one, as if they were listening.

When the song ended, the wren tilted its head and looked straight at her. Then it spoke, in a voice as small and clear as a bell.

‘At last,’ it said. ‘Someone who winds me three times. He only ever wound me twice. Now, Ada, we have a great deal to do, and not very much time.’`,
  gloss: [['stockinged feet', 'wearing socks or stockings, without shoes'], ['rivet', 'a small metal pin used to join pieces of metal'], ['foil', 'very thin sheet of metal']],
  qs: [
    { q: 'What does the workshop sound like when all the clocks are ticking?', m: 1, n: 1, a: 'Gentle rain falling on a tin roof.', g: '' },
    { q: 'What woke Ada, or made her come downstairs?', m: 1, n: 2, a: 'One tick was missing: one of the clocks (the wren) had stopped.', g: '' },
    { q: 'Give <b>two</b> details from the passage that show the wren was made with great skill.', m: 2, n: 3, a: 'Each tiny feather was cut separately from copper foil; each was fixed with a rivet no larger than a grain of sand; its brass was polished so that it glowed.', g: '1 mark for each detail.' },
    { q: '“Its body was made of brass so polished that it glowed like a coal.” What does this simile suggest about the wren?', m: 2, n: 3, a: 'It shines with a warm, reddish light, as if it has a fire or life inside it.', g: '1 mark for the warm glow; 1 mark for the idea of hidden life or energy.' },
    { q: 'How has mending the wren affected Father? Explain using evidence.', m: 2, n: 3, a: 'It has worn him out and perhaps worried him: “every morning he had looked a little older and a little more tired”, and he says it “doesn’t want to be mended”.', g: '1 mark for tired/worried; 1 mark for evidence.' },
    { q: 'Give the meaning of each word as it is used in the passage.<br>(a) patient ({L:faint and patient}) &nbsp;&nbsp; (b) unwind ({L:unwind})', m: 2, n: 2, a: '(a) calm and waiting without complaint (b) uncoil / spread out slowly, like thread from a reel.', g: '1 mark each.' },
    { q: 'Why does the writer put “Nothing happened.” in a paragraph of its own ({L:Nothing happened})?', m: 2, n: 3, a: 'It creates a pause and builds suspense; the reader, like Ada, thinks the attempt has failed, which makes the moment when the wren moves more surprising.', g: '1 mark for suspense/pause; 1 mark for the effect on what follows.' },
    { q: 'Read {R:Then, very slowly|as if they were listening}. How does the writer make the wren’s song seem magical? Refer to language in your answer.', m: 6, n: 9, a: 'Model answer: The writer slows down the moment: the wren lifts its head “very slowly”. Its eyes “caught the lamplight and held it”, as if it is alive and aware. The song is described by what it is not (“not a whistle, not a chirp”), suggesting it is unlike any normal bird. The metaphor “a long, silvery thread of song” makes the sound seem precious and delicate, and the simile “like a voice calling across water” makes it distant and mysterious. The song is so powerful that “the clocks fell silent… as if they were listening”, personification that shows even objects are affected.', g: '5–6: several precise references, well explained. 3–4: some relevant references with explanation. 1–2: simple comments.' },
    { q: 'What questions might a reader have at the end of the passage? Give <b>two</b>, and explain which clues in the text make you ask them.', m: 4, n: 6, a: 'e.g. (1) Who is “he” who only wound it twice? Probably Father, or a previous owner, since Father has been working on it. (2) What do they have to do, and why is there “not very much time”? The wren seems to have a mission. (3) Where did the wren come from? It was found in a box of broken watches. (4) How does the wren know Ada’s name?', g: '2 marks per question: 1 for a sensible question, 1 for linking it to a clue in the text.' },
    { q: 'Explain how the writer creates a sense that something is “wrong” or strange <b>before</b> the wren comes to life.', m: 4, n: 6, a: 'Ada notices immediately that “one tick was missing”, which shows something unusual. Father’s words, “It doesn’t want to be mended… Or it wants something I don’t understand”, make the wren seem to have its own will. His growing tiredness hints that the wren is affecting him. The broken cuckoo that “lost its voice” contrasts with the wren that is about to find its voice.', g: '1 mark per relevant, explained point, up to 4.' },
  ],
  grammar: [
    { q: 'Underline the <b>preposition</b> in this sentence:<br><i>The key was lying beside the bird.</i>', m: 1, a: 'beside', why: 'A preposition shows the position or relationship of one thing to another.' },
    { q: 'Punctuate this direct speech correctly:<br><i>at last said the wren someone who winds me three times</i>', m: 3, a: '‘At last,’ said the wren. ‘Someone who winds me three times.’', why: 'Capital letters at the start of each sentence of speech, inverted commas round the spoken words, a comma before the closing inverted comma, and full stops. 1 mark each for inverted commas, capitals and the comma/full stops.' },
    { q: 'Rewrite this sentence so that it starts with the <b>subordinate clause</b>:<br><i>Ada crept downstairs because the workshop was too quiet.</i>', m: 1, a: 'Because the workshop was too quiet, Ada crept downstairs.', why: 'When the subordinate clause comes first, it is followed by a comma.' },
    { q: 'Write the <b>comparative</b> and <b>superlative</b> forms of <i>tiny</i>.', m: 2, a: 'tinier, tiniest', why: 'The y changes to i before adding -er and -est. 1 mark each.' },
    { q: 'What is the <b>root word</b> of <i>silently</i>?', m: 1, a: 'silent (or silence)', why: 'The suffix -ly has been added to the adjective “silent”.' },
    { q: 'Rewrite this sentence using a <b>modal verb</b> to show that something is possible but not certain:<br><i>The wren knows the answer.</i>', m: 1, a: 'e.g. The wren might know the answer. (may / could)', why: 'Modal verbs such as might, could and may show how likely something is.' },
  ],
  write: [
    'Continue the story of Ada and the clockwork wren. What do they have to do, and why is there so little time?',
    'Write a story in which an ordinary object turns out to be magical.',
  ],
  plan: ['Use the clues: “He only ever wound me twice”, “not very much time”, Father’s tiredness, the silent clocks.', 'Give the wren a clear goal and a deadline, which creates tension.', 'Keep the magic consistent: decide the rules (winding three times, the song stopping the clocks) and stick to them.', 'Show Ada making a brave choice near the end.'],
  exemplar: '‘A great deal to do?’ Ada whispered. ‘Like what?’ The wren hopped onto the edge of the workbench, its copper feathers chiming softly. ‘First,’ it said, ‘we must wake your father before the last clock stops. Because when the last clock stops, Ada, so does he.’',
},
// ───────────────────────────── 8 ─────────────────────────────
{
  title: 'Marsh Light', kind: 'Fiction',
  lead: 'Sam has been to visit his aunt, who lives on a small island joined to the mainland by a causeway: a road that is covered by the sea at high tide.',
  text: `‘Two hours,’ Aunt Bea had said, tapping the tide table pinned to her kitchen wall. ‘Two hours till the water comes over. That’s plenty, if you don’t dawdle.’

Sam had not dawdled. Well, not much. He had stopped once to watch a heron standing on one leg in the shallows, as still as a garden ornament, and once to skim a stone. But he was halfway across the causeway, with forty minutes to spare, when the fog came.

It did not roll in, as fog does in films. It simply arrived, as if someone had breathed on the world and the breath had not gone away. One moment Sam could see the church tower on the mainland and the long grey line of the road ahead. The next, he could see nothing but white. It pressed against his face, cold and damp, and it smelled of salt and mud and something older, like the inside of a well.

He stopped. The road beneath his trainers was still solid. On either side, he knew, lay the marsh: acres of mud and reeds and twisting creeks that filled with the tide. Aunt Bea had told him about the cockle-pickers who had wandered off the causeway in fog and been found days later, or never found at all. At the time he had thought she was trying to scare him. Now he was not so sure.

‘Keep to the road,’ he said aloud. His voice sounded flat and small, swallowed by the fog before it had gone a metre.

He walked on, slowly, feeling for the edge of the tarmac with each step. Somewhere to his left, water gurgled. Was it closer than before? He could not tell. Every sound seemed to come from everywhere at once.

Then he saw the light.

It was ahead and a little to the right: a soft, yellowish glow, bobbing gently, as though someone were carrying a lantern. Relief flooded through him. ‘Hello!’ he shouted. ‘Hello, I’m on the causeway!’

The light paused, then drifted further to the right, away from the road, out towards the marsh. It seemed to be waiting for him.

Sam took one step towards it, and his foot sank into something soft and cold that sucked at his trainer. He pulled back, gasping, onto the hard road.

The light hung there for a moment longer. Then it went out, like a candle being pinched.

Sam stood very still. Then, from behind him, came the slow, steady sound of a car engine, and two beams of headlights cut through the fog. It was Aunt Bea, leaning out of the window of her old green van.

‘Get in,’ she said. ‘And don’t follow any lights. They’re never who you think.’`,
  gloss: [['dawdle', 'move slowly or waste time'], ['cockle-pickers', 'people who collect cockles (small shellfish) from mud and sand'], ['creeks', 'narrow channels of water in a marsh']],
  qs: [
    { q: 'How long did Aunt Bea say Sam had before the water would cover the causeway?', m: 1, n: 1, a: 'Two hours.', g: '' },
    { q: 'Give <b>two</b> things that Sam stopped to do on the causeway.', m: 1, n: 2, a: 'Watch a heron and skim a stone.', g: 'Both needed for the mark.' },
    { q: 'Find and copy a simile used to describe the heron. What does it suggest?', m: 2, n: 3, a: '“as still as a garden ornament” — the heron is completely motionless, as if it were not alive.', g: '1 mark for the quotation; 1 mark for the explanation.' },
    { q: 'Read {R:It did not roll in|inside of a well}. How is the fog in this story different from fog “in films”?', m: 2, n: 3, a: 'In films it rolls in so you can see it coming, but here it arrives suddenly, all at once, without warning.', g: '1 mark for films: gradual / visible; 1 mark for this fog: sudden.' },
    { q: 'The fog smells “like the inside of a well” ({L:inside of a well}). What feeling does this create?', m: 2, n: 3, a: 'A cold, damp, dark and enclosed feeling, as though Sam is trapped; it also feels old and slightly sinister.', g: '1 mark per relevant idea, up to 2.' },
    { q: 'Why is Sam “not so sure” that Aunt Bea was just trying to scare him ({L:not so sure})?', m: 2, n: 3, a: 'Now that he is actually lost in the fog beside the marsh, he understands how easily someone could wander off the road and be lost, so her stories seem true.', g: '1 mark for the situation; 1 mark for the link to the stories.' },
    { q: 'Give the meaning of each word as it is used in the passage.<br>(a) acres ({L:acres}) &nbsp;&nbsp; (b) drifted ({L:drifted})', m: 2, n: 2, a: '(a) large areas (of land) (b) moved slowly and gently, as if carried by air or water.', g: '1 mark each.' },
    { q: 'Read {R:He walked on|from everywhere at once}. How does the writer show that Sam is losing his sense of direction?', m: 3, n: 5, a: 'He has to feel for the edge of the road “with each step” because he cannot see. The question “Was it closer than before?” and the answer “He could not tell” show his uncertainty. “Every sound seemed to come from everywhere at once” shows that even his hearing cannot help him.', g: '1 mark per relevant, explained point, up to 3.' },
    { q: 'How does the writer make the light seem mysterious and dangerous? Use evidence from {R:Then he saw the light|candle being pinched}.', m: 6, n: 9, a: 'Model answer: At first the light seems friendly: a “soft, yellowish glow” like a lantern, and Sam feels “relief”. But it does not answer when he shouts; it “paused” and then “drifted further to the right, away from the road”, as if it is luring him towards the marsh. “It seemed to be waiting for him” gives it a will of its own. The danger becomes real when his foot sinks into mud that “sucked at his trainer”, verbs that make the marsh seem alive and hungry. Finally, the light goes out “like a candle being pinched”, which is sudden and eerie and suggests that its trick has failed.', g: '5–6: perceptive explanation of several details, including the change from friendly to dangerous. 3–4: clear explanation of some details. 1–2: simple comments.' },
    { q: 'What does Aunt Bea mean when she says, “They’re never who you think”? What does this suggest about the light?', m: 3, n: 4, a: 'She means that the lights on the marsh are not people with lanterns, even if they look like it. This suggests the light is something supernatural or a trick of nature that leads people into danger, and that Aunt Bea has seen or heard of it before.', g: '1 mark for “not a real person”; 1 mark for danger/luring; 1 mark for Aunt Bea knowing about it.' },
    { q: 'How do Sam’s feelings change through the passage? Refer to the <b>whole</b> passage.', m: 4, n: 7, a: 'At the start he is relaxed and a little careless (he stops to watch a heron and skim a stone). When the fog arrives he becomes uneasy and then frightened, talking aloud to calm himself. He feels relief when he sees the light, then terror when his foot sinks into the mud. At the end he is shaken but safe, and perhaps embarrassed or grateful when Aunt Bea arrives.', g: '1 mark per clearly supported stage of change, up to 4.' },
  ],
  grammar: [
    { q: 'Underline the <b>verbs</b> in this sentence:<br><i>The heron stood on one leg and stared at the water.</i>', m: 1, a: 'stood, stared', why: 'Verbs are doing or being words. Both are needed for the mark.' },
    { q: 'Rewrite this sentence correctly:<br><i>Sam and me walked across the causeway.</i>', m: 1, a: 'Sam and I walked across the causeway.', why: 'Use “I” when it is part of the subject. Test it: you would say “I walked”, not “me walked”.' },
    { q: 'Explain why a <b>dash</b> could be used in this sentence, and add it:<br><i>There was only one thing to do keep to the road.</i>', m: 2, a: 'There was only one thing to do – keep to the road. The dash introduces an explanation and adds emphasis.', why: '1 mark for placing the dash correctly; 1 mark for the explanation. A colon would also be correct.' },
    { q: 'Write the <b>plural</b> of: &nbsp; (a) <i>marsh</i> &nbsp; (b) <i>tide table</i> &nbsp; (c) <i>ferry</i>', m: 2, a: '(a) marshes (b) tide tables (c) ferries', why: 'Words ending in -sh add -es. Words ending in consonant + y change y to i and add -es. 2 marks for all three, 1 mark for two.' },
    { q: 'Rewrite this sentence, changing the <b>tense</b> to the present progressive (“is …ing”):<br><i>The fog rolled across the marsh.</i>', m: 1, a: 'The fog is rolling across the marsh.', why: 'The present progressive uses “is/are” + the -ing form of the verb.' },
    { q: 'Find a word in the passage that has the <b>suffix</b> <i>-ly</i> and say what word class it is.', m: 1, a: 'e.g. slowly / simply / gently — adverb', why: 'Many adverbs are formed by adding -ly to an adjective.' },
  ],
  write: [
    'Write a story called <i>Lost in the Fog</i>.',
    'Describe a journey you have made, real or imagined, in very bad weather.',
  ],
  plan: ['Fog removes sight, so use the other senses: sounds that come from nowhere, cold damp air, smells.', 'Create a clear danger and a ticking clock (like the tide in “Marsh Light”).', 'Build tension with short sentences and questions the character asks themselves.', 'End with a twist or an unanswered question, but make sure the main problem is resolved.'],
  exemplar: 'The fog came down so quickly that Lily lost sight of her own hand. She stopped on the path, heart thudding. Behind her, somewhere, was the youth hostel with its warm kitchen and steamed-up windows. Ahead, somewhere, was the edge of the cliff. She tried to remember which way the path had curved. Left? Right? The fog gave no answer, only a slow drip from the gorse bushes, like a clock counting down.',
},
// ───────────────────────────── 9 ─────────────────────────────
{
  title: 'Lane Four', kind: 'Fiction',
  lead: 'Priya is about to swim in the final of the 100 metres freestyle at a county swimming gala.',
  text: `The swimming pool smelled the way it always did, of chlorine and wet tiles and hot chips from the café upstairs. But today it sounded different. Today the balcony was crammed with parents waving banners and stamping their feet, and every shout bounced off the water and the high glass roof until the noise seemed to have a weight of its own.

Priya sat on the bench behind the blocks with her towel round her shoulders, shaking.

‘It’s just cold,’ she told Coach Malik, although the air was as warm as a greenhouse.

‘Course it is,’ he said. He crouched down so that his eyes were level with hers. ‘Listen. Forget the others. Forget the medals. You’ve got one job: swim your own race. Long strokes. Breathe every three. And when you think you’ve got nothing left at the last turn—’

‘—I’ve always got something left,’ Priya finished. He had said it a hundred times.

In lane five, Holly Marsh was doing stretches that looked as if they belonged in a ballet. Holly had won this race for the last two years. She was tall and calm and had a proper team tracksuit with her name embroidered on the back. When she noticed Priya watching, she smiled and gave a small nod, which was somehow worse than if she had ignored her.

‘Swimmers, take your marks.’

The hall went silent. Priya bent down and curled her toes over the edge of the block. The water below her was perfectly still and impossibly blue, and for one strange moment it seemed very far away.

The buzzer sounded.

She hit the water cleanly, and the noise of the crowd vanished. Down here there was only the roar of bubbles and the black line on the bottom of the pool, sliding beneath her like a road. Stroke, stroke, breathe. Stroke, stroke, breathe. At the first turn she glimpsed Holly’s feet, already a body length ahead.

Fifty metres. Her arms were starting to burn. Seventy-five. Her lungs were on fire. At the last turn, she knew, with complete certainty, that she had nothing left.

And then, somehow, she did.

She did not remember the last fifteen metres. She remembered only slamming her hand against the wall, ripping off her goggles and searching for the scoreboard through a blur of chlorine.

Lane five: first. Lane four: second, by eleven hundredths of a second.

Underneath, in small letters, a word she had never seen next to her name before: PB.

Priya floated on her back and laughed until she swallowed half the pool. Coach Malik was standing on the bench, waving both arms like a windmill. And from lane five, a hand reached across the rope.

‘Next year,’ said Holly, grinning, ‘I’m going to have to actually try.’`,
  gloss: [['freestyle', 'a swimming race in which most swimmers use front crawl'], ['blocks', 'the raised platforms swimmers dive from'], ['PB', 'personal best: a swimmer’s fastest ever time']],
  qs: [
    { q: 'Name <b>two</b> things the swimming pool smelled of.', m: 1, n: 1, a: 'Any two of: chlorine, wet tiles, hot chips.', g: 'Both needed.' },
    { q: 'Why does the noise in the pool seem to “have a weight of its own” ({L:a weight of its own})?', m: 2, n: 3, a: 'The crowd is so loud and the sound echoes off the water and the glass roof so much that it feels heavy and pressing, almost something you could touch.', g: '1 mark for loudness/echo; 1 mark for the idea of pressure or heaviness.' },
    { q: 'Priya says she is shaking because “It’s just cold”. What is the real reason, and how do we know?', m: 2, n: 3, a: 'She is nervous. We know because the air was “as warm as a greenhouse”, so she cannot really be cold; Coach Malik’s reply “Course it is” shows he knows it is nerves too.', g: '1 mark for nerves; 1 mark for evidence.' },
    { q: 'Write down <b>two</b> pieces of advice Coach Malik gives Priya.', m: 2, n: 2, a: 'Any two of: forget the others/the medals; swim your own race; long strokes; breathe every three; you’ve always got something left at the last turn.', g: '1 mark each.' },
    { q: 'Why does Priya think Holly’s smile and nod were “somehow worse than if she had ignored her” ({L:somehow worse})?', m: 2, n: 3, a: 'Holly seemed so calm and confident that her friendliness made Priya feel even more nervous, as if Holly did not see her as a threat.', g: '1 mark for Holly’s confidence; 1 mark for the effect on Priya.' },
    { q: 'Give the meaning of each word as it is used in the passage.<br>(a) crammed ({L:crammed}) &nbsp;&nbsp; (b) certainty ({L:certainty})', m: 2, n: 2, a: '(a) packed full / overcrowded (b) the feeling of being completely sure.', g: '1 mark each.' },
    { q: 'Read {R:She hit the water|nothing left.}. How does the writer use <b>sentence structure</b> to show what the race feels like for Priya?', m: 4, n: 6, a: 'The repeated short phrases “Stroke, stroke, breathe” copy the rhythm of swimming. The distances given in very short sentences, “Fifty metres.” “Seventy-five.”, speed up the pace and show the race passing quickly. Each one is followed by a growing description of pain (“burn”, “on fire”), so the reader feels the effort increasing. This builds to the long final sentence where she knows “with complete certainty, that she had nothing left”.', g: '1 mark per relevant, explained point about structure, up to 4. Comments only about vocabulary can get 2 marks at most.' },
    { q: '“And then, somehow, she did.” Why is this sentence effective? Think about its link to an earlier part of the story.', m: 3, n: 5, a: 'It echoes Coach Malik’s saying, “I’ve always got something left”, so the reader realises that his advice was true. Placed in its own paragraph straight after she thinks she has “nothing left”, it creates a dramatic turning point and shows her determination.', g: '1 mark for the link to Coach Malik; up to 2 marks for the effect.' },
    { q: 'Priya comes second, but she “laughed until she swallowed half the pool”. Why is she so happy?', m: 2, n: 3, a: 'She has swum a personal best, her fastest ever time, and came very close to beating Holly (eleven hundredths of a second), the champion.', g: '1 mark for the PB; 1 mark for being so close to Holly.' },
    { q: 'How does the writer’s presentation of Holly change during the passage? Use evidence.', m: 4, n: 6, a: 'At first Holly seems intimidating and almost perfect: she does stretches that look like ballet, she is “tall and calm”, has a proper tracksuit and has won for two years. Her smile makes Priya feel worse. At the end she seems friendly and good-humoured: she reaches across the rope and jokes that next year she will “actually have to try”, which shows she respects Priya as a rival.', g: '2 marks for the early presentation with evidence; 2 marks for the later presentation with evidence.' },
    { q: 'What do you think is the message of this story? Explain with evidence from the <b>whole</b> passage.', m: 4, n: 6, a: 'e.g. Success is not only about winning: doing your best matters most. Priya comes second but is delighted with her PB. Coach Malik tells her to forget the medals and swim her own race. The friendly ending with Holly shows that rivals can respect each other.', g: '1 mark for a sensible message; up to 3 marks for supporting evidence from different parts of the passage.' },
  ],
  grammar: [
    { q: 'Explain why a <b>dash</b> is used at the end of Coach Malik’s sentence: <i>“And when you think you’ve got nothing left at the last turn—”</i>', m: 1, a: 'To show that he is interrupted (Priya finishes his sentence).', why: 'A dash at the end of speech can show an interruption.' },
    { q: 'Write a sentence that includes a pair of <b>commas</b> to add extra information (parenthesis) about Holly.', m: 1, a: 'e.g. Holly, who had won the race twice, stretched on the poolside.', why: 'The words between the commas could be removed and the sentence would still make sense.' },
    { q: 'Change these words into <b>nouns</b>: &nbsp; (a) <i>certain</i> &nbsp; (b) <i>determine</i> &nbsp; (c) <i>calm</i>', m: 3, a: '(a) certainty (b) determination (c) calmness (or calm)', why: '1 mark each. Suffixes such as -ty, -ation and -ness make nouns.' },
    { q: 'Rewrite this sentence in <b>reported speech</b>:<br><i>“I’m going to have to actually try,” said Holly.</i>', m: 2, a: 'Holly said that she was going to have to actually try.', why: 'Reported speech has no inverted commas; the pronoun changes (I → she) and the tense moves back (am → was). 1 mark for structure, 1 for the tense/pronoun change.' },
    { q: 'Which word is an <b>adverb of time</b> in this sentence? <i>Priya will race again next year, but now she is resting.</i>', m: 1, a: 'now (also accept “again”)', why: 'Adverbs of time tell us when something happens. (“Next year” is a time phrase, not a single adverb.)' },
    { q: 'Circle the correct word: &nbsp; <i>Priya swam (faster / fastest) than she had ever swum before.</i>', m: 1, a: 'faster', why: 'When comparing two things (her time now and before), use the comparative “faster”.' },
  ],
  write: [
    'Write a story about a competition, race or performance in which the main character learns something important.',
    'Write a speech for your class persuading them that taking part in sport or the arts is more important than winning.',
  ],
  plan: ['Choose a competition you can describe well: a race, a spelling bee, a music exam, a football match.', 'Build up to the big moment slowly (nerves, advice, the rival), then make the moment itself fast-paced, as in “Lane Four”.', 'Make the lesson clear but not preachy: show it through what the character does and says.', 'For the speech: address the audience directly, use rhetorical questions, examples and a memorable ending.'],
  exemplar: 'The hall was so quiet that I could hear my own heartbeat in my ears, like someone knocking on a door. Mrs Fielding nodded. I lifted my violin, and the first note came out thin and shaky, like a cat stepping on a cold floor. I wanted to stop. Then I remembered what Grandma said about mistakes: they are only full stops if you let them be.',
},
// ───────────────────────────── 10 ─────────────────────────────
{
  title: 'Keepers of the Light', kind: 'Non-fiction',
  lead: 'This passage is from an article about the history of lighthouses around the coast of the United Kingdom.',
  text: `For hundreds of years, the most important job on Britain’s coastline belonged to a small group of people who lived on rocks in the middle of the sea. They were called lighthouse keepers, and their work kept countless ships and sailors safe.

A lighthouse has one simple purpose: to warn ships of danger and to help them find their way. Before satellites and electronic maps, a ship’s captain at night relied on lights along the coast. Each lighthouse flashes in its own pattern, so a sailor who counts the flashes can tell exactly which lighthouse it is, and therefore where the ship is.

Keeping that light shining was hard and unglamorous work. In the early days, the light came from candles or oil lamps, which had to be lit at sunset and watched all night. Wicks had to be trimmed and the great glass lenses polished until they sparkled, because a smear of soot could make the light dimmer. The brass had to gleam. Logbooks recorded the weather every few hours. In fog, keepers might have to sound a foghorn or ring a bell for hours at a time.

Life on an offshore lighthouse could be lonely. Keepers usually worked in teams of three, taking turns to keep watch, and spent several weeks at a time on the rock before a relief boat could take them home. In stormy weather, that boat sometimes could not land for days or even weeks, and the keepers had to make their supplies last. Waves could break right over the top of the tower. One keeper described feeling the whole building tremble ‘like a tuning fork’ when a big sea hit it.

So why would anyone choose such a life? Many keepers spoke of the deep satisfaction of the job: of knowing that, somewhere out in the darkness, a crew was safe because of them. Some loved the peace, the wildlife and the wide skies. Others simply valued the steady routine.

During the twentieth century, technology gradually changed everything. Electric lights replaced oil lamps, and machines could switch the light on and off automatically. One by one, the lighthouses no longer needed people living in them. In 1998, the last keepers left North Foreland lighthouse in Kent, and the era of the British lighthouse keeper came to an end.

The lights themselves still shine, controlled and checked from far away. But the logbooks have been closed, the brass is no longer polished by hand, and the long, patient watches of the keepers are now only a memory.`,
  gloss: [['offshore', 'out at sea, away from the land'], ['relief boat', 'a boat that brings new workers to take over'], ['era', 'a period of time in history']],
  qs: [
    { q: 'What is the “one simple purpose” of a lighthouse?', m: 1, n: 2, a: 'To warn ships of danger and help them find their way.', g: 'Accept either part.' },
    { q: 'How can a sailor tell which lighthouse they are looking at?', m: 2, n: 3, a: 'Each lighthouse flashes in its own pattern, so by counting the flashes the sailor can identify it (and work out where the ship is).', g: '1 mark for the pattern; 1 mark for counting/identifying.' },
    { q: 'Give <b>three</b> tasks that lighthouse keepers had to do, according to the third paragraph.', m: 3, n: 3, a: 'Any three of: light the lamps at sunset; watch them all night; trim the wicks; polish the lenses; polish the brass; record the weather in logbooks; sound the foghorn or ring a bell in fog.', g: '1 mark each.' },
    { q: 'Why was it important to keep the lenses clean?', m: 1, n: 2, a: 'Because a smear of soot could make the light dimmer, so ships might not see it.', g: '' },
    { q: 'Give the meaning of each word as it is used in the passage.<br>(a) unglamorous ({L:unglamorous}) &nbsp;&nbsp; (b) countless ({L:countless})', m: 2, n: 2, a: '(a) not exciting or attractive; dull and hard (b) too many to count / a great many.', g: '1 mark each.' },
    { q: 'Explain in your own words why life on an offshore lighthouse could be difficult. Give <b>three</b> reasons.', m: 3, n: 5, a: 'Keepers were away from their families for weeks at a time; bad weather could stop the relief boat, so they ran short of supplies; storms were frightening, with waves breaking over the tower and the building shaking; there were only three of them, so it was lonely.', g: '1 mark per reason in the pupil’s own words. Copied phrases without explanation: maximum 1 mark.' },
    { q: 'One keeper described the tower trembling “like a tuning fork”. What does this comparison suggest?', m: 2, n: 3, a: 'A tuning fork vibrates strongly and hums when it is struck, so the comparison suggests that the waves hit the lighthouse so hard that the whole building shook and perhaps rang with the impact.', g: '1 mark for vibration/shaking; 1 mark for the force of the waves.' },
    { q: 'Why does the writer begin the fifth paragraph with a question?', m: 2, n: 3, a: 'To make the reader think about the puzzle, after hearing how hard the job was, and to introduce the next section, which gives the answer (the reasons people enjoyed the work).', g: '1 mark for engaging the reader; 1 mark for linking/structure.' },
    { q: 'What brought the job of lighthouse keeper to an end? Explain using evidence.', m: 2, n: 3, a: 'Technology: electric lights replaced oil lamps and machines could switch the lights on and off automatically, so people were no longer needed.', g: '1 mark for technology / automation; 1 mark for a specific detail.' },
    { q: 'How does the writer feel about lighthouse keepers? Use evidence from the <b>whole</b> passage to support your answer.', m: 6, n: 9, a: 'Model answer: The writer admires and respects them. From the opening, the writer calls theirs “the most important job on Britain’s coastline” and says they kept “countless” sailors safe. The detailed list of hard tasks shows respect for their dedication, and the writer is sympathetic about their loneliness and danger. The writer understands why they loved the job, mentioning “deep satisfaction”. The ending is sad and nostalgic: phrases like “the logbooks have been closed” and “now only a memory” suggest the writer feels something valuable has been lost.', g: '5–6: a clear view supported by well-chosen evidence from across the passage, including the ending. 3–4: a clear view with some support. 1–2: a simple view with little evidence.' },
    { q: 'This passage is non-fiction. Give <b>two</b> features that show this, with an example of each.', m: 2, n: 3, a: 'Facts and dates (“In 1998, the last keepers left North Foreland”); a clear topic for each paragraph; explanation of how things work (flashing patterns); a quotation from a real person (“like a tuning fork”); no invented characters or plot.', g: '1 mark per feature with an example.' },
  ],
  grammar: [
    { q: 'Rewrite this sentence in the <b>active voice</b>:<br><i>The lamps were lit by the keepers at sunset.</i>', m: 2, a: 'The keepers lit the lamps at sunset.', why: 'In the active voice, the person doing the action (the keepers) is the subject. 1 mark for the structure, 1 for the correct verb “lit”.' },
    { q: 'Add the missing punctuation (a colon and commas):<br><i>Keepers had three main jobs keeping the light burning cleaning the lenses and recording the weather.</i>', m: 2, a: 'Keepers had three main jobs: keeping the light burning, cleaning the lenses and recording the weather.', why: 'A colon introduces the list; commas separate the items. 1 mark for the colon, 1 mark for the commas.' },
    { q: 'What does the prefix <i>auto-</i> mean in <i>automatically</i>?', m: 1, a: 'self / by itself', why: 'Other examples: autograph (self-writing), autobiography.' },
    { q: 'Write the correct form: <i>Neither of the keepers (was / were) able to sleep during the storm.</i>', m: 1, a: 'was', why: '“Neither” is singular, so it takes “was”.' },
    { q: 'Which of these is a <b>complex sentence</b> (one containing a subordinate clause)? Tick one.<br>A &nbsp; The light flashed. &nbsp;&nbsp; B &nbsp; The light flashed and the ship turned. &nbsp;&nbsp; C &nbsp; When the light flashed, the ship turned.', m: 1, a: 'C', why: '“When the light flashed” is a subordinate clause; it does not make sense on its own.' },
    { q: 'Find a word in the passage that contains the <b>silent letter</b> <i>g</i> or <i>gh</i>.', m: 1, a: 'e.g. light, lighthouse, night, brought', why: 'In “light” and “night” the letters gh are not pronounced.' },
    { q: 'Rewrite with the correct <b>apostrophe</b>: <i>The ships captain read the keepers logbook.</i> (one captain, one keeper)', m: 2, a: 'The ship’s captain read the keeper’s logbook.', why: '1 mark each.' },
  ],
  write: [
    'Imagine you are a lighthouse keeper on a stormy night. Write a story or a series of logbook entries describing what happens.',
    'Write an article for a school magazine about a job from the past that no longer exists, or about a job you would like to do in the future.',
  ],
  plan: ['For logbook entries: use times as headings (e.g. 21:00, 23:30, 02:15), brief factual notes mixed with feelings, and build the drama through the night.', 'Use facts from the passage to make it realistic: the lamp, the lenses, the relief boat, waves breaking over the tower.', 'For the article: use a headline, an engaging opening, paragraphs with clear topics, a question to the reader and a strong conclusion.', 'Check that your tenses are consistent.'],
  exemplar: '21:00 — Wind north-westerly, rising. Lamp lit at sunset as usual. Barometer falling fast; Tom says he has never seen it so low. 23:30 — Waves now breaking over the gallery rail. The tower hums with every blow, like a great bell. We have tied down everything that can move. Somewhere out there, a ship is carrying a light we can barely see.',
},
];
