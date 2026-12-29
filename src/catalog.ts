export const categories = ['Basics', 'Nature', 'Food', 'Materials', 'Tools', 'Animals', 'Magic'] as const
export type Category = (typeof categories)[number]

// Entry order also determines the order of the field guide and the initial tray.
const entries = {
  sprout: ['Sprout', 'Basics'],
  water: ['Water', 'Basics'],
  sun: ['Sun', 'Basics'],
  fire: ['Fire', 'Basics'],
  soil: ['Earth', 'Basics'],
  stone: ['Stone', 'Basics'],
  wood: ['Wood', 'Basics'],
  wheat: ['Wheat', 'Basics'],
  herb: ['Herb', 'Nature'],
  sunflower: ['Sunflower', 'Nature'],
  flour: ['Flour', 'Food'],
  dough: ['Dough', 'Food'],
  bread: ['Bread', 'Food'],
  clay: ['Clay', 'Materials'],
  brick: ['Bricks', 'Materials'],
  oven: ['Oven', 'Tools'],
  toast: ['Toast', 'Food'],
  tea: ['Herbal tea', 'Food'],
  tree: ['Tree', 'Nature'],
  apple: ['Apple', 'Nature'],
  applepie: ['Apple pie', 'Food'],
  pot: ['Clay pot', 'Tools'],
  planter: ['Herb pot', 'Nature'],
  bouquet: ['Bouquet', 'Nature'],
  vase: ['Vase', 'Tools'],
  berry: ['Berries', 'Basics'],
  press: ['Press', 'Basics'],
  juice: ['Apple juice', 'Food'],
  oil: ['Seed oil', 'Food'],
  jam: ['Jam', 'Food'],
  pie: ['Berry pie', 'Food'],
  fruittea: ['Berry tea', 'Food'],
  jamtoast: ['Jam toast', 'Food'],
  lemon: ['Lemon', 'Basics'],
  lemontea: ['Lemon tea', 'Food'],
  lemonade: ['Lemonade', 'Food'],
  ore: ['Ore', 'Basics'],
  iron: ['Iron', 'Materials'],
  axe: ['Axe', 'Tools'],
  planks: ['Planks', 'Materials'],
  handle: ['Handle', 'Materials'],
  shovel: ['Shovel', 'Tools'],
  sand: ['Sand', 'Materials'],
  glass: ['Glass', 'Materials'],
  bottle: ['Bottle', 'Tools'],
  hammer: ['Hammer', 'Basics'],
  nails: ['Nails', 'Materials'],
  crate: ['Crate', 'Tools'],
  bench: ['Bench', 'Tools'],
  broom: ['Broom', 'Tools'],
  nest: ['Nest', 'Nature'],
  birdhouse: ['Birdhouse', 'Tools'],
  egg: ['Egg', 'Basics'],
  hive: ['Beehive', 'Basics'],
  chick: ['Chick', 'Animals'],
  hen: ['Hen', 'Animals'],
  feather: ['Feather', 'Materials'],
  batter: ['Batter', 'Food'],
  cake: ['Cake', 'Food'],
  bee: ['Bee', 'Animals'],
  comb: ['Honeycomb', 'Materials'],
  honey: ['Honey', 'Food'],
  wax: ['Beeswax', 'Materials'],
  honeytea: ['Honey tea', 'Food'],
  pan: ['Pan', 'Basics'],
  omelet: ['Omelet', 'Food'],
  pancakes: ['Pancakes', 'Food'],
  milk: ['Milk', 'Basics'],
  cream: ['Cream', 'Basics'],
  ice: ['Ice', 'Basics'],
  cheese: ['Cheese', 'Food'],
  shake: ['Milkshake', 'Food'],
  icecream: ['Ice cream', 'Food'],
  icedtea: ['Iced tea', 'Food'],
  popsicle: ['Ice pop', 'Food'],
  churn: ['Churn', 'Basics'],
  yarn: ['Yarn', 'Basics'],
  candle: ['Candle', 'Tools'],
  birthday: ['Party cake', 'Food'],
  butter: ['Butter', 'Food'],
  cookie: ['Cookie', 'Food'],
  mouse: ['Mouse', 'Animals'],
  cattoy: ['Cat toy', 'Tools'],
  kitten: ['Kitten', 'Animals'],
  sandwich: ['Cheese toast', 'Food'],
  sundae: ['Sundae', 'Food'],
  cheesecake: ['Cheesecake', 'Food'],
  moon: ['Moon', 'Basics'],
  star: ['Star', 'Basics'],
  moonwater: ['Moon water', 'Magic'],
  crystal: ['Crystal', 'Materials'],
  wand: ['Wand', 'Tools'],
  pendant: ['Pendant', 'Magic'],
  mirror: ['Mirror', 'Tools'],
  mirrorball: ['Magic mirror', 'Magic'],
  flyingbroom: ['Sky broom', 'Magic'],
  spellfire: ['Spellfire', 'Magic'],
  potion: ['Potion', 'Magic'],
  orb: ['Crystal ball', 'Magic'],
  owl: ['Owl', 'Animals'],
  mushroom: ['Mushroom', 'Nature'],
  paper: ['Paper', 'Basics'],
  ink: ['Ink', 'Basics'],
  quill: ['Quill', 'Tools'],
  letter: ['Letter', 'Materials'],
  spellbook: ['Spellbook', 'Magic'],
  dust: ['Fairy dust', 'Basics'],
  firefly: ['Firefly', 'Animals'],
  dragonegg: ['Dragon egg', 'Magic'],
  dragon: ['Dragon', 'Magic'],
  phoenix: ['Phoenix', 'Magic'],
  fairy: ['Fairy', 'Magic'],
  glowcap: ['Glowcap', 'Nature'],
  gold: ['Gold', 'Materials'],
  treasure: ['Treasure', 'Magic'],
  scepter: ['Scepter', 'Tools'],
  crown: ['Crown', 'Magic'],
  chime: ['Bell', 'Tools'],
  ribbon: ['Ribbon', 'Basics'],
  garland: ['Garland', 'Nature'],
  present: ['Gift', 'Materials'],
  invitation: ['Invitation', 'Materials'],
  tag: ['Wish tag', 'Magic'],
  lights: ['Star lights', 'Magic'],
  skylight: ['Sky lantern', 'Magic'],
  lantern: ['Lantern', 'Tools'],
  starcake: ['Star cake', 'Food'],
  wish: ['Wish tree', 'Magic'],
} as const satisfies Record<string, [string, Category]>

export type Item = keyof typeof entries
export const items = Object.keys(entries) as Item[]
export const isItem = (v: unknown): v is Item => typeof v === 'string' && Object.hasOwn(entries, v)
export const title = (id: Item) => entries[id][0]
export const category = (id: Item) => entries[id][1]

// A delivery is always listed under Basics. Also find its contents where a
// player would expect to use them, e.g. the butter churn among kitchen tools.
const stockTypes: Partial<Record<Item, Category>> = {
  sprout: 'Nature',
  water: 'Nature',
  sun: 'Nature',
  fire: 'Nature',
  soil: 'Materials',
  stone: 'Materials',
  wood: 'Materials',
  wheat: 'Food',
  berry: 'Food',
  lemon: 'Food',
  ore: 'Materials',
  egg: 'Food',
  milk: 'Food',
  cream: 'Food',
  ice: 'Food',
  press: 'Tools',
  hammer: 'Tools',
  pan: 'Tools',
  churn: 'Tools',
  hive: 'Nature',
  star: 'Magic',
  moon: 'Magic',
  dust: 'Magic',
  ink: 'Materials',
  paper: 'Materials',
  yarn: 'Materials',
  ribbon: 'Materials',
}
export const kind = (id: Item) => stockTypes[id] ?? category(id)
export type Pair = [Item, Item]
export type Slot = Item | null
export type Slots = [Slot, Slot]

export interface Recipe {
  result: Item
  pair: Pair
  clue: string
}
export const recipes: Recipe[] = []
function recipe(result: Item, ...variants: [Item, Item, string][]) {
  for (const [a, b, clue] of variants) recipes.push({ result, pair: [a, b], clue })
}

// The first pair teaches the idea. Alternatives use the same action or a
// close substitute. The order of the two ingredients never matters.
recipe('herb', ['sprout', 'water', 'Give the little shoot a drink.'])
recipe(
  'sunflower',
  ['herb', 'sun', 'The leaves reach for the brightest light in the sky.'],
  ['sprout', 'sun', 'Let a young shoot bask in the sunshine.'],
)
recipe('flour', ['wheat', 'stone', 'Grind the grain under something heavy and hard.'])
recipe('dough', ['flour', 'water', 'Knead a splash of clear water into the flour.'])
recipe(
  'bread',
  ['dough', 'fire', 'Bake the dough over hot coals.'],
  ['dough', 'oven', 'Slide the dough into the village bakery’s brick oven.'],
)
recipe('clay', ['soil', 'water', 'Wet the earth until you can shape it with your paws.'])
recipe(
  'brick',
  ['clay', 'fire', 'Harden the blocks of clay in a flame.'],
  ['clay', 'sun', 'Leave the blocks out in the sun to dry.'],
)
recipe('oven', ['brick', 'fire', 'Build a little brick dome around a roaring fire.'])
recipe(
  'toast',
  ['bread', 'fire', 'Brown both sides of a slice over the flames.'],
  ['bread', 'oven', 'Return a slice of the loaf to the hot oven.'],
  ['bread', 'pan', 'Crisp a slice in a hot skillet.'],
)
recipe('tea', ['herb', 'water', 'Steep the leaves in a cup of fresh water.'])
recipe(
  'tree',
  ['sprout', 'soil', 'Plant the seedling where it can put down roots.'],
  ['sprout', 'shovel', 'Use a garden tool to plant the sapling.'],
)
recipe('apple', ['tree', 'sun', 'A sunny day ripens the fruit on the branches.'])
recipe('applepie', ['apple', 'dough', 'Tuck crisp apple slices inside a pastry crust.'])
recipe('pot', ['clay', 'oven', 'Fire a clay vessel in the bakery’s brick oven.'])
recipe(
  'planter',
  ['pot', 'herb', 'Plant fresh mint in the empty flowerpot.'],
  ['pot', 'sprout', 'Give the little shoot a home on the windowsill.'],
)

// Harvest. A press extracts juice or seed oil. A cup of tea is the base for every blend.
recipe('bouquet', ['sunflower', 'herb', 'Frame the sunny bloom with a handful of fresh greenery.'])
recipe(
  'vase',
  ['bouquet', 'bottle', 'Set the cut flowers in a bottle of fresh water.'],
  ['bouquet', 'glass', 'Give the bouquet a clear glass vase.'],
  ['sunflower', 'bottle', 'Stand the cut sunflower in an empty bottle.'],
)
recipe('juice', ['apple', 'press', 'Squeeze the fruit with the miller’s screw press.'])
recipe('oil', ['sunflower', 'press', 'Squeeze oil from the dark seeds in the flower’s center.'])
recipe(
  'jam',
  ['berry', 'fire', 'Simmer the berries until they turn sticky.'],
  ['berry', 'pan', 'Cook down the fruit in a shallow skillet.'],
)
recipe(
  'pie',
  ['berry', 'dough', 'Fold the fruit into a soft pastry crust.'],
  ['jam', 'dough', 'Use berry preserves as the pastry filling.'],
)
recipe(
  'fruittea',
  ['tea', 'berry', 'Add a handful of red fruit to the tea.'],
  ['tea', 'jam', 'Stir a spoonful of berry preserves into the cup.'],
)
recipe(
  'jamtoast',
  ['toast', 'jam', 'Spread sticky red preserves on a warm slice.'],
  ['bread', 'jam', 'Slice the loaf and top it with berry preserves.'],
)
recipe('lemontea', ['tea', 'lemon', 'Float a slice of yellow citrus on the tea.'])
recipe(
  'lemonade',
  ['lemon', 'water', 'Squeeze the lemon into a pitcher of cool water.'],
  ['lemon', 'press', 'Use the fruit press for a tart citrus drink.'],
)

// Workshop. The axe splits logs, the hammer shapes iron, and the oven fires pottery.
recipe('iron', ['ore', 'fire', 'Smelt the metal out of the rock with intense heat.'])
recipe('axe', ['iron', 'wood', 'Fit an iron axe head to a sturdy piece of wood.'])
recipe(
  'planks',
  ['wood', 'axe', 'Split the logs lengthwise with a sharp tool.'],
  ['tree', 'axe', 'Hew boards from the trunk with a sharp blade.'],
)
recipe('handle', ['planks', 'axe', 'Whittle a narrow shaft from a board with the axe.'])
recipe('shovel', ['handle', 'iron', 'Fit a broad iron spade to the D-shaped grip.'])
recipe(
  'sand',
  ['stone', 'water', 'Let waves wear the rock down, grain by grain.'],
  ['stone', 'hammer', 'Crush the stone into grains with a heavy tool.'],
)
recipe(
  'glass',
  ['sand', 'fire', 'Melt fine grains at very high heat.'],
  ['sand', 'spellfire', 'Blue magical flames can melt even the finest sand.'],
)
recipe('bottle', ['glass', 'fire', 'Reheat the glass to blow it into a hollow vessel.'])
recipe('nails', ['iron', 'hammer', 'Hammer the hot metal into thin, sharp spikes.'])
recipe('crate', ['planks', 'nails', 'Fasten boards at the corners with iron spikes.'])
recipe('bench', ['planks', 'hammer', 'Hammer a seat and a backrest together from boards.'])
recipe('broom', ['handle', 'wheat', 'Tie a thick bundle of straw to the long handle.'])
recipe(
  'nest',
  ['wood', 'wheat', 'Weave golden straw among a few twigs.'],
  ['tree', 'wheat', 'Tuck a little bed of straw in the branches.'],
)
recipe(
  'birdhouse',
  ['nest', 'planks', 'Build a snug wooden roof over the nest.'],
  ['nest', 'crate', 'Give the nest a ready-made wooden box.'],
)

// Meadow. Invite animals with their own shelter and food, then use what they leave behind.
recipe('chick', ['egg', 'nest', 'Keep the egg warm in a bed of straw.'])
recipe('hen', ['chick', 'wheat', 'Feed the little bird grain while it grows.'])
recipe(
  'feather',
  ['hen', 'nest', 'Look for a soft plume in the hen’s bedding.'],
  ['owl', 'nest', 'Check the night bird’s nest for a fallen plume.'],
)
recipe(
  'batter',
  ['egg', 'flour', 'Whisk an egg into the miller’s fine powder.'],
  ['flour', 'milk', 'Whisk the flour with milk until it pours.'],
)
recipe(
  'cake',
  ['batter', 'oven', 'Bake a bowl of batter in the brick oven.'],
  ['batter', 'berry', 'Fold berries into the cake mix before baking.'],
)
recipe('bee', ['hive', 'sunflower', 'Set the hive beside a flower rich in nectar.'])
recipe('comb', ['bee', 'hive', 'Check the hive for rows of little wax cells.'])
recipe(
  'honey',
  ['comb', 'press', 'Squeeze the golden syrup from the comb.'],
  ['bee', 'sunflower', 'Let the bee collect nectar from a big yellow flower.'],
)
recipe(
  'wax',
  ['comb', 'fire', 'Melt the empty honeycomb over gentle heat.'],
  ['comb', 'oven', 'Warm the empty comb inside the brick oven.'],
)
recipe('candle', ['wax', 'yarn', 'Dip a long thread into the melted beeswax.'])
recipe('birthday', ['cake', 'candle', 'Light a candle on the cake and make a wish.'])
recipe('honeytea', ['tea', 'honey', 'Sweeten the tea with a gift from the hive.'])
recipe('omelet', ['egg', 'pan', 'Pour a beaten egg into a hot skillet.'])
recipe('pancakes', ['batter', 'pan', 'Pour little circles of batter into the skillet.'])

// Dairy. The equipment does a specific job. No raw lumber, nails or unshaped metal.
recipe('cheese', ['milk', 'lemon', 'A squeeze of sour citrus separates milk into curds and whey.'])
recipe(
  'shake',
  ['milk', 'berry', 'Blend the milk with a handful of red fruit.'],
  ['milk', 'icecream', 'Blend the milk with a scoop from the ice cream stand.'],
)
recipe(
  'icecream',
  ['cream', 'ice', 'Freeze the thick dairy cream while you stir.'],
  ['milk', 'ice', 'Freeze a lighter batch with milk and ice.'],
)
recipe(
  'icedtea',
  ['tea', 'ice', 'Chill the cup with a frosty cube.'],
  ['lemontea', 'ice', 'Cool the citrus brew with a handful of cubes.'],
  ['fruittea', 'ice', 'Pour the berry brew over ice.'],
)
recipe(
  'popsicle',
  ['juice', 'ice', 'Freeze the apple drink around a little stick.'],
  ['lemonade', 'ice', 'Freeze the lemon drink on a stick.'],
)
recipe('butter', ['cream', 'churn', 'Work the paddle up and down in rich cream.'])
recipe(
  'cookie',
  ['butter', 'dough', 'Knead butter into the dough for a crumbly biscuit.'],
  ['butter', 'flour', 'Rub soft butter into flour for shortbread.'],
)
recipe(
  'mouse',
  ['cheese', 'crate', 'A shy visitor smells the cheese in the wooden box.'],
  ['cheese', 'wheat', 'Leave cheese beside the grain in the pantry.'],
)
recipe('cattoy', ['feather', 'yarn', 'Dangle a soft feather from a length of yarn.'])
recipe(
  'kitten',
  ['cattoy', 'milk', 'Set a little saucer of milk beside the feather toy.'],
  ['yarn', 'milk', 'A ball of yarn and a saucer of milk will tempt a friend.'],
  ['mouse', 'cattoy', 'Who joins the little mouse when the feather toy wiggles?'],
)
recipe(
  'sandwich',
  ['toast', 'cheese', 'Melt a slice of cheese between two crisp slices.'],
  ['bread', 'cheese', 'Tuck a wedge of cheese into a sliced loaf.'],
)
recipe(
  'sundae',
  ['icecream', 'jam', 'Spoon berry sauce over the frozen scoops.'],
  ['icecream', 'berry', 'Top the scoops with fresh berries.'],
  ['icecream', 'honey', 'Drizzle a little honey over the scoops.'],
)
recipe(
  'cheesecake',
  ['cheese', 'cookie', 'Press crushed biscuits under the creamy cheese filling.'],
  ['cake', 'cheese', 'Replace the cake filling with soft cheese.'],
)

// Night. Moonlight reveals what is hidden. Stardust enchants, and a wand casts a spell.
recipe('moonwater', ['moon', 'water', 'Catch the moon’s reflection in a still pool.'])
recipe(
  'crystal',
  ['stone', 'moon', 'Silver moonlight reveals a purple gem inside the rock.'],
  ['stone', 'moonwater', 'In a pool of moonlight, the stone begins to sparkle.'],
  ['ore', 'moon', 'Look for a seam of gems in the moonlit ore.'],
)
recipe(
  'wand',
  ['crystal', 'wood', 'Set an enchanted gem on the end of a wooden stick.'],
  ['star', 'wood', 'Mount a fallen star on the tip of a branch.'],
  ['star', 'handle', 'Fit a shining star to a carved wooden shaft.'],
)
recipe('pendant', ['crystal', 'yarn', 'Thread a purple gem onto a bright pink cord.'])
recipe('mirror', ['glass', 'iron', 'Back a smooth pane of glass with polished metal.'])
recipe(
  'mirrorball',
  ['mirror', 'wand', 'Wave the wand over your reflection.'],
  ['mirror', 'dust', 'Sprinkle fairy dust over the mirror.'],
)
recipe(
  'flyingbroom',
  ['broom', 'wand', 'Enchant the broomstick with a flick of your wand.'],
  ['broom', 'dust', 'Fairy dust can make a broomstick fly.'],
)
recipe(
  'spellfire',
  ['fire', 'wand', 'Use a wand to turn an ordinary flame blue.'],
  ['fire', 'dust', 'Toss a pinch of fairy dust into the fire.'],
)
recipe(
  'potion',
  ['moonwater', 'herb', 'Steep the herb in water touched by moonlight.'],
  ['bottle', 'herb', 'Bottle a little green herbal extract.'],
  ['wand', 'tea', 'Cast a spell over a cup of herbal tea.'],
  ['bottle', 'glowcap', 'Seal a glowing mushroom in a little glass vial.'],
)
recipe(
  'orb',
  ['crystal', 'glass', 'Enclose a purple gem in a sphere of clear glass.'],
  ['crystal', 'wand', 'Enchant a crystal so you can see the future in it.'],
)
recipe(
  'owl',
  ['nest', 'moon', 'Who flies home to a nest by moonlight?'],
  ['birdhouse', 'moon', 'Look for the night post in a moonlit birdhouse.'],
  ['tree', 'moon', 'Listen for a hoot from a moonlit branch.'],
)
recipe(
  'mushroom',
  ['wood', 'water', 'Keep an old log damp and watch for little caps.'],
  ['wood', 'soil', 'Look where fallen logs meet the forest floor.'],
)
recipe('quill', ['feather', 'ink', 'Dip the tip of a feather in the dark blue ink.'])
recipe(
  'letter',
  ['paper', 'quill', 'Write a few lines on a blank sheet with your quill.'],
  ['paper', 'ink', 'Put ink to paper, then seal it for the post.'],
)
recipe(
  'spellbook',
  ['paper', 'wand', 'Bind a stack of pages with a wave of your wand.'],
  ['paper', 'dust', 'Sprinkle the fairies’ magic over a stack of blank pages.'],
)

// Hollow. Fairy dust brings stories to life. A feather represents a bird of fire.
recipe(
  'dragonegg',
  ['egg', 'dust', 'A pinch of fairy dust makes scales appear on the shell.'],
  ['egg', 'fairy', 'Ask a fairy to enchant the egg with tiny scales.'],
)
recipe(
  'dragon',
  ['dragonegg', 'nest', 'Give the scaly egg a warm place to hatch.'],
  ['dragonegg', 'spellfire', 'Bathe the scaly egg in blue magical flames.'],
  ['dragonegg', 'fire', 'A dragon’s egg needs a very hot nest.'],
)
recipe(
  'fairy',
  ['sunflower', 'dust', 'Dust a bright blossom with a pinch of fairy magic.'],
  ['mushroom', 'dust', 'Leave a trail of fairy dust at the toadstool door.'],
)
recipe(
  'glowcap',
  ['mushroom', 'moonwater', 'Water a mushroom with bottled moonlight.'],
  ['mushroom', 'star', 'Let a toadstool soak up the light of a star.'],
  ['mushroom', 'firefly', 'Invite a tiny glowing insect under the mushroom cap.'],
)
recipe(
  'firefly',
  ['bee', 'dust', 'A pinch of fairy magic makes a buzzing visitor glow.'],
  ['bee', 'star', 'Give a tiny flying insect a star for a tail.'],
)
recipe(
  'phoenix',
  ['feather', 'spellfire', 'Drop a feather in an enchanted blue flame.'],
  ['feather', 'fire', 'A single feather in the flames calls a legendary firebird.'],
  ['feather', 'dragon', 'Let dragon fire touch a fallen feather.'],
)
recipe(
  'gold',
  ['iron', 'dust', 'Transmute an iron bar with a pinch of fairy magic.'],
  ['iron', 'fairy', 'Ask the fairy to turn a common metal into treasure.'],
)
recipe(
  'scepter',
  ['wand', 'gold', 'Plate your wand with gold for the palace.'],
  ['handle', 'gold', 'Fit a golden head to a carved wooden shaft.'],
)
recipe(
  'treasure',
  ['crate', 'gold', 'Fill the wooden box with gold.'],
  ['crate', 'crystal', 'Fill the wooden box with gems.'],
)
recipe('chime', ['gold', 'hammer', 'Hammer the soft yellow metal into a ringing bell.'])
recipe('crown', ['gold', 'crystal', 'Set gleaming purple gems in a band of gold.'])

// Festival. Return to earlier shops for the actual objects being decorated.
recipe(
  'invitation',
  ['letter', 'ribbon', 'Tie your letter with a festive red bow.'],
  ['paper', 'ribbon', 'Roll the parchment and tie it with ribbon.'],
)
recipe(
  'garland',
  ['bouquet', 'ribbon', 'Tie the flowers into a chain with ribbon.'],
  ['sunflower', 'ribbon', 'String golden blooms along a red ribbon.'],
)
recipe(
  'lights',
  ['star', 'ribbon', 'Hang little stars all along the ribbon.'],
  ['firefly', 'ribbon', 'Ask the little glowing insects to line up along a ribbon.'],
)
recipe(
  'tag',
  ['letter', 'star', 'Turn a letter into a wish with a falling star.'],
  ['paper', 'star', 'Write a wish on paper under a lucky star.'],
)
recipe(
  'present',
  ['crate', 'ribbon', 'Wrap the wooden box in a bright red bow.'],
  ['treasure', 'ribbon', 'Tie a big bow around the treasure chest.'],
  ['cookie', 'ribbon', 'Tie a stack of cookies with a red bow.'],
  ['cattoy', 'ribbon', 'Wrap the little toy with a festive bow.'],
)
recipe(
  'lantern',
  ['candle', 'glass', 'Shield the candle flame with clear glass.'],
  ['candle', 'bottle', 'Put the candle inside an empty bottle.'],
  ['oil', 'glass', 'Fill a glass lamp with the oil pressed from seeds.'],
  ['oil', 'bottle', 'A bottle of seed oil only needs a wick.'],
  ['firefly', 'bottle', 'Let a tiny glowing visitor light up the bottle.'],
  ['firefly', 'glass', 'A little living light needs a glass shade.'],
  ['star', 'bottle', 'Catch a falling star in an empty bottle.'],
)
recipe(
  'skylight',
  ['lantern', 'paper', 'Give the lantern a paper canopy so it can float.'],
  ['paper', 'candle', 'A tiny candle lifts a canopy of paper into the sky.'],
)
recipe(
  'starcake',
  ['star', 'cake', 'Crown a frosted cake with a star.'],
  ['star', 'cheesecake', 'Dress the cheesecake with a golden star.'],
)
recipe(
  'wish',
  ['tree', 'tag', 'Tie a handwritten wish to a flowering branch.'],
  ['tree', 'lights', 'String the little star lights across the branches.'],
  ['tree', 'garland', 'Drape the flowering garland over the branches.'],
  ['tree', 'fairy', 'Ask a fairy to bless the branches.'],
  ['tree', 'dust', 'Sprinkle fairy magic over a tree.'],
  ['tree', 'star', 'Hang a wishing star from a branch.'],
)

export const pairKey = ([a, b]: Pair) => (a < b ? a + '+' + b : b + '+' + a)
export const byPair = new Map(recipes.map(r => [pairKey(r.pair), r]))
export const byResult = new Map(items.map(id => [id, recipes.filter(r => r.result === id)]))
export const isFull = (slots: Slots): slots is Pair => !!(slots[0] && slots[1])

export const visitors = {
  bear: 'Bram',
  bunny: 'Poppy',
  fox: 'Finn',
  raccoon: 'Pip',
  tabby: 'Miso',
  hedgehog: 'Hazel',
  fawn: 'Fern',
  pup: 'Ollie',
} as const
export type Guest = keyof typeof visitors
export interface Order {
  // A special order can ask for one ingredient in the last step.
  needs?: Item
  guest: Guest
  item: Item
  coins: number
  xp: number
  note: string
}
export interface Round {
  name: string
  stock: Item[]
  orders: [Order, Order, Order]
}
export interface Chapter {
  name: string
  intro: string
  rounds: Round[]
  orders: Order[]
}
function order(guest: Guest, item: Item, coins: number, xp: number, note: string): Order {
  return { guest, item, coins, xp, note }
}
function chapter(name: string, intro: string, ...rounds: Round[]): Chapter {
  return { name, intro, rounds, orders: rounds.flatMap(r => r.orders) }
}
function round(name: string, stock: Item[], ...orders: Round['orders']): Round {
  return { name, stock, orders }
}

export const chapters: Chapter[] = [
  chapter(
    'Opening Day',
    'The first neighbors have arrived!',
    round(
      'Open for business',
      items.slice(0, 8),
      order('bear', 'bread', 30, 25, 'A crusty loaf for the walk to the mill, please.'),
      order('bunny', 'sunflower', 20, 15, 'My windowsill could use a little sunshine.'),
      order('fox', 'brick', 25, 20, 'I’m building a bigger oven for the village bakery.'),
    ),
  ),
  chapter(
    'Berry Season',
    'The orchard is ripe for picking.',
    round(
      'Orchard picnic',
      ['berry', 'press'],
      order('tabby', 'pie', 20, 15, 'I promised to bring dessert to the picnic!'),
      order('hedgehog', 'juice', 30, 25, 'The old fruit press is finally working again.'),
      order('raccoon', 'fruittea', 20, 20, 'I’ve set out my best pink teacups.'),
    ),
    round(
      'The lemonade stand',
      ['lemon'],
      order('pup', 'lemonade', 15, 10, 'Something cool for everyone in line, please.'),
      order('bear', 'jamtoast', 30, 25, 'Gran always spread her own jam on warm toast.'),
      order('fawn', 'lemontea', 15, 15, 'One slice of lemon in my tea will do.'),
    ),
  ),
  chapter(
    'The Workshop',
    'Time to build the festival stalls.',
    round(
      'Tools of the trade',
      ['ore'],
      order('pup', 'axe', 25, 20, 'One sharp axe for all this timber!'),
      order('fox', 'shovel', 35, 30, 'A carved handle and a strong iron blade for the garden, please.'),
      order('fawn', 'bottle', 30, 25, 'A little glass bottle for my wildflowers, please.'),
    ),
    round(
      'An open-air market',
      ['hammer'],
      order('hedgehog', 'crate', 25, 25, 'Nail those boards into a box for the apples, please.'),
      order('bunny', 'planter', 30, 25, 'I’d love some mint growing beside my sunflower.'),
      order('bear', 'bench', 20, 15, 'Could you hammer some boards into a seat for two?'),
    ),
    round(
      'Finishing touches',
      [],
      order('tabby', 'broom', 20, 15, 'Look at all the sawdust under our stalls!'),
      order('raccoon', 'oil', 20, 15, 'Does that press work on sunflower seeds, too?'),
      order('fox', 'birdhouse', 30, 25, 'Let’s put a roof over the little nest by the path.'),
    ),
  ),
  chapter(
    'Meadow Friends',
    'The meadow is full of little visitors.',
    round(
      'New arrivals',
      ['egg', 'hive'],
      order('bunny', 'chick', 25, 25, 'There’s room for one more in our coop.'),
      order('bear', 'honey', 30, 25, 'Can you press some honey from the comb? A whole jar?'),
      order('tabby', 'cake', 30, 25, 'Could you bake a cake for Hazel’s birthday?'),
    ),
    round(
      'Breakfast club',
      ['pan'],
      order('fawn', 'omelet', 20, 15, 'Would you fold my eggs just like Gran does?'),
      order('pup', 'hen', 20, 20, 'The little chick has been eating lots of grain.'),
      order('hedgehog', 'pancakes', 25, 20, 'A tall stack for my birthday breakfast!'),
    ),
  ),
  chapter(
    'The Creamery',
    'A fresh delivery from the dairy.',
    round(
      'Cold drinks',
      ['milk', 'cream', 'ice'],
      order('bear', 'shake', 25, 20, 'Can you turn my strawberries into a pink drink?'),
      order('bunny', 'popsicle', 25, 20, 'Apple juice on a stick! Can you make it happen?'),
      order('fox', 'cheese', 25, 25, 'The dairy needs a sour little squeeze to start the curds.'),
    ),
    round(
      'Butter & biscuits',
      ['churn', 'yarn'],
      order('raccoon', 'icecream', 25, 20, 'Two scoops for the walk home.'),
      order('fawn', 'cookie', 35, 30, 'Something buttery to share with my gran.'),
      order('hedgehog', 'kitten', 35, 30, 'I made a feather toy. Who wants to play?'),
    ),
    round(
      'The dessert cart',
      [],
      order('pup', 'sandwich', 25, 20, 'Something melty between two slices, please.'),
      order('tabby', 'sundae', 25, 20, 'A scoop with berry sauce would make my day.'),
      order('bear', 'cheesecake', 30, 25, 'Save me the slice with the thick biscuit crust!'),
    ),
  ),
  chapter(
    'Moonrise',
    'Moonlight brings a little magic.',
    round(
      'The night watch',
      ['moon'],
      order('fox', 'wand', 25, 20, 'A magic crystal would look splendid on a wooden stick.'),
      order('pup', 'orb', 35, 30, 'Will it rain on festival night?'),
      order('bunny', 'owl', 30, 25, 'The night post needs a new messenger.'),
    ),
    round(
      'The night post',
      ['paper', 'ink'],
      order('hedgehog', 'letter', 30, 25, 'I have a feather for a quill. Gran is waiting for my letter!'),
      order('fawn', 'potion', 30, 25, 'A little green magic for my wilting garden.'),
      order('raccoon', 'spellbook', 30, 25, 'Could you bind some blank pages with a spell?'),
    ),
  ),
  chapter(
    'Fairy Hollow',
    'A pinch of dust can wake a legend.',
    round(
      'Under the leaves',
      ['dust'],
      order('hedgehog', 'dragon', 30, 25, 'A tiny fire keeper for the pottery kiln!'),
      order('raccoon', 'firefly', 30, 25, 'Help me light the path through the orchard.'),
      order('fawn', 'fairy', 30, 25, 'Will a fairy come and bless our tree?'),
    ),
    round(
      'The old legends',
      [],
      order('tabby', 'phoenix', 40, 35, 'They say a firebird will answer a single feather.'),
      order('pup', 'glowcap', 35, 30, 'Try a drop of moon water on a forest mushroom.'),
      order('fox', 'gold', 30, 25, 'Can you turn a bar of iron into gold?'),
    ),
  ),
  chapter(
    'Starlight Festival',
    'The whole village is coming tonight!',
    round(
      'Save the date',
      ['ribbon'],
      order('fawn', 'invitation', 35, 30, 'Please tie the invitation to Gran with a red bow.'),
      order('bear', 'garland', 35, 30, 'A string of sunflowers to hang above the stall.'),
      order('tabby', 'present', 35, 30, 'Could you wrap this box for the gift exchange?'),
    ),
    round(
      'The parade',
      ['star'],
      order('hedgehog', 'crown', 40, 35, 'A jeweled crown for the queen of the parade.'),
      order('pup', 'chime', 40, 35, 'Could you hammer a little gold bell for the parade?'),
      order('raccoon', 'lights', 45, 40, 'A whole row of little lights to string across the square!'),
    ),
    round(
      'Three last wishes',
      [],
      order('fox', 'lantern', 55, 40, 'A candle in a glass lamp will guide everyone home.'),
      order('bear', 'starcake', 65, 45, 'A cake big enough for the whole village!'),
      order('bunny', 'wish', 75, 50, 'Shall we hang a wish tag on that big tree?'),
    ),
  ),
]
export const starters = chapters.map(c => c.rounds.flatMap(r => r.stock))
export const campaignOrders = chapters.flatMap(c => c.orders)
export const chapterXP = (index: number) => chapters[index].orders.reduce((sum, o) => sum + o.xp, 0)
export const levelCount = chapters.length
