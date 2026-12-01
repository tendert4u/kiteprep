// Extra verbal-reasoning bank (December 2026 content expansion). All items are original.
// Formats match assets/js/gen/vr.js. Every compound set and hidden-word sentence is checked by tests/content.test.js:
// a compound set must have exactly one real answer among the listed words; a hidden word must cross exactly one word boundary.

export const ANALOGY = [
  ['Pen', 'Write', 'Knife', 'Cut', ['Fork', 'Sharp', 'Cook', 'Blade']], ['Lion', 'Roar', 'Dog', 'Bark', ['Bite', 'Tail', 'Purr', 'Pet']],
  ['Water', 'Thirst', 'Food', 'Hunger', ['Plate', 'Eat', 'Cook', 'Drink']], ['Page', 'Book', 'Brick', 'Wall', ['Cement', 'Build', 'Builder', 'Stone']],
  ['Feather', 'Bird', 'Scale', 'Fish', ['Weight', 'Water', 'Gill', 'Shell']], ['Teacher', 'Pupil', 'Doctor', 'Patient', ['Nurse', 'Hospital', 'Medicine', 'Illness']],
  ['Day', 'Night', 'Summer', 'Winter', ['Autumn', 'Spring', 'Sun', 'Hot']], ['Eye', 'See', 'Ear', 'Hear', ['Music', 'Sound', 'Head', 'Noise']],
  ['Cub', 'Bear', 'Calf', 'Cow', ['Milk', 'Field', 'Horse', 'Lamb']], ['Wheel', 'Car', 'Wing', 'Aeroplane', ['Feather', 'Fly', 'Pilot', 'Sky']],
  ['Painter', 'Brush', 'Writer', 'Pen', ['Book', 'Story', 'Library', 'Poem']], ['Ice', 'Cold', 'Fire', 'Hot', ['Smoke', 'Burn', 'Flame', 'Wood']],
  ['Up', 'Down', 'Left', 'Right', ['Turn', 'Side', 'Wrong', 'Centre']], ['Library', 'Books', 'Wardrobe', 'Clothes', ['Mirror', 'Bedroom', 'Hanger', 'Door']],
  ['Hand', 'Finger', 'Foot', 'Toe', ['Leg', 'Sock', 'Shoe', 'Knee']], ['Bee', 'Honey', 'Cow', 'Milk', ['Grass', 'Calf', 'Farm', 'Moo']],
  ['Seed', 'Tree', 'Egg', 'Bird', ['Nest', 'Shell', 'Yolk', 'Feather']], ['Hammer', 'Nail', 'Screwdriver', 'Screw', ['Bolt', 'Tool', 'Drill', 'Spanner']],
  ['Mouse', 'Mice', 'Goose', 'Geese', ['Gooses', 'Duck', 'Flock', 'Ducks']], ['Begin', 'End', 'Arrive', 'Leave', ['Come', 'Reach', 'Travel', 'Stay']],
  ['Kitten', 'Cat', 'Foal', 'Horse', ['Donkey', 'Stable', 'Hay', 'Saddle']], ['Pilot', 'Aeroplane', 'Captain', 'Ship', ['Sailor', 'Sea', 'Anchor', 'Crew']],
  ['Tooth', 'Dentist', 'Eye', 'Optician', ['Glasses', 'Sight', 'Nurse', 'Blink']], ['Sad', 'Happy', 'Asleep', 'Awake', ['Tired', 'Dream', 'Bed', 'Night']],
  ['Island', 'Sea', 'Oasis', 'Desert', ['Sand', 'Camel', 'Water', 'Palm']], ['Swim', 'Pool', 'Skate', 'Rink', ['Ice', 'Blade', 'Cold', 'Park']],
  ['Chef', 'Kitchen', 'Scientist', 'Laboratory', ['Experiment', 'Test tube', 'School', 'Coat']], ['Bark', 'Tree', 'Peel', 'Orange', ['Juice', 'Pip', 'Fruit', 'Segment']],
  ['Thermometer', 'Temperature', 'Clock', 'Time', ['Hour', 'Hand', 'Watch', 'Alarm']], ['Herd', 'Cattle', 'Pack', 'Wolves', ['Lions', 'Fish', 'Birds', 'Bees']],
  ['Poet', 'Poem', 'Sculptor', 'Statue', ['Clay', 'Chisel', 'Museum', 'Artist']], ['Fast', 'Slow', 'Generous', 'Mean', ['Kind', 'Rich', 'Giving', 'Gift']],
  ['Glove', 'Hand', 'Helmet', 'Head', ['Bike', 'Hair', 'Safety', 'Visor']], ['Ruler', 'Measure', 'Scales', 'Weigh', ['Fish', 'Heavy', 'Kilogram', 'Count']],
  ['Germany', 'Berlin', 'France', 'Paris', ['French', 'Europe', 'Lyon', 'Eiffel']], ['Grape', 'Raisin', 'Plum', 'Prune', ['Peach', 'Juice', 'Jam', 'Cherry']],
  ['Clock', 'Tick', 'Bell', 'Ring', ['Church', 'Loud', 'Tower', 'Rope']], ['Nest', 'Bird', 'Burrow', 'Rabbit', ['Hole', 'Spade', 'Carrot', 'Field']],
  ['Stem', 'Flower', 'Trunk', 'Tree', ['Elephant', 'Leaf', 'Branch', 'Root']], ['Wolf', 'Howl', 'Snake', 'Hiss', ['Slither', 'Bite', 'Venom', 'Scale']],
  ['Envelope', 'Letter', 'Wallet', 'Money', ['Purse', 'Bank', 'Pocket', 'Leather']], ['Shepherd', 'Sheep', 'Beekeeper', 'Bees', ['Honey', 'Hive', 'Flowers', 'Wax']]
];

export const COMPOUND = [
  [['sea', 'sand', 'rock'], ['shell', 'top', 'pin'], 'sea', 'shell', 'seashell'], [['bed', 'cup', 'pen'], ['room', 'tail', 'fish'], 'bed', 'room', 'bedroom'],
  [['day', 'pig', 'hat'], ['light', 'sock', 'rope'], 'day', 'light', 'daylight'], [['rain', 'bus', 'cat'], ['coat', 'ham', 'lid'], 'rain', 'coat', 'raincoat'],
  [['head', 'soap', 'milk'], ['ache', 'mug', 'sand'], 'head', 'ache', 'headache'], [['moon', 'sock', 'bank'], ['light', 'tree', 'van'], 'moon', 'light', 'moonlight'],
  [['note', 'fork', 'lamp'], ['book', 'gate', 'rug'], 'note', 'book', 'notebook'], [['honey', 'tea', 'box'], ['moon', 'fog', 'tin'], 'honey', 'moon', 'honeymoon'],
  [['hand', 'road', 'pin'], ['bag', 'fly', 'jam'], 'hand', 'bag', 'handbag'], [['air', 'glass', 'corn'], ['port', 'hen', 'dew'], 'air', 'port', 'airport'],
  [['play', 'fog', 'cake'], ['ground', 'nest', 'arm'], 'play', 'ground', 'playground'], [['water', 'dog', 'map'], ['fall', 'ink', 'cap'], 'water', 'fall', 'waterfall'],
  [['key', 'sun', 'tin'], ['hole', 'mop', 'bun'], 'key', 'hole', 'keyhole'], [['out', 'bat', 'pin'], ['side', 'owl', 'hut'], 'out', 'side', 'outside'],
  [['grand', 'pea', 'tub'], ['father', 'rug', 'oak'], 'grand', 'father', 'grandfather'], [['every', 'cart', 'mud'], ['one', 'rib', 'kit'], 'every', 'one', 'everyone'],
  [['some', 'car', 'pen'], ['thing', 'fog', 'lid'], 'some', 'thing', 'something'], [['snow', 'tap', 'jug'], ['man', 'oil', 'van'], 'snow', 'man', 'snowman'],
  [['cup', 'bin', 'owl'], ['board', 'nut', 'fog'], 'cup', 'board', 'cupboard'], [['farm', 'pot', 'bun'], ['yard', 'ink', 'fox'], 'farm', 'yard', 'farmyard'],
  [['scare', 'bed', 'fish'], ['crow', 'gum', 'arm'], 'scare', 'crow', 'scarecrow'], [['pass', 'tin', 'fog'], ['port', 'cow', 'pea'], 'pass', 'port', 'passport'],
  [['lady', 'gum', 'rob'], ['bird', 'pen', 'ink'], 'lady', 'bird', 'ladybird'], [['eye', 'ham', 'tin'], ['brow', 'fog', 'pig'], 'eye', 'brow', 'eyebrow'],
  [['skate', 'jam', 'fog'], ['board', 'toe', 'nut'], 'skate', 'board', 'skateboard'], [['wheel', 'pen', 'hat'], ['chair', 'rug', 'sun'], 'wheel', 'chair', 'wheelchair'],
  [['back', 'ink', 'sun'], ['pack', 'fog', 'rat'], 'back', 'pack', 'backpack'], [['heart', 'bag', 'tin'], ['beat', 'dew', 'ox'], 'heart', 'beat', 'heartbeat'],
  [['tooth', 'kit', 'fog'], ['ache', 'rub', 'pea'], 'tooth', 'ache', 'toothache'], [['hedge', 'pin', 'tar'], ['hog', 'mop', 'gum'], 'hedge', 'hog', 'hedgehog'],
  [['ear', 'bat', 'cub'], ['ring', 'owl', 'jam'], 'ear', 'ring', 'earring'], [['milk', 'fog', 'ant'], ['shake', 'pin', 'van'], 'milk', 'shake', 'milkshake'],
  [['arm', 'toe', 'ink'], ['chair', 'bin', 'fog'], 'arm', 'chair', 'armchair'], [['fire', 'jam', 'ox'], ['work', 'rug', 'gum'], 'fire', 'work', 'firework'],
  [['basket', 'cup', 'fog'], ['ball', 'hen', 'tin'], 'basket', 'ball', 'basketball']
];

export const HIDDEN = [
  ['Please stop entering my room.', 'pen'], ['We have walked so far today.', 'sofa'], ['It will be an adventure.', 'bean'], ['Fish and chips are tasty.', 'hand'],
  ['The horse ate an apple.', 'seat'], ['Wrap each present carefully.', 'peach'], ['Please come at once.', 'meat'], ['The cat entered my bedroom.', 'tent'],
  ['The bus carried forty children.', 'scar'], ['The lion certainly roared.', 'once'], ['She lost her oar in the river.', 'hero'], ['Mia always wanted a dog.', 'swan'],
  ['The tube arrived late.', 'bear'], ['The fish edged closer.', 'shed'], ['Our ingredients were fresh.', 'ring'], ['The child ate quickly.', 'date'],
  ['I am interested in music.', 'mint'], ['Our open window let in the breeze.', 'rope'], ['His tart was delicious.', 'star'], ['The bike arrived very late.', 'ear'],
  ['They are editing the film.', 'reed'], ['His hopes were high.', 'shop'], ['Please visit Emma today.', 'item'],
  ['That idea is good.', 'tide'], ['Tell me another joke.', 'mean'], ['The cat wiggled happily.', 'twig'], ['He wore a red overcoat.', 'dove']
];

export const ODDTWO = [
  [['salmon', 'trout', 'cod'], ['eagle', 'robin'], 'fish vs birds'], [['triangle', 'square', 'pentagon'], ['cube', 'sphere'], '2D shapes vs 3D shapes'],
  [['copper', 'iron', 'gold'], ['wood', 'plastic'], 'metals vs materials that are not metals'], [['January', 'March', 'May'], ['Monday', 'Friday'], 'months vs days'],
  [['ankle', 'knee', 'hip'], ['elbow', 'wrist'], 'leg joints vs arm joints'], [['lake', 'pond', 'sea'], ['desert', 'valley'], 'bodies of water vs land'],
  [['nephew', 'son', 'brother'], ['aunt', 'niece'], 'male relatives vs female relatives'], [['inch', 'foot', 'yard'], ['litre', 'pint'], 'units of length vs units of volume'],
  [['Paris', 'Rome', 'Madrid'], ['France', 'Spain'], 'capital cities vs countries'], [['puppy', 'kitten', 'calf'], ['horse', 'sheep'], 'young animals vs adult animals'],
  [['gallop', 'trot', 'canter'], ['saddle', 'rein'], 'ways a horse moves vs riding equipment'], [['scarlet', 'crimson', 'ruby'], ['navy', 'azure'], 'shades of red vs shades of blue'],
  [['sprint', 'dash', 'race'], ['crawl', 'stroll'], 'moving fast vs moving slowly'], [['tulip', 'daffodil', 'rose'], ['oak', 'willow'], 'flowers vs trees'],
  [['bake', 'roast', 'grill'], ['freeze', 'chill'], 'cooking with heat vs making cold']
];
