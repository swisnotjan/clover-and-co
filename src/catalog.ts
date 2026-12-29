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
  tea: ['Herbal tea', 'Food'],
  berry: ['Berries', 'Basics'],
  jam: ['Jam', 'Food'],
  pie: ['Berry pie', 'Food'],
  fruittea: ['Berry tea', 'Food'],
  tree: ['Tree', 'Nature'],
  apple: ['Apple', 'Nature'],
  juice: ['Apple juice', 'Food'],
  applepie: ['Apple pie', 'Food'],
  ore: ['Ore', 'Basics'],
  iron: ['Iron', 'Materials'],
  axe: ['Axe', 'Tools'],
  planks: ['Planks', 'Materials'],
  shovel: ['Shovel', 'Tools'],
  sand: ['Sand', 'Materials'],
  glass: ['Glass', 'Materials'],
  bottle: ['Bottle', 'Tools'],
  egg: ['Egg', 'Basics'],
  nest: ['Nest', 'Nature'],
  chick: ['Chick', 'Animals'],
  hen: ['Hen', 'Animals'],
  cake: ['Cake', 'Food'],
  bee: ['Bee', 'Animals'],
  honey: ['Honey', 'Food'],
  pancakes: ['Pancakes', 'Food'],
  milk: ['Milk', 'Basics'],
  cheese: ['Cheese', 'Food'],
  butter: ['Butter', 'Food'],
  cookie: ['Cookie', 'Food'],
  ice: ['Ice', 'Basics'],
  icecream: ['Ice cream', 'Food'],
  kitten: ['Kitten', 'Animals'],
  mouse: ['Mouse', 'Animals'],
  moon: ['Moon', 'Basics'],
  star: ['Star', 'Magic'],
  crystal: ['Crystal', 'Materials'],
  wand: ['Wand', 'Tools'],
  potion: ['Potion', 'Magic'],
  orb: ['Crystal ball', 'Magic'],
  owl: ['Owl', 'Animals'],
  mushroom: ['Mushroom', 'Nature'],
  dust: ['Fairy dust', 'Basics'],
  firefly: ['Firefly', 'Animals'],
  dragon: ['Dragon', 'Magic'],
  phoenix: ['Phoenix', 'Magic'],
  fairy: ['Fairy', 'Magic'],
  lantern: ['Lantern', 'Tools'],
  starcake: ['Star cake', 'Food'],
  wish: ['Wish tree', 'Magic'],
} as const satisfies Record<string, [string, Category]>

export type Item = keyof typeof entries
export const items = Object.keys(entries) as Item[]
export const isItem = (v: unknown): v is Item => typeof v === 'string' && Object.hasOwn(entries, v)
export const title = (id: Item) => entries[id][0]
export const category = (id: Item) => entries[id][1]
export type Pair = [Item, Item]
export type Slot = Item | null
export type Slots = [Slot, Slot]

export const starters: Item[][] = [
  items.slice(0, 8),
  ['berry'],
  ['ore'],
  ['egg'],
  ['milk', 'ice'],
  ['moon'],
  ['dust'],
  [],
]

export interface Recipe {
  result: Item
  pair: Pair
  clue: string
}
export const recipes: Recipe[] = []
function recipe(result: Item, ...variants: [Item, Item, string][]) {
  for (const [a, b, clue] of variants) recipes.push({ result, pair: [a, b], clue })
}

// The first pair is the storybook solution. Other intuitive experiments also work.
recipe('herb', ['sprout', 'water', 'Give a little sprout a drink.'])
recipe(
  'sunflower',
  ['herb', 'sun', 'A leafy herb will bloom in the sunshine.'],
  ['sprout', 'sun', 'A little green shoot is leaning toward the light.'],
)
recipe(
  'flour',
  ['wheat', 'stone', 'Grind some grain between hard stones.'],
  ['wheat', 'iron', 'The miller’s new grinder is made of metal.'],
)
recipe(
  'dough',
  ['flour', 'water', 'Knead a splash of water into flour.'],
  ['flour', 'milk', 'Try kneading it with something fresh from the dairy.'],
)
recipe(
  'bread',
  ['dough', 'fire', 'Bake soft dough over a flame.'],
  ['dough', 'brick', 'Finn left a hot piece of his new oven on the counter.'],
)
recipe('clay', ['soil', 'water', 'Get your paws dirty with wet earth.'])
recipe(
  'brick',
  ['clay', 'fire', 'Fire a block of soft clay.'],
  ['clay', 'sun', 'Leave a soft block outside on the hottest day of summer.'],
)
recipe(
  'tea',
  ['herb', 'water', 'Steep fresh herbs in clear water.'],
  ['herb', 'fire', 'Warm the leaves over a tiny flame.'],
)
recipe(
  'tree',
  ['sprout', 'soil', 'Plant a sprout deep in the earth.'],
  ['wood', 'water', 'A thirsty cutting is ready to put down roots.'],
  ['herb', 'soil', 'Give a leafy stem enough room to grow in the ground.'],
)
recipe(
  'apple',
  ['tree', 'sun', 'Fruit ripens on a sunlit tree.'],
  ['tree', 'berry', 'A handful of little red fruits might tempt a branch to grow a big one.'],
)
recipe(
  'juice',
  ['apple', 'water', 'Press a ripe apple into a cool drink.'],
  ['apple', 'bottle', 'You’ll need something narrow-necked to catch every drop.'],
)
recipe(
  'applepie',
  ['apple', 'dough', 'Wrap a crisp apple in pastry dough.'],
  ['apple', 'flour', 'Dust the slices with the miller’s finest powder.'],
)
recipe(
  'jam',
  ['berry', 'fire', 'Simmer berries until they turn sticky.'],
  ['berry', 'honey', 'The bees have just the thing for sour fruit.'],
)
recipe(
  'pie',
  ['berry', 'dough', 'Tuck bright berries into soft dough.'],
  ['jam', 'dough', 'Wrap a spoonful of preserves in soft pastry.'],
  ['berry', 'flour', 'What does the miller use to thicken a runny filling?'],
)
recipe(
  'fruittea',
  ['tea', 'berry', 'Brew tea, then stir in fresh berries.'],
  ['tea', 'jam', 'Stir a little fruit preserve into the cup.'],
  ['berry', 'water', 'Let a handful of fruit steep in a clear, cool splash.'],
)
recipe('iron', ['ore', 'fire', 'Melt the metal out of raw ore.'])
recipe(
  'axe',
  ['iron', 'wood', 'Fit an iron blade to a wooden handle.'],
  ['stone', 'wood', 'A sharp rock needs a sturdy handle.'],
)
recipe(
  'planks',
  ['wood', 'axe', 'Split logs with a sharp axe.'],
  ['tree', 'axe', 'There’s a tool for turning a trunk into boards.'],
)
recipe(
  'shovel',
  ['planks', 'iron', 'Fit an iron scoop to a sawn plank.'],
  ['soil', 'iron', 'What metal is strong enough to dig through packed earth?'],
)
recipe(
  'sand',
  ['stone', 'water', 'Running water wears a stone down to grains.'],
  ['stone', 'soil', 'Rub a rough rock against the ground until it crumbles.'],
)
recipe(
  'glass',
  ['sand', 'fire', 'Melt fine grains of sand.'],
  ['sand', 'sun', 'The hottest light in the sky can melt even these grains.'],
)
recipe(
  'bottle',
  ['glass', 'water', 'Make a glass vessel to hold water.'],
  ['glass', 'fire', 'Heat the glass until you can blow it into shape.'],
  ['glass', 'planks', 'Shape the soft glass in a mold made of smooth boards.'],
)
recipe(
  'nest',
  ['wood', 'wheat', 'Weave dry wheat around little sticks.'],
  ['tree', 'wheat', 'What golden crop would make good bedding up in the branches?'],
  ['tree', 'herb', 'Line a little hollow in the branches with soft green leaves.'],
)
recipe(
  'chick',
  ['egg', 'nest', 'A warm nest helps an egg hatch.'],
  ['egg', 'sun', 'Let warm rays do the sitting for the mother bird.'],
)
recipe(
  'hen',
  ['chick', 'wheat', 'Feed a little chick some grain.'],
  ['chick', 'egg', 'Give this little bird a reason to grow into a mother.'],
)
recipe(
  'cake',
  ['egg', 'flour', 'Whisk an egg into a bowl of flour.'],
  ['egg', 'dough', 'Whisk a little extra richness into the baker’s softest mix.'],
  ['jam', 'bread', 'Spread the preserves between slices of a fresh loaf.'],
  ['berry', 'egg', 'Fold in a fluffy white cloud from the henhouse.'],
)
recipe(
  'bee',
  ['egg', 'sunflower', 'A tiny egg hatches among the sunflower petals.'],
  ['egg', 'herb', 'Hide it under fresh, fragrant leaves to hatch a tiny pollinator.'],
)
recipe(
  'honey',
  ['bee', 'sunflower', 'A bee needs flowers to make a sweet treat.'],
  ['bee', 'herb', 'Fragrant green leaves lead the way to sweet nectar.'],
  ['bee', 'tree', 'A hollow trunk would make a lovely home for a hive.'],
)
recipe(
  'pancakes',
  ['dough', 'honey', 'Drizzle honey over soft, flat dough.'],
  ['egg', 'milk', 'A splash from the dairy makes the batter nice and thin.'],
  ['flour', 'honey', 'Sweeten the batter with a gift from the hive.'],
)
recipe(
  'cheese',
  ['milk', 'sun', 'Leave milk to set in the warm sun.'],
  ['milk', 'fire', 'Gently heat the milk until it starts to curdle.'],
)
recipe(
  'butter',
  ['milk', 'wood', 'Churn milk with a wooden paddle.'],
  ['milk', 'planks', 'What did the carpenter use to build the churn?'],
)
recipe(
  'cookie',
  ['butter', 'dough', 'Knead plenty of butter into dough.'],
  ['butter', 'flour', 'For simple shortbread, rub the butter into a fine white powder.'],
  ['butter', 'honey', 'The bees brought a golden glaze for these little treats.'],
)
recipe(
  'icecream',
  ['milk', 'ice', 'Chill fresh milk with a cube of ice.'],
  ['ice', 'berry', 'Crush the ice with a handful of tiny red fruits.'],
)
recipe(
  'mouse',
  ['cheese', 'wheat', 'Leave some cheese out by the wheat.'],
  ['cheese', 'bread', 'A few crumbs from a fresh loaf should lure it out.'],
  ['cheese', 'wood', 'Leave the bait next to the log pile.'],
)
recipe(
  'kitten',
  ['mouse', 'milk', 'A mouse and a saucer of milk will attract a new friend.'],
  ['mouse', 'cheese', 'Offer the mouse a favorite snack. A friend with whiskers will follow.'],
)
recipe(
  'star',
  ['moon', 'sun', 'Bring the sun and moon together.'],
  ['moon', 'dust', 'Scatter a pinch of fairy magic across the night sky.'],
)
recipe(
  'crystal',
  ['moon', 'stone', 'A plain stone shines purple in moonlight.'],
  ['moon', 'ore', 'Something precious glints in a miner’s raw find.'],
  ['star', 'stone', 'Let a falling star land on a plain grey rock.'],
)
recipe(
  'wand',
  ['star', 'wood', 'Put a golden star on the end of a stick.'],
  ['crystal', 'wood', 'Mount the gem on a sturdy stick.'],
  ['dust', 'wood', 'All a plain stick needs is a sprinkle of magic.'],
)
recipe(
  'potion',
  ['bottle', 'herb', 'Seal a fresh herb inside a bottle.'],
  ['wand', 'tea', 'Stir a spell into a warm drink.'],
  ['wand', 'herb', 'Cast a spell on a freshly picked medicinal leaf.'],
  ['bottle', 'mushroom', 'Seal a little red cap inside the glass.'],
)
recipe(
  'orb',
  ['crystal', 'glass', 'Look through glass at a violet crystal.'],
  ['crystal', 'moon', 'The seer charges her stone by the light of a silver crescent.'],
  ['crystal', 'wand', 'Give the gem a tap with a star-tipped stick.'],
)
recipe(
  'owl',
  ['chick', 'moon', 'A chick kept up late by the moon.'],
  ['hen', 'moon', 'Keep a grown chicken awake until a silver crescent rises.'],
  ['egg', 'moon', 'Let it hatch under the quiet light of the night sky.'],
)
recipe(
  'mushroom',
  ['soil', 'moon', 'Look for a red cap in the moonlit earth.'],
  ['tree', 'moon', 'Look under the roots when the silver crescent appears.'],
)
recipe(
  'firefly',
  ['dust', 'bee', 'Dust a buzzing bee with fairy magic.'],
  ['star', 'bee', 'Give a little buzzing insect a speck of starlight.'],
  ['bee', 'moon', 'What if a pollinator worked the night shift?'],
)
recipe(
  'dragon',
  ['dust', 'egg', 'Sprinkle fairy dust over an unhatched egg.'],
  ['dust', 'crystal', 'A pinch of magic will hatch the creature sleeping inside a purple gem.'],
  ['dust', 'wand', 'A sprinkle and a swish of a magic stick can summon a tiny beast.'],
)
recipe(
  'phoenix',
  ['dust', 'chick', 'Enchant a little chick with fairy dust.'],
  ['fire', 'chick', 'A tiny yellow hatchling can grow wings of flame.'],
  ['fire', 'owl', 'Give the bird of the night a coat of glowing feathers.'],
  ['fire', 'hen', 'The oldest bird in the coop dreams of being reborn.'],
)
recipe(
  'fairy',
  ['dust', 'sunflower', 'Scatter fairy dust over a sunflower.'],
  ['dust', 'mushroom', 'Look for a tiny house with a red cap for a roof.'],
  ['dust', 'herb', 'Sprinkle magic on fresh leaves to coax out a tiny garden friend.'],
)
recipe(
  'lantern',
  ['firefly', 'bottle', 'Let a firefly light up a bottle.'],
  ['firefly', 'glass', 'A clear pane makes a good window for a living light.'],
  ['star', 'bottle', 'Catch a fallen star in an empty vessel.'],
  ['bottle', 'moon', 'Collect one drop of silver light from the night sky.'],
)
recipe(
  'starcake',
  ['star', 'cake', 'Crown a slice of cake with a star.'],
  ['cake', 'dust', 'The fairies have a special kind of glitter for the icing.'],
)
recipe(
  'wish',
  ['fairy', 'tree', 'Invite a little fairy to live in a tree.'],
  ['tree', 'dust', 'Sprinkle fairy magic over the branches.'],
  ['tree', 'lantern', 'Hang a little light from a branch to guide wishes home.'],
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
  guest: Guest
  item: Item
  coins: number
  xp: number
  note: string
}
export interface Chapter {
  name: string
  intro: string
  orders: Order[]
}
function order(guest: Guest, item: Item, coins: number, xp: number, note: string): Order {
  return { guest, item, coins, xp, note }
}
export const chapters: Chapter[] = [
  {
    name: 'Opening Day',
    intro: 'The first neighbors have arrived!',
    orders: [
      order('bear', 'bread', 30, 25, 'A crusty loaf for the walk to the mill, please.'),
      order('bunny', 'sunflower', 20, 15, 'My windowsill could use a little sunshine.'),
      order('fox', 'brick', 25, 20, 'I’m building a bigger oven for the village bakery.'),
    ],
  },
  {
    name: 'Berry Season',
    intro: 'The orchard is ripe for picking.',
    orders: [
      order('tabby', 'pie', 35, 25, 'I promised to bring dessert to the picnic!'),
      order('hedgehog', 'juice', 35, 25, 'Something cool and crisp for the harvest crew.'),
      order('raccoon', 'fruittea', 40, 25, 'I’ve set out my best pink teacups.'),
    ],
  },
  {
    name: 'The Workshop',
    intro: 'Time to build the festival stalls.',
    orders: [
      order('pup', 'axe', 40, 25, 'One sharp axe for all this timber!'),
      order('fox', 'shovel', 55, 35, 'The garden needs a new path before the fair.'),
      order('fawn', 'bottle', 45, 30, 'I’d love a little glass bottle for my wildflowers.'),
    ],
  },
  {
    name: 'Meadow Friends',
    intro: 'The meadow is full of little visitors.',
    orders: [
      order('bunny', 'chick', 45, 30, 'There’s room for one more in our coop.'),
      order('bear', 'honey', 55, 40, 'Just a spoonful. Well… maybe a whole jar.'),
      order('tabby', 'cake', 50, 35, 'I saved a birthday candle for this!'),
    ],
  },
  {
    name: 'The Creamery',
    intro: 'A fresh delivery from the dairy.',
    orders: [
      order('raccoon', 'icecream', 50, 30, 'Two scoops for the walk home.'),
      order('fawn', 'cookie', 65, 40, 'Something buttery to share with my gran.'),
      order('hedgehog', 'kitten', 70, 50, 'I’ve knitted a tiny bed for a new friend.'),
    ],
  },
  {
    name: 'Moonrise',
    intro: 'Moonlight brings a little magic.',
    orders: [
      order('fox', 'wand', 70, 45, 'I want to try a trick at the talent show.'),
      order('pup', 'orb', 80, 50, 'Will it rain on festival night?'),
      order('bunny', 'owl', 65, 40, 'The night post needs a new messenger.'),
    ],
  },
  {
    name: 'Fairy Hollow',
    intro: 'A pinch of dust can wake a legend.',
    orders: [
      order('hedgehog', 'dragon', 75, 45, 'A tiny fire keeper for the pottery kiln!'),
      order('raccoon', 'firefly', 80, 50, 'Help me light the path through the orchard.'),
      order('fawn', 'fairy', 85, 55, 'Will a fairy come and bless our tree?'),
    ],
  },
  {
    name: 'Starlight Festival',
    intro: 'Three last wishes before the feast.',
    orders: [
      order('fox', 'lantern', 100, 55, 'A little glow to guide everyone home.'),
      order('bear', 'starcake', 120, 60, 'A cake big enough for the whole village!'),
      order('bunny', 'wish', 150, 65, 'A place to hang our wishes for next year.'),
    ],
  },
]
export const campaignOrders = chapters.flatMap(c => c.orders)
export const chapterXP = (index: number) => chapters[index].orders.reduce((sum, o) => sum + o.xp, 0)
export const levelCount = chapters.length
