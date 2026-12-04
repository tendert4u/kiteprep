// Content for the foundation skills check (assets/js/skills.js). Everything here was written for KitePrep:
// original reading passages with question pools, spelling words in original sentences (the words themselves are
// from the national curriculum's Year 2 common exception words, the Years 3–4 spelling list and taught patterns), and grammar sentence banks.
// Reading questions: [skill, question, correct answer, [three wrong answers], explanation for parents].

export const PASSAGES = {
  3: [
    { key: 'puddle', title: 'The Puddle Boat', kind: 'story', text: [
      'It had rained all morning. When the sun came out, Ben and his sister Ruby ran into the garden in their wellies.',
      'Ruby folded a sheet of paper into a little boat. She put it on the biggest puddle and gave it a gentle push. The boat wobbled, then sailed across to the other side.',
      '“My turn!” shouted Ben. He blew so hard that the boat tipped over and sank. Ben’s face went red.',
      'Ruby laughed kindly. “Let’s make another one,” she said, “and this time we can blow softly together.”'],
    qs: [
      ['retrieval', 'What did Ruby use to make the boat?', 'A sheet of paper', ['A plastic cup', 'A piece of wood', 'A leaf'], 'The text says Ruby “folded a sheet of paper into a little boat”.'],
      ['retrieval', 'What were the children wearing on their feet?', 'Wellies', ['Slippers', 'Trainers', 'Sandals'], 'They “ran into the garden in their wellies”.'],
      ['retrieval', 'Where did Ruby put the boat?', 'On the biggest puddle', ['In the bath', 'In the pond', 'On the kitchen table'], 'She “put it on the biggest puddle”.'],
      ['vocab-context', 'The boat “wobbled”. What does “wobbled” mean?', 'Moved from side to side', ['Stayed very still', 'Went very fast', 'Flew into the air'], 'Something that wobbles shakes or rocks from side to side.'],
      ['inference', 'Why did the boat sink when Ben had a turn?', 'He blew too hard', ['The puddle dried up', 'Ruby pushed it', 'It started raining again'], 'Ben “blew so hard that the boat tipped over and sank”.'],
      ['inference', 'Why did Ben’s face go red?', 'He felt embarrassed', ['He was too hot', 'He was very happy', 'He had a cold'], 'His boat sank in front of his sister, so he probably felt embarrassed.'],
      ['inference', 'What kind of sister is Ruby?', 'Kind and helpful', ['Mean and bossy', 'Shy and quiet', 'Cross and grumpy'], 'She laughs “kindly” and offers to make another boat together.'],
      ['structure', 'What happened at the end of the story?', 'Ruby suggested they make another boat together', ['Ben made a boat on his own', 'The children went back inside', 'It started to rain again'], 'In the last paragraph Ruby says, “Let’s make another one.”'],
    ] },
    { key: 'owls', title: 'Owls', kind: 'information text', text: [
      'Owls are birds that hunt at night. They have big eyes that help them to see in the dark.',
      'An owl cannot move its eyes like we can. Instead, it turns its whole head to look around. Some owls can turn their heads almost all the way round!',
      'Owls have soft feathers, so they fly without making a sound. This means mice and voles do not hear them coming.',
      'During the day, most owls rest in trees, barns or old buildings.'],
    qs: [
      ['retrieval', 'When do owls hunt?', 'At night', ['In the morning', 'At lunchtime', 'Only in summer'], 'The first sentence says owls “hunt at night”.'],
      ['retrieval', 'Where do most owls rest during the day?', 'In trees, barns or old buildings', ['In holes under the ground', 'On the beach', 'In ponds'], 'The last paragraph lists trees, barns or old buildings.'],
      ['retrieval', 'What helps owls to see in the dark?', 'Their big eyes', ['Their soft feathers', 'Their sharp claws', 'Their long tails'], 'They “have big eyes that help them to see in the dark”.'],
      ['vocab-context', 'Owls “hunt” at night. What does “hunt” mean?', 'Look for animals to catch and eat', ['Sleep', 'Sing loudly', 'Build a nest'], 'Owls hunt mice and voles: they look for them to catch and eat.'],
      ['inference', 'Why does an owl turn its whole head?', 'Because it cannot move its eyes', ['Because its neck is sore', 'To keep warm', 'To scare other birds'], 'The text says an owl cannot move its eyes, so it turns its head instead.'],
      ['inference', 'Why is it useful that owls fly without a sound?', 'Their prey does not hear them coming', ['So they do not wake people up', 'So they can sing better', 'So they can fly faster'], 'Mice and voles “do not hear them coming”, so they are easier to catch.'],
      ['structure', 'What is this text mainly about?', 'How owls live and hunt', ['How to build a bird box', 'A story about a lost owl', 'Why mice live in barns'], 'Every paragraph gives facts about owls.'],
      ['structure', 'What kind of text is this?', 'An information text', ['A poem', 'A letter', 'A fairy tale'], 'It gives true facts about owls, so it is an information text.'],
    ] },
    { key: 'sandwich', title: 'The Picnic Plan', kind: 'story', text: [
      'Grandma said they could have a picnic in the park if Zoe helped to make the sandwiches.',
      'Zoe washed her hands. She spread butter on the bread, added cheese and cut each sandwich into four little triangles. Grandma packed apples, a flask of tea and a bottle of water.',
      'At the park, they chose a sunny spot under a big tree. Just as Zoe opened the box, a cheeky duck waddled over and grabbed a triangle!',
      'Zoe giggled. “Next time,” she said, “we’ll bring a sandwich for the ducks too.”'],
    qs: [
      ['retrieval', 'What did Zoe put in the sandwiches?', 'Cheese', ['Jam', 'Ham', 'Egg'], 'She “spread butter on the bread, added cheese”.'],
      ['retrieval', 'What shape did Zoe cut the sandwiches into?', 'Triangles', ['Squares', 'Circles', 'Stars'], 'She cut each one “into four little triangles”.'],
      ['retrieval', 'Where did they sit in the park?', 'Under a big tree', ['Next to the pond', 'On a bench', 'By the swings'], 'They “chose a sunny spot under a big tree”.'],
      ['vocab-context', 'The duck “waddled” over. What does “waddled” mean?', 'Walked with short, rocking steps', ['Flew quickly', 'Swam fast', 'Ran away'], 'Ducks waddle: they walk with short steps, rocking from side to side.'],
      ['inference', 'Why did Zoe help to make the sandwiches?', 'So that they could go on a picnic', ['Because she was very hungry', 'Because Grandma was ill', 'To feed the ducks'], 'Grandma said they could have a picnic “if Zoe helped”.'],
      ['inference', 'How did Zoe feel when the duck took a sandwich?', 'Amused', ['Angry', 'Frightened', 'Sad'], 'She “giggled”, which shows she found it funny.'],
      ['structure', 'Which of these happened first?', 'Zoe washed her hands', ['A duck grabbed a sandwich', 'They chose a sunny spot', 'Zoe opened the box'], 'Washing her hands comes in the second paragraph, before they go to the park.'],
      ['structure', 'What does Zoe plan to do next time?', 'Bring a sandwich for the ducks', ['Stay at home', 'Leave the box closed', 'Go to a different park'], 'In the last paragraph she says they will bring a sandwich for the ducks.'],
    ] },
  ],
  4: [
    { key: 'kite', title: 'The Runaway Kite', kind: 'story', text: [
      'Maya held the string tightly as the red kite climbed above Hilltop Park. The wind tugged at it like an excited puppy pulling on a lead. Her grandad smiled and told her to let out a little more string.',
      'Suddenly, a strong gust snatched the string from her fingers. The kite swooped over the pond and snagged in the branches of a tall oak tree. Maya’s shoulders drooped and her eyes stung.',
      '“Don’t worry,” said Grandad. He walked slowly to the shed beside the café and came back with a long rake. Standing on tiptoe, he hooked the trailing string and gently lowered the kite to the grass.',
      'Maya hugged him. “Next time,” she said, “I’ll wrap the string around my wrist.”'],
    qs: [
      ['retrieval', 'What colour was the kite?', 'Red', ['Blue', 'Yellow', 'Green'], 'The first sentence says it was “the red kite”.'],
      ['retrieval', 'Where did the kite get stuck?', 'In the branches of an oak tree', ['On the roof of the café', 'In the middle of the pond', 'On top of the shed'], 'The text says it “snagged in the branches of a tall oak tree”.'],
      ['vocab-context', 'In the sentence “The wind tugged at it”, which word is closest in meaning to “tugged”?', 'pulled', ['pushed', 'stroked', 'dropped'], 'To tug is to pull sharply, like a puppy pulling on its lead.'],
      ['inference', 'How did Maya feel when the kite got stuck?', 'Upset', ['Excited', 'Bored', 'Cross with Grandad'], 'Her “shoulders drooped and her eyes stung”: clues that she was upset and close to tears.'],
      ['inference', 'Why did Grandad fetch a rake?', 'To reach the string that was high up in the tree', ['To tidy up the leaves', 'To mend the broken kite', 'To dig a hole for the kite'], 'He used it to hook “the trailing string”, which he could not reach by hand.'],
      ['vocab-context', 'The wind is described as being “like an excited puppy pulling on a lead”. What does this tell you about the wind?', 'It was pulling hard and in a lively way', ['It was gentle and calm', 'It was very cold', 'It was making a barking noise'], 'An excited puppy pulls hard and jumps about, so the wind was strong and lively.'],
      ['structure', 'Which of these happened first?', 'Grandad told Maya to let out more string.', ['A gust snatched the string from Maya’s fingers.', 'Grandad fetched a rake from the shed.', 'Maya hugged Grandad.'], 'Grandad’s advice comes in the first paragraph, before the gust.'],
      ['structure', 'What has Maya learned by the end of the story?', 'To hold the string more safely', ['Never to fly a kite again', 'How to climb a tree', 'To keep away from the pond'], 'She says she will wrap the string around her wrist next time.'],
    ] },
    { key: 'hedgehogs', title: 'Hedgehogs', kind: 'information text', text: [
      'Hedgehogs are small, spiky mammals that come out at night to look for food. They eat beetles, caterpillars, worms and slugs, which is why many gardeners are pleased to see them.',
      'A hedgehog’s back is covered in about five thousand spines. When it feels frightened, it curls into a tight ball so that only the spines are showing. This keeps its soft face and tummy safe.',
      'In autumn, hedgehogs eat as much as they can. Then, from about November to March, they hibernate in nests of dry leaves. During hibernation, their heartbeat slows right down to save energy.',
      'You can help hedgehogs by leaving a small gap at the bottom of your garden fence. This lets them travel between gardens to find food and a mate.'],
    qs: [
      ['retrieval', 'When do hedgehogs come out to look for food?', 'At night', ['At midday', 'Only in winter', 'Only when it rains'], 'The first sentence says they “come out at night to look for food”.'],
      ['retrieval', 'About how many spines does a hedgehog have?', '5,000', ['500', '50', '50,000'], 'The text says “about five thousand spines”.'],
      ['retrieval', 'Where do hedgehogs hibernate?', 'In nests of dry leaves', ['Under ponds', 'Inside garden fences', 'In tunnels under roads'], 'Paragraph 3: “they hibernate in nests of dry leaves”.'],
      ['vocab-context', 'What does “hibernate” mean in this text?', 'Rest through the winter with the body slowed down', ['Move to a new home', 'Eat as much as possible', 'Hide from gardeners'], 'The text explains that during hibernation the heartbeat slows to save energy over the winter months.'],
      ['inference', 'Why are many gardeners pleased to see hedgehogs?', 'Hedgehogs eat slugs and other creatures that damage plants', ['Hedgehogs dig the soil for them', 'Hedgehogs are very rare', 'Hedgehogs keep cats away'], 'Slugs and caterpillars eat garden plants, and hedgehogs eat them.'],
      ['inference', 'Why does a hedgehog curl into a ball?', 'To protect its soft face and tummy', ['To keep warm in summer', 'To roll down hills faster', 'To fall asleep'], 'It curls up “when it feels frightened”, so only the spines show.'],
      ['inference', 'How does a gap under a garden fence help hedgehogs?', 'It lets them move between gardens to find food and a mate', ['It gives them a warm place to sleep', 'It keeps foxes out of the garden', 'It lets rain drain away'], 'The last paragraph explains that the gap lets them travel between gardens.'],
      ['structure', 'What is the main purpose of this text?', 'To give information about hedgehogs', ['To tell a made-up story', 'To persuade people to buy a hedgehog', 'To give instructions for building a fence'], 'It is an information text: it gives facts about how hedgehogs live.'],
    ] },
    { key: 'race', title: 'Slow and Steady', kind: 'story', text: [
      'Leo had practised the egg-and-spoon race every evening for a week. He balanced a potato on a wooden spoon and walked up and down the hallway until his arm ached.',
      'On sports day, the whistle blew and the runners set off. Leo kept his eyes fixed on the egg and took small, steady steps. Halfway down the track, Priya rushed past him. Then her egg wobbled, bounced off the spoon and rolled away across the grass.',
      'Leo did not speed up. He kept walking carefully and crossed the line in second place, with his egg still sitting safely on the spoon.',
      'That afternoon, his teacher handed him a silver sticker. “Slow and steady,” she said with a wink. Leo grinned all the way home.'],
    qs: [
      ['retrieval', 'What did Leo use instead of an egg when he practised?', 'A potato', ['A ball', 'A stone', 'An apple'], 'Paragraph 1: “He balanced a potato on a wooden spoon”.'],
      ['retrieval', 'Where did Leo practise?', 'In the hallway', ['In the park', 'In the school playground', 'In the garden'], 'He “walked up and down the hallway”.'],
      ['retrieval', 'In what place did Leo finish the race?', 'Second', ['First', 'Third', 'Last'], 'He “crossed the line in second place”.'],
      ['vocab-context', 'Leo took “small, steady steps”. Which word is closest in meaning to “steady”?', 'even', ['fast', 'shaky', 'noisy'], 'Steady steps are even and controlled, not wobbly.'],
      ['inference', 'Why did Priya’s egg fall off?', 'She was going too fast', ['Leo bumped into her', 'It started to rain', 'Her spoon broke'], 'She “rushed past” and then her egg wobbled: rushing made it fall.'],
      ['inference', 'What did the teacher mean when she said “Slow and steady”?', 'Leo did well because he was careful instead of rushing', ['Leo should run faster next time', 'Leo was too slow to win', 'Leo needed more practice'], 'Leo’s careful steps kept his egg on the spoon, which is why he did well.'],
      ['inference', 'How did Leo feel at the end of the day?', 'Proud and happy', ['Disappointed', 'Worried', 'Bored'], 'He “grinned all the way home”.'],
      ['structure', 'What happened straight after the whistle blew?', 'The runners set off.', ['Priya rushed past Leo.', 'Priya’s egg rolled away.', 'Leo crossed the line.'], 'The sentence says “the whistle blew and the runners set off”.'],
    ] },
  ],
  5: [
    { key: 'lighthouse', title: 'The Keeper’s Daughter', kind: 'story', text: [
      'Every evening, Ada climbed the one hundred and twelve steps of Gull Point lighthouse with her father. While he polished the great glass lens, she wound the clockwork that turned the lamp, counting each turn under her breath.',
      'One stormy night in October, her father was called away to help a fisherman whose boat had been damaged in the harbour. “Keep the light turning,” he said, pulling on his oilskin coat. “Ships are relying on us tonight.”',
      'The wind howled around the tower and rain lashed against the windows. At midnight, Ada heard a grinding noise. The lamp had stopped. Her heart hammered. Somewhere out in the darkness, a ship might be heading straight for the rocks.',
      'She remembered how her father always oiled the gears when they stiffened in the cold. With trembling hands, she found the oil can, dripped oil onto the cogs and pushed the handle with all her strength. Slowly, the lamp began to turn again, sweeping its beam across the black water.',
      'At dawn, her father returned to find her asleep beside the clockwork, the light still turning above her.'],
    qs: [
      ['retrieval', 'How many steps does the lighthouse have?', '112', ['100', '120', '211'], 'Paragraph 1: “one hundred and twelve steps”.'],
      ['retrieval', 'Why was Ada’s father called away?', 'To help a fisherman whose boat was damaged', ['To fetch more oil for the lamp', 'To mend a window in the tower', 'To meet a ship in the harbour'], 'Paragraph 2 says he went to help a fisherman whose boat had been damaged.'],
      ['vocab-context', '“Rain lashed against the windows.” What does “lashed” suggest?', 'The rain hit the windows hard', ['The rain dripped gently', 'The rain stopped suddenly', 'The rain turned to ice'], 'To lash is to strike hard, like a whip. It shows how fierce the storm was.'],
      ['inference', '“Her heart hammered.” What does this tell you about Ada?', 'She was frightened', ['She was bored', 'She was excited about a party', 'She was sleepy'], 'A pounding heart is a sign of fear; she was afraid a ship might hit the rocks.'],
      ['inference', 'Why was it so important to keep the light turning?', 'To warn ships away from the rocks', ['To keep the tower warm', 'To help Ada read at night', 'To show her father the way home'], 'The text says a ship “might be heading straight for the rocks” without the light.'],
      ['inference', 'How did Ada know how to fix the lamp?', 'She had watched her father oil the gears before', ['The fisherman told her', 'She read the instructions', 'She guessed and got lucky'], '“She remembered how her father always oiled the gears.”'],
      ['vocab-context', 'Which word shows that Ada was nervous while she worked?', 'trembling', ['slowly', 'strength', 'sweeping'], '“With trembling hands” shows she was shaking with nerves.'],
      ['structure', 'Which word best describes Ada in this story?', 'Resourceful', ['Careless', 'Lazy', 'Unkind'], 'She solved the problem on her own using what she had learned. Resourceful means good at finding ways to solve problems.'],
    ] },
    { key: 'bees', title: 'Why Do We Need Bees?', kind: 'information text', text: [
      'Bees are some of the hardest-working creatures on Earth. As a honeybee collects nectar from a flower, tiny grains of pollen stick to the hairs on its body. When it visits the next flower, some of that pollen rubs off. This process, called pollination, allows plants to make seeds and fruit.',
      'Around one third of the food we eat depends on pollinators such as bees. Apples, strawberries, tomatoes and almonds would all be much harder to grow without them.',
      'Sadly, the number of bees in many countries has fallen. Scientists believe there are several reasons: some wild flowers have disappeared, certain chemicals sprayed on crops can harm insects, and changes in the weather can affect when flowers bloom.',
      'The good news is that everyone can help. Planting flowers such as crocuses in spring, lavender in summer and ivy in autumn gives bees food for most of the year. Leaving a corner of a garden or school field to grow wild creates shelter, and a shallow dish of water with pebbles gives thirsty bees somewhere safe to land.'],
    qs: [
      ['retrieval', 'What sticks to the hairs on a bee’s body?', 'Pollen', ['Nectar', 'Honey', 'Water'], 'Paragraph 1: “tiny grains of pollen stick to the hairs on its body”.'],
      ['vocab-context', 'Using the text, what is pollination?', 'Moving pollen between flowers so plants can make seeds and fruit', ['Making honey inside a hive', 'Collecting nectar to drink', 'Spraying chemicals on crops'], 'The first paragraph explains pollination step by step.'],
      ['retrieval', 'About how much of the food we eat depends on pollinators?', 'About one third', ['About half', 'All of it', 'About one tenth'], 'Paragraph 2: “Around one third of the food we eat”.'],
      ['retrieval', 'Which of these is NOT given as a reason why bee numbers have fallen?', 'There are too many beekeepers', ['Some wild flowers have disappeared', 'Chemicals sprayed on crops can harm insects', 'Changes in the weather affect when flowers bloom'], 'The text gives three reasons; beekeepers are not mentioned.'],
      ['inference', 'Why does the writer suggest planting crocuses, lavender and ivy?', 'They flower at different times, so bees have food for most of the year', ['They are the cheapest flowers to buy', 'They keep other insects away', 'Bees cannot eat any other flowers'], 'Each flower is linked to a different season: spring, summer and autumn.'],
      ['inference', 'Why are pebbles put in the dish of water?', 'So bees can land safely without falling in', ['To keep the water cold', 'To stop birds drinking it', 'To make the dish look pretty'], 'The text says the pebbles give bees “somewhere safe to land”.'],
      ['structure', 'The last paragraph is mainly about…', 'ways people can help bees', ['why bees are disappearing', 'how honey is made', 'which foods need bees'], 'It begins “The good news is that everyone can help” and lists ways to help.'],
      ['vocab-context', 'Which word in paragraph 3 shows how the writer feels about bee numbers falling?', 'Sadly', ['Scientists', 'several', 'affect'], '“Sadly” shows the writer thinks it is a bad thing.'],
    ] },
    { key: 'capsule', title: 'The Time Capsule', kind: 'story', text: [
      'When the builders began knocking down the old bike shed at Ferncroft Primary, they found a rusty metal box buried beneath the concrete. Mr Okafor, the head teacher, carried it into the hall as if it were made of glass.',
      'Inside, wrapped in a plastic bag, were a cassette tape, a newspaper dated 14th June 1994 and a bundle of letters tied with string. On top lay a note: ‘To the pupils who find this – we hope your school is still a happy place.’',
      'Year 5 were given the job of reading the letters. Zara’s letter had been written by a girl called Helen, who described her favourite lunch (spaghetti hoops on toast), her best friend Nadia and her dream of becoming a vet.',
      '‘I wonder if she ever became one,’ Zara said thoughtfully.',
      'Mr Okafor smiled. That afternoon he made a few phone calls. The following week, a woman with silver-streaked hair walked into assembly carrying a stethoscope. ‘Hello,’ she said, her voice wobbling slightly. ‘I’m Helen. I think you’ve been reading my letter.’'],
    qs: [
      ['retrieval', 'Where was the metal box found?', 'Under the concrete of the old bike shed', ['Behind the school hall', 'In the head teacher’s office', 'In the school field'], 'Paragraph 1: “buried beneath the concrete” of the old bike shed.'],
      ['retrieval', 'What date was on the newspaper?', '14th June 1994', ['14th June 1949', '4th July 1994', '14th June 2004'], 'Paragraph 2 gives the date: 14th June 1994.'],
      ['vocab-context', 'Mr Okafor “carried it into the hall as if it were made of glass”. This means he carried it…', 'very carefully', ['very quickly', 'angrily', 'carelessly'], 'Glass breaks easily, so he handled the box as gently as he could.'],
      ['inference', 'Why do you think Mr Okafor made some phone calls?', 'To try to find Helen', ['To order a new bike shed', 'To complain to the builders', 'To sell the old newspaper'], 'Zara wondered what happened to Helen, and the next week Helen arrived.'],
      ['inference', 'What does the stethoscope suggest about Helen?', 'Her dream came true and she became a vet', ['She was feeling ill', 'She had become a music teacher', 'She had borrowed it from the school nurse'], 'Vets use stethoscopes, and Helen’s letter said she dreamed of becoming a vet.'],
      ['inference', 'Why was Helen’s voice “wobbling slightly”?', 'She felt emotional about hearing her letter again', ['She had a sore throat', 'She was cross with the children', 'She was out of breath from running'], 'Seeing her childhood letter again after so long would be moving.'],
      ['retrieval', 'Who was Helen’s best friend?', 'Nadia', ['Zara', 'Mr Okafor', 'Ada'], 'Paragraph 3: “her best friend Nadia”.'],
      ['structure', 'Which would be the best new title for this story?', 'A Letter from the Past', ['The New Bike Shed', 'Spaghetti Hoops for Lunch', 'How to Become a Vet'], 'The story is about a letter written years ago and the person who wrote it.'],
    ] },
  ],
};

// Spelling: [word, sentence]. The child hears the word, the sentence, then the word again, and types it.
export const SPELLING = {
  3: {
    common: [['because', 'I wore my coat because it was cold.'], ['people', 'Lots of people came to the fair.'], ['water', 'Please can I have a glass of water?'], ['again', 'Can we read that story again?'],
      ['friend', 'My friend lives next door.'], ['school', 'We walk to school every day.'], ['could', 'I could see the sea from my window.'], ['would', 'Would you like an apple?'],
      ['every', 'We go swimming every Saturday.'], ['pretty', 'She picked a pretty flower.'], ['after', 'We had pudding after dinner.'], ['should', 'You should wear a hat in the sun.'],
      ['children', 'The children played in the park.'], ['climb', 'The cat likes to climb trees.'], ['busy', 'The road was very busy.'], ['great', 'We had a great day at the beach.'],
      ['many', 'How many sweets are in the jar?'], ['money', 'I saved my money in a jar.'], ['even', 'It was cold, even in the sunshine.'], ['old', 'My grandad has an old bike.']],
    affixes: [['careful', 'Be careful with the hot pan.'], ['helpful', 'Thank you for being so helpful.'], ['playing', 'We were playing tag in the garden.'], ['jumped', 'The frog jumped into the pond.'],
      ['quickly', 'The rabbit ran quickly into its hole.'], ['sadness', 'There was sadness when the holiday ended.'], ['hopeless', 'The old pen was hopeless, so I used a pencil.'], ['enjoyment', 'We read for enjoyment.'],
      ['happily', 'The baby smiled happily.'], ['baking', 'We are baking a cake for Dad.']],
    homophones: [['there', 'Put your bag over there.'], ['their', 'The children put on their coats.'], ['see', 'I can see a rainbow.'], ['sea', 'We paddled in the sea.'],
      ['two', 'I have two brothers.'], ['here', 'Come and sit here next to me.'], ['hear', 'Can you hear the birds singing?'], ['blue', 'The sky is bright blue.'],
      ['night', 'The owl hoots at night.'], ['one', 'I ate one biscuit.']],
  },
  4: {
    common: [['answer', 'Please write your answer in the box.'], ['busy', 'The shop was very busy on Saturday.'], ['caught', 'Sam caught the ball with one hand.'], ['different', 'Every snowflake is different.'],
      ['early', 'We woke up early to watch the sunrise.'], ['enough', 'Is there enough cake for everyone?'], ['favourite', 'Blue is my favourite colour.'], ['group', 'Our group made a model volcano.'],
      ['heard', 'I heard an owl in the night.'], ['island', 'The boat sailed to a tiny island.'], ['library', 'I borrowed two books from the library.'], ['minute', 'Wait a minute while I find my coat.'],
      ['often', 'We often walk to school.'], ['probably', 'It will probably rain later.'], ['remember', 'Remember to bring your PE kit.'], ['special', 'Today is a special day.'],
      ['straight', 'Draw a straight line with a ruler.'], ['strange', 'We heard a strange noise in the attic.'], ['surprise', 'We planned a surprise party for Mum.'], ['thought', 'I thought the film was funny.'],
      ['through', 'The cat climbed through the window.'], ['believe', 'I believe you are telling the truth.'], ['build', 'We are going to build a den.'], ['certain', 'Are you certain the door is locked?'],
      ['describe', 'Can you describe the monster you saw?'], ['guard', 'A dog stood guard at the gate.'], ['quarter', 'A quarter of the class wore hats.'], ['light', 'Switch on the light, please.']],
    affixes: [['unhappy', 'The puppy looked unhappy in the rain.'], ['disappear', 'Watch the coin disappear!'], ['careful', 'Be careful with the scissors.'], ['quickly', 'The mouse ran quickly under the bed.'],
      ['enjoyment', 'The music added to our enjoyment.'], ['hopeful', 'We are hopeful that the sun will shine.'], ['sadness', 'There was sadness in his voice.'], ['misbehave', 'The puppy did not misbehave today.'],
      ['replay', 'Can we replay the video?'], ['beautiful', 'What a beautiful sunset!'], ['happily', 'The baby giggled happily.'], ['kindness', 'Thank you for your kindness.']],
    homophones: [['their', 'The children packed their bags.'], ['there', 'Put the box over there.'], ['hear', 'Can you hear the birds singing?'], ['here', 'Come and sit here, please.'],
      ['two', 'I have two sisters.'], ['too', 'This soup is too hot.'], ['where', 'Where are my shoes?'], ['wear', 'I will wear my red jumper.'],
      ['right', 'Turn right at the corner.'], ['write', 'Write your name at the top.'], ['knew', 'She knew the answer straight away.'], ['new', 'I have new trainers.']],
  },
  5: {
    common: [['accident', 'The spilt paint was an accident.'], ['actually', 'I actually enjoyed the long walk.'], ['address', 'Write the address on the envelope.'], ['appear', 'Stars appear when the sky gets dark.'],
      ['bicycle', 'My bicycle has a shiny bell.'], ['business', 'Her business sells handmade cards.'], ['calendar', 'Mark the date on the calendar.'], ['century', 'The church was built in the last century.'],
      ['complete', 'Please complete the puzzle before lunch.'], ['continue', 'We will continue the story tomorrow.'], ['decide', 'You can decide which game to play.'], ['exercise', 'Exercise keeps your heart healthy.'],
      ['experience', 'Camping was a new experience for me.'], ['grammar', 'We practised grammar in English today.'], ['height', 'Measure the height of the plant.'], ['history', 'We are learning about Roman history.'],
      ['imagine', 'Imagine you could fly.'], ['important', 'It is important to drink water.'], ['knowledge', 'Reading adds to your knowledge.'], ['medicine', 'Take the medicine after your meal.'],
      ['naughty', 'The naughty puppy chewed my slipper.'], ['occasion', 'A wedding is a special occasion.'], ['opposite', 'The bakery is opposite the park.'], ['particular', 'Is there a particular book you want?'],
      ['peculiar', 'The soup had a peculiar smell.'], ['popular', 'Football is a popular sport.'], ['separate', 'Keep the red and blue pens separate.'], ['strength', 'It took all my strength to lift the box.'],
      ['therefore', 'It is raining; therefore, we will stay inside.'], ['various', 'The shop sells various kinds of cheese.'], ['February', 'My birthday is in February.'], ['potatoes', 'We grew potatoes in the garden.']],
    affixes: [['information', 'The leaflet has information about the museum.'], ['decision', 'Choosing a puppy was a hard decision.'], ['famous', 'The singer is famous all over the world.'], ['dangerous', 'Crossing without looking is dangerous.'],
      ['completely', 'The snow completely covered the car.'], ['invitation', 'I received an invitation to the party.'], ['mysterious', 'A mysterious parcel arrived at the door.'], ['television', 'We watched the match on television.'],
      ['preparation', 'Good preparation helps in a test.'], ['extension', 'They built an extension on the house.'], ['incorrect', 'One of my answers was incorrect.'], ['impossible', 'It is impossible to lick your own elbow.']],
    homophones: [['piece', 'Can I have a piece of cake?'], ['peace', 'The garden was full of peace and quiet.'], ['whether', 'I wonder whether it will snow.'], ['weather', 'The weather was warm and sunny.'],
      ['break', 'Be careful not to break the glass.'], ['brake', 'Dad pressed the brake to stop the car.'], ['great', 'We had a great time at the beach.'], ['meet', 'We will meet at the park gate.'],
      ['scene', 'The first scene of the play is set in a forest.'], ['plain', 'She wore a plain white T-shirt.'], ['plane', 'The plane landed safely.'], ['accept', 'Please accept this small gift.']],
  },
};

// Sentences with capital letters in the right places (for "which sentence is punctuated correctly?").
export const CAPITALS = ['On Friday, Leo went swimming with his cousin.', 'My friend Priya lives in Manchester.', 'We visited the River Thames in April.', 'Doctor Patel looked at my sore throat.',
  'In July, our class went to Brighton.', 'Grandma sent me a postcard from Scotland.', 'Every Tuesday, Mr Hughes runs chess club.', 'Ben and Zara played football in Victoria Park.',
  'Last Monday, Aunt Rosa flew to Spain.', 'The children in Year 4 wrote to Mrs Ahmed.'];
export const CONTRACTIONS = [['do not', 'don’t'], ['cannot', 'can’t'], ['I am', 'I’m'], ['it is', 'it’s'], ['they are', 'they’re'], ['will not', 'won’t'], ['we will', 'we’ll'], ['should not', 'shouldn’t'], ['you have', 'you’ve'], ['did not', 'didn’t'], ['she is', 'she’s'], ['could not', 'couldn’t']];
// [one owner, more than one owner, the thing they own]
export const OWNERS = [['dog', 'dogs', 'bone'], ['teacher', 'teachers', 'desk'], ['bird', 'birds', 'nest'], ['girl', 'girls', 'bike'], ['farmer', 'farmers', 'tractor'], ['boy', 'boys', 'football'], ['pirate', 'pirates', 'map'], ['cat', 'cats', 'bowl']];
// [base, past, -s form, -ing form, sentence with ___ where the past tense belongs]
export const VERBS = [['go', 'went', 'goes', 'going', 'Yesterday, we ___ to the museum.'], ['eat', 'ate', 'eats', 'eating', 'Last night, I ___ a huge bowl of pasta.'],
  ['swim', 'swam', 'swims', 'swimming', 'On holiday last year, Mum ___ in the sea every morning.'], ['write', 'wrote', 'writes', 'writing', 'Last week, Sam ___ a letter to his grandad.'],
  ['run', 'ran', 'runs', 'running', 'At sports day yesterday, Ella ___ faster than everyone.'], ['catch', 'caught', 'catches', 'catching', 'In last Saturday’s match, the goalkeeper ___ every ball.'],
  ['bring', 'brought', 'brings', 'bringing', 'Last Friday, Ali ___ his guinea pig to school.'], ['sing', 'sang', 'sings', 'singing', 'At the concert last night, the choir ___ three songs.'],
  ['make', 'made', 'makes', 'making', 'Two days ago, Dad ___ a chocolate cake.'], ['take', 'took', 'takes', 'taking', 'Last summer, we ___ the train to Wales.']];
// Sentences with one adjective, noun, verb and adverb tagged (the four answer options).
export const WORD_CLASS = [['The tiny kitten purred softly.', { adjective: 'tiny', noun: 'kitten', verb: 'purred', adverb: 'softly' }],
  ['The excited children cheered loudly.', { adjective: 'excited', noun: 'children', verb: 'cheered', adverb: 'loudly' }],
  ['The hungry fox crept silently.', { adjective: 'hungry', noun: 'fox', verb: 'crept', adverb: 'silently' }],
  ['A gentle breeze blew slowly.', { adjective: 'gentle', noun: 'breeze', verb: 'blew', adverb: 'slowly' }],
  ['The brave knight rode bravely onwards.', { adjective: 'brave', noun: 'knight', verb: 'rode', adverb: 'bravely' }],
  ['The noisy crowd clapped happily.', { adjective: 'noisy', noun: 'crowd', verb: 'clapped', adverb: 'happily' }]];
// Joining words: [sentence with ___, the right conjunction, three that do not fit]
export const CONJUNCTIONS = [['I wanted to play outside ___ it was raining.', 'but', ['so', 'because', 'or']], ['We stayed inside ___ it was raining.', 'because', ['but', 'or', 'until']],
  ['It was raining, ___ we stayed inside.', 'so', ['because', 'or', 'until']], ['You can have juice ___ you can have milk.', 'or', ['because', 'until', 'so']],
  ['Wash your hands ___ you eat.', 'before', ['because', 'or', 'but']], ['We waited at the stop ___ the bus came.', 'until', ['or', 'but', 'so']]];
// a / an: [noun, needs 'an'?]
export const A_AN = [['apple', true], ['elephant', true], ['orange', true], ['umbrella', true], ['igloo', true], ['hour', true], ['banana', false], ['tiger', false], ['house', false], ['unicorn', false], ['ladder', false], ['kite', false]];
// Speech: [what is said, who says it]
export const SPEECH = [['Look at the rainbow', 'said Mia'], ['Where are my shoes', 'asked Tom'], ['We need more paint', 'said the teacher'], ['That was amazing', 'shouted Raj'], ['Can we go to the park', 'asked Lily'], ['I found a fossil', 'said Grandad']];
// Fronted adverbials (comma after the opening phrase): [opening phrase, rest of sentence]
export const FRONTED = [['After lunch', 'we played chess in the library.'], ['Later that day', 'the rain finally stopped.'], ['As quick as a flash', 'the fox vanished into the woods.'], ['In the morning', 'Dad made pancakes for everyone.'], ['Without a sound', 'the cat crept towards the bird.'], ['Every summer', 'my cousins visit from Ireland.']];
// Consistent tense: [correct sentence, mixed-tense version]
export const TENSE_PAIRS = [['She opened the box and found a key.', 'She opens the box and found a key.'], ['We walked to the beach and ate ice cream.', 'We walk to the beach and ate ice cream.'],
  ['Tom picks up his bag and runs to school.', 'Tom picks up his bag and ran to school.'], ['The dog barked and chased the ball.', 'The dog barks and chased the ball.'],
  ['I finished my homework and went outside.', 'I finish my homework and went outside.'], ['The rain stops and the sun comes out.', 'The rain stopped and the sun comes out.']];
