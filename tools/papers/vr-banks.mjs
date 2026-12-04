// Word banks for the KitePrep 11+ verbal reasoning papers. All written for KitePrep.
// Each bank has at least 50 items so that ten papers can use five each with no repeats.
const rows = s => s.trim().split('\n').map(l => l.trim()).filter(Boolean);

// word | closest meaning | four distractors
export const SYN = rows(`
abundant|plentiful|scarce,abandoned,tidy,angry
ancient|old|modern,tall,quick,brave
brief|short|long,happy,loud,soft
conceal|hide|show,find,carry,break
courageous|brave|timid,clever,lazy,quiet
deceive|trick|help,trust,greet,follow
diminish|lessen|grow,shine,repair,collect
eager|keen|reluctant,tired,careful,weak
fragile|delicate|sturdy,heavy,rough,ancient
frequently|often|rarely,slowly,never,loudly
gigantic|huge|tiny,narrow,shallow,gentle
hostile|unfriendly|welcoming,calm,peaceful,honest
immense|vast|minute,sparse,brief,dull
jovial|cheerful|gloomy,serious,cruel,shy
lethargic|sluggish|energetic,hungry,curious,proud
meagre|scanty|generous,wealthy,bulky,tidy
nimble|agile|clumsy,slow,heavy,bold
obstinate|stubborn|flexible,gentle,obedient,polite
peculiar|strange|ordinary,familiar,simple,usual
quarrel|argument|agreement,meal,journey,game
reluctant|unwilling|eager,ready,able,happy
serene|calm|stormy,noisy,angry,busy
tedious|boring|thrilling,quick,funny,short
timid|shy|bold,loud,proud,fierce
vacant|empty|occupied,full,busy,crowded
weary|tired|lively,fresh,alert,eager
wealthy|rich|poor,needy,kind,mean
anxious|worried|relaxed,calm,cheerful,content
astonish|amaze|bore,calm,tire,annoy
beneath|under|above,over,beside,beyond
commence|begin|finish,end,pause,cease
damp|moist|dry,parched,arid,hot
drowsy|sleepy|alert,awake,lively,busy
elegant|graceful|clumsy,awkward,scruffy,plain
ferocious|fierce|gentle,tame,mild,meek
gleam|shine|fade,darken,dim,dull
hasty|hurried|slow,careful,leisurely,patient
humble|modest|proud,boastful,arrogant,vain
inquire|ask|answer,reply,tell,state
jagged|rough|smooth,even,flat,level
loathe|hate|adore,love,like,admire
mend|repair|break,damage,smash,tear
mimic|copy|invent,create,ignore,lead
plead|beg|order,demand,refuse,command
ponder|consider|ignore,forget,dismiss,neglect
radiant|bright|dull,dim,gloomy,dark
rigid|stiff|flexible,bendy,soft,loose
sincere|genuine|false,fake,dishonest,sly
vanish|disappear|appear,emerge,arrive,remain
vivid|bright|faded,pale,dull,weak
purchase|buy|sell,lend,borrow,steal
`);

// word | opposite | four distractors (none of them an opposite)
export const ANT = rows(`
accept|refuse|take,receive,allow,welcome
arrive|depart|reach,land,come,enter
artificial|natural|fake,false,plastic,copied
bold|timid|brave,daring,fearless,heroic
capture|release|catch,trap,seize,grab
cautious|reckless|careful,wary,alert,prudent
cheap|expensive|inexpensive,thrifty,bargain,economical
compulsory|optional|required,necessary,essential,needed
confident|uncertain|sure,positive,certain,assured
contract|expand|shrink,reduce,narrow,tighten
dawn|dusk|sunrise,morning,daybreak,daylight
descend|ascend|drop,fall,sink,lower
generous|mean|kind,giving,lavish,charitable
guilty|innocent|blameworthy,responsible,shameful,wrong
hollow|solid|empty,vacant,void,sunken
include|exclude|contain,involve,cover,add
increase|decrease|grow,rise,expand,boost
inferior|superior|lesser,lower,poorer,worse
interior|exterior|inside,inner,centre,core
maximum|minimum|most,greatest,largest,top
noisy|silent|loud,rowdy,deafening,shrill
permanent|temporary|lasting,fixed,constant,stable
polite|rude|courteous,kind,respectful,civil
private|public|secret,personal,hidden,confidential
rare|common|scarce,unusual,uncommon,sparse
stiff|flexible|rigid,firm,hard,solid
rough|smooth|coarse,bumpy,jagged,uneven
shallow|deep|low,thin,flat,narrow
sorrow|joy|grief,sadness,misery,regret
strengthen|weaken|reinforce,support,boost,toughen
transparent|opaque|clear,see-through,glassy,sheer
empty|full|bare,blank,hollow,vacant
victory|defeat|win,triumph,success,conquest
visible|invisible|clear,obvious,apparent,seen
wide|narrow|broad,vast,spacious,large
wisdom|foolishness|knowledge,sense,insight,learning
wild|tame|savage,fierce,untamed,feral
ancient|modern|old,aged,antique,elderly
absent|present|away,missing,gone,elsewhere
advance|retreat|progress,proceed,move,approach
ally|enemy|friend,partner,helper,supporter
attack|defend|assault,charge,strike,raid
blunt|sharp|dull,flat,rounded,thick
calm|agitated|peaceful,still,quiet,serene
complex|simple|complicated,difficult,tricky,intricate
create|destroy|make,build,form,produce
proud|humble|vain,boastful,arrogant,smug
lend|borrow|give,loan,offer,donate
major|minor|main,chief,big,leading
scarce|plentiful|rare,few,sparse,lacking
float|sink|drift,bob,hover,glide
`);

// word that goes in FRONT of all three | the three endings | four distractors (checked by hand: none fits all three)
export const COMP = rows(`
snow|ball,man,flake|rain,foot,hand,fire
sun|burn,rise,glasses|moon,heart,day,fire
foot|ball,print,step|hand,door,sea,sun
book|case,shelf,worm|bed,glass,hand,tea
water|fall,proof,melon|rain,fire,sea,snow
butter|fly,milk,cup|horse,fire,house,green
tooth|brush,paste,ache|hair,head,back,ear
rain|bow,coat,drop|snow,sun,dew,tear
light|house,ning,bulb|fire,moon,green,dog
honey|comb,moon,suckle|bee,hair,sweet,sun
cup|board,cake,ful|key,card,sea,pan
over|board,coat,look|out,side,up,in
hand|bag,shake,writing|back,hair,head,arm
sea|shell,weed,gull|egg,sun,war,road
bed|room,time,side|bath,class,mush,story
air|port,craft,mail|pass,hand,head,space
key|board,hole,ring|pot,cup,ear,fish
grand|father,mother,stand|step,god,fore,band
head|ache,line,light|moon,tooth,sun,flash
fire|work,place,man|home,foot,team,sea
play|ground,mate,thing|back,camp,team,sea
earth|quake,worm,bound|silk,book,hook,glow
star|fish,light,dust|gold,cat,sun,saw
pine|apple,cone,needle|crab,toffee,big,tree
door|bell,step,mat|blue,cow,dumb,bar
eye|brow,lash,sight|high,fore,night,in
ship|wreck,yard,mate|back,court,grave,vine
gold|fish,smith,mine|black,sword,cat,word
moon|light,beam,walk|sun,star,cat,side
week|end,day,night|mid,to,birth,holi
pop|corn,gun,up|sweet,hand,pea,shot
shoe|lace,horn,maker|neck,book,fog,watch
wind|mill,screen,surf|saw,water,sun,steam
sand|castle,paper,pit|news,wall,sun,arm
fish|bone,cake,net|back,cup,hair,jaw
life|boat,guard,time|sail,row,steam,bed
black|board,bird,smith|key,blue,gold,lady
rose|bud,bush,wood|taste,blue,ear,tear
cow|boy,shed,slip|tom,school,news,page
tree|top,house,line|desk,hill,light,green
news|paper,agent,flash|wall,sand,fly,toilet
pin|ball,cushion,point|foot,hand,snow,eye
note|book,pad,worthy|text,scrap,lily,launch
hair|cut,dresser,brush|short,tooth,paint,under
check|mate,list,point|class,ship,room,play
thunder|storm,bolt,clap|snow,brain,sand,hail
gate|way,post,house|motor,run,high,free
milk|shake,man,maid|hand,earth,mer,bar
blue|berry,print,bell|straw,goose,rasp,black
bath|room,tub,robe|ward,mush,bed,class
nut|shell,meg,cracker|egg,sea,fire,snap
`);

// five words | the two that do not belong | why
export const ODD = rows(`
apple,pear,plum,carrot,turnip|carrot,turnip|apple, pear and plum are fruits; carrot and turnip are vegetables
oak,ash,rose,elm,daisy|rose,daisy|oak, ash and elm are trees; rose and daisy are flowers
violin,cello,flute,harp,trumpet|flute,trumpet|violin, cello and harp have strings; flute and trumpet are wind instruments
London,Paris,Spain,Rome,Italy|Spain,Italy|London, Paris and Rome are cities; Spain and Italy are countries
eagle,salmon,owl,trout,sparrow|salmon,trout|eagle, owl and sparrow are birds; salmon and trout are fish
hammer,spanner,teaspoon,drill,ladle|teaspoon,ladle|hammer, spanner and drill are tools; teaspoon and ladle are kitchen utensils
glad,cheerful,joyful,gloomy,miserable|gloomy,miserable|glad, cheerful and joyful mean happy; gloomy and miserable mean sad
run,sprint,dash,stroll,amble|stroll,amble|run, sprint and dash mean move fast; stroll and amble mean walk slowly
Mars,Venus,Moon,Jupiter,Sun|Moon,Sun|Mars, Venus and Jupiter are planets; the Moon and the Sun are not
square,triangle,cube,rectangle,sphere|cube,sphere|square, triangle and rectangle are flat (2-D) shapes; cube and sphere are solid (3-D)
whisper,murmur,mutter,shout,yell|shout,yell|whisper, murmur and mutter mean speak quietly; shout and yell mean speak loudly
bus,train,car,yacht,canoe|yacht,canoe|bus, train and car travel on land; yacht and canoe travel on water
inch,foot,yard,litre,pint|litre,pint|inch, foot and yard measure length; litre and pint measure capacity
April,June,Monday,August,Friday|Monday,Friday|April, June and August are months; Monday and Friday are days
cotton,wool,silk,steel,iron|steel,iron|cotton, wool and silk are fabrics; steel and iron are metals
tiny,minute,small,huge,vast|huge,vast|tiny, minute and small mean little; huge and vast mean very big
nose,ear,elbow,eye,knee|elbow,knee|nose, ear and eye are on the face; elbow and knee are joints of the limbs
lion,tiger,cheetah,wolf,fox|wolf,fox|lion, tiger and cheetah are big cats; wolf and fox belong to the dog family
shirt,coat,jumper,boot,sandal|boot,sandal|shirt, coat and jumper are worn on the body; boot and sandal are worn on the feet
copper,gold,silver,diamond,ruby|diamond,ruby|copper, gold and silver are metals; diamond and ruby are gemstones
bake,boil,roast,freeze,chill|freeze,chill|bake, boil and roast use heat; freeze and chill make things cold
robin,blackbird,penguin,thrush,ostrich|penguin,ostrich|robin, blackbird and thrush can fly; penguins and ostriches cannot
seven,nine,eleven,eight,twelve|eight,twelve|seven, nine and eleven are odd; eight and twelve are even
cup,mug,glass,plate,saucer|plate,saucer|cup, mug and glass are for drinking from; plate and saucer are flat dishes
north,south,east,left,right|left,right|north, south and east are compass points; left and right are not
happy,sad,quickly,slowly,angry|quickly,slowly|happy, sad and angry are adjectives (feelings); quickly and slowly are adverbs
trot,gallop,canter,swim,dive|swim,dive|trot, gallop and canter are ways a horse moves on land; swim and dive happen in water
kitten,puppy,calf,cat,dog|cat,dog|kitten, puppy and calf are young animals; cat and dog are adults
brother,uncle,son,aunt,niece|aunt,niece|brother, uncle and son are male; aunt and niece are female
stream,river,brook,pond,lake|pond,lake|stream, river and brook are flowing water; pond and lake are still water
pencil,pen,crayon,ruler,rubber|ruler,rubber|pencil, pen and crayon are for writing or drawing; ruler and rubber are not
spring,summer,winter,morning,evening|morning,evening|spring, summer and winter are seasons; morning and evening are times of day
mountain,hill,peak,valley,canyon|valley,canyon|mountain, hill and peak are high land; valley and canyon are low land
breakfast,lunch,dinner,spoon,fork|spoon,fork|breakfast, lunch and dinner are meals; spoon and fork are cutlery
sofa,chair,stool,table,desk|table,desk|sofa, chair and stool are for sitting on; table and desk are not
bee,wasp,ant,spider,scorpion|spider,scorpion|bee, wasp and ant are insects (six legs); spider and scorpion have eight legs
novel,poem,story,painting,sculpture|painting,sculpture|novel, poem and story are written; painting and sculpture are visual art
begin,start,commence,finish,end|finish,end|begin, start and commence mean start; finish and end mean stop
Thames,Severn,Everest,Trent,Snowdon|Everest,Snowdon|the Thames, Severn and Trent are rivers; Everest and Snowdon are mountains
nephew,son,father,daughter,mother|daughter,mother|nephew, son and father are male; daughter and mother are female
hexagon,pentagon,octagon,circle,oval|circle,oval|hexagon, pentagon and octagon have straight sides; circle and oval are curved
whale,dolphin,seal,shark,cod|shark,cod|whale, dolphin and seal are mammals; shark and cod are fish
frown,scowl,glare,grin,smile|grin,smile|frown, scowl and glare show anger; grin and smile show happiness
ten,hundred,thousand,half,quarter|half,quarter|ten, hundred and thousand are whole numbers; half and quarter are fractions
tulip,daffodil,bluebell,ivy,fern|ivy,fern|tulip, daffodil and bluebell have flowers; ivy and fern are grown for their leaves
wet,damp,soggy,dry,parched|dry,parched|wet, damp and soggy have water in them; dry and parched do not
hour,minute,second,metre,kilogram|metre,kilogram|hour, minute and second measure time; metre and kilogram do not
England,Wales,Scotland,France,Germany|France,Germany|England, Wales and Scotland are in the United Kingdom; France and Germany are not
sock,shoe,boot,hat,cap|hat,cap|sock, shoe and boot are worn on the feet; hat and cap are worn on the head
carrot,lettuce,cabbage,salmon,chicken|salmon,chicken|carrot, lettuce and cabbage are vegetables; salmon and chicken are not
`);

// a : b :: c : ANSWER | four distractors | relationship
export const ANA = rows(`
hot:cold::tall:short|small,high,wide,thin|opposites
puppy:dog::kitten:cat|mouse,milk,fur,lion|a young animal and the adult
bird:nest::bee:hive|honey,flower,sting,wasp|an animal and its home
composer:symphony::author:book|piano,poem,painting,orchestra|a person and what they create
foot:shoe::hand:glove|finger,ring,arm,wrist|a part of the body and what is worn on it
day:night::summer:winter|spring,sun,autumn,warm|opposites
pen:write::knife:cut|fork,sharp,blade,cook|an object and what it is used for
cow:herd::wolf:pack|den,howl,flock,cub|an animal and the name for its group
eye:see::ear:hear|sound,head,music,lobe|a sense organ and the sense
water:thirst::food:hunger|eat,meal,full,cook|what satisfies a need
artist:paintbrush::carpenter:chisel|wood,table,timber,shed|a worker and a tool they use
fish:fin::bird:wing|beak,feather,nest,egg|the body part used to move through water or air
week:seven::year:twelve|ten,month,days,dozen|the number of days in a week and months in a year
doctor:hospital::teacher:school|pupil,lesson,book,desk|a person and where they work
ice:cold::fire:hot|smoke,wood,red,ash|a thing and its temperature
hen:chick::mare:foal|stallion,colt,stable,hay|a mother animal and her baby
big:bigger::good:better|best,well,goodest,great|an adjective and its comparative form
Paris:France::Madrid:Spain|Portugal,Italy,Europe,Barcelona|a capital city and its country
clock:time::thermometer:temperature|heat,mercury,weather,degree|an instrument and what it measures
bee:honey::cow:milk|grass,field,calf,moo|an animal and the food it produces
quick:slow::loud:quiet|noisy,sound,shout,deaf|opposites
whisper:shout::stroll:sprint|walk,step,stride,crawl|a gentle action and a much stronger one
kennel:dog::stable:horse|barn,hay,saddle,farm|a shelter and the animal that lives in it
grape:raisin::plum:prune|peach,juice,jam,stone|a fruit and what it becomes when dried
tennis:racket::golf:club|ball,hole,course,tee|a sport and what you hit the ball with
north:south::east:west|up,left,sunrise,compass|opposite compass points
poet:poem::novelist:novel|rhyme,library,pen,reader|a writer and what they write
hand:finger::foot:toe|heel,sock,leg,shoe|a part of the body and the smaller parts at its end
spider:web::beaver:dam|river,tail,wood,teeth|an animal and what it builds
car:road::train:track|station,carriage,driver,ticket|a vehicle and what it travels on
shoe:lace::coat:button|pocket,sleeve,hood,collar|an item of clothing and what fastens it
one:first::three:third|second,triple,trio,three|a number and its ordinal (position) word
caterpillar:butterfly::tadpole:frog|pond,spawn,fish,lily|a young form and the adult it becomes
mouse:mice::goose:geese|gooses,goslings,ducks,gander|singular and plural
hungry:eat::tired:sleep|yawn,bed,night,pillow|a feeling and the action that satisfies it
sculptor:statue::architect:building|bricks,builder,city,cement|a designer and what they design
wool:knit::thread:sew|needle,cotton,cloth,button|a material and what you do with it
bear:cub::goose:gosling|gander,feather,egg,flock|an animal and its young
add:subtract::multiply:divide|times,plus,total,sum|opposite operations
library:books::gallery:paintings|frames,artists,visitors,walls|a place and what is kept there
dentist:teeth::optician:eyes|glasses,lenses,ears,doctor|a professional and the part of the body they look after
morning:breakfast::evening:dinner|lunch,night,moon,sleep|a time of day and the meal eaten then
cold:shiver::hot:sweat|sun,fire,summer,warm|a temperature and the body’s reaction
triangle:three::hexagon:six|five,eight,sides,shape|a shape and its number of sides
pilot:aeroplane::captain:ship|sailor,sea,anchor,port|a person and the vehicle they are in charge of
sheep:flock::fish:shoal|water,net,sea,boat|an animal and the name for its group
near:nearer::far:further|nearest,furthest,distance,close|a word and its comparative form
smile:happy::frown:unhappy|face,smile,happy,laugh|an expression and the feeling it shows
ring:finger::necklace:neck|chain,jewel,gold,wrist|jewellery and where it is worn
hour:minute::minute:second|clock,time,hour,watch|a unit of time and the next smaller unit
`);

// sentence | hidden four-letter word (spans the end of one word and the start of the next)
export const HID = rows(`
We ate fish and chips by the sea.|hand
They ran to the athletics track.|heat
I was often tired after swimming.|tent
The guests were standing in the hall.|rest
The owl sat on cedar branches.|once
We felt the bright rays of the sun.|tray
Our house at the corner is blue.|seat
A man came and sat down.|mean
Ali wore a tiger mask.|germ
Then she dropped the plate.|shed
The roots grow into deep earth.|pear
Mum was pleased with us.|wasp
I would like that one please.|tone
Maybe adults like the game too.|bead
The pumpkin grew very large.|king
The sun gave a warm yellow light.|army
Let us go at once.|goat
She made her own lunch.|hero
The cows will amble home.|lamb
We stopped near noon for lunch.|earn
The dog is wandering off.|swan
The twin girls laughed.|wing
Do not pat him on the head.|path
The car took us home.|cart
We learned to value our friends.|oval
The pan eventually cooled.|pane
Slowly the door opened.|rope
A zebra in the zoo yawned.|rain
The fox which ate the eggs ran off.|hate
We sat near some trees.|ears
She wrote with ink.|thin
His top was blue.|stop
Be home at six.|meat
Each step landed softly.|plan
Only one stone was left.|nest
Two very tall men waved.|over
She walked her dog.|herd
Have you eaten dinner?|tend
Eric overslept again.|cove
We have cats and dogs.|sand
The late arrival was sorry.|tear
The fox jumped over the fence.|dove
I know what someone said.|hats
The sea looked calm today.|seal
Bob and Jo went out.|band
Elephants have big ears.|gear
It was the very best day.|ever
We watched a car chase.|arch
There was not much in the box.|chin
They all entered the hall.|lent
Ten men dug the garden.|mend
`);
// extra four-letter words used only as wrong options for hidden-word questions
export const HID_EXTRA = 'word tree fork lamp milk ring bell drum frog leaf moon star corn kite boat duck desk gate hill rock sock wolf bird coin dust farm gift hook jump knot lake mask nail pond quiz roof salt tail vase yard zero bone cake door fire gold'.split(' ');
