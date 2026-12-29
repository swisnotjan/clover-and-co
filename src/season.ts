import { byResult, chapters, pairKey } from './catalog.ts'
import type { Item, Order, Round } from './catalog.ts'

// Only the request and its dialogue change. The customer, earnings and stock
// belong to the story beat. Null keeps the original letter from that guest.
type Card = Pick<Order, 'item' | 'note' | 'needs'>
type Line = [Card | null, Card | null, Card | null]
const ask = (item: Item, note: string, needs?: Item): Card => ({ item, note, needs })
const x = null
const pick = (...options: Line[]) => [[x, x, x] as Line, ...options]
const toast = ask('toast', 'I love the crunch of toast on my morning walk.')
const applePie = ask('applepie', 'Could you tuck a few crisp apples into a pastry crust?')
const oven = ask('oven', 'My bakery needs its very first brick oven.')
const nest = ask('nest', 'I found a pair of sparrows looking for a home.')
const tea = ask('tea', 'Something warm from the herb garden, please.')
const sunny = ask('brick', 'Can you dry these bricks in the sun?', 'sun')
const coals = ask('bread', 'I miss the taste of bread baked over a fire.', 'fire')
const jam = ask('jam', 'A little jar of jam to share at the picnic!')
const berryTea = ask('fruittea', 'A few fresh berries in the tea, please.', 'berry')
const bouquet = ask('bouquet', 'Some flowers for the lemonade stand would be lovely.')
const mirror = ask('mirror', 'I need a mirror to try on my new hat.')
const vase = ask('vase', 'Could you find a vase for the market flowers?')
const nails = ask('nails', 'A handful of nails to put up my stall, please.')
const sapling = ask('planter', 'A little sprout for the windowsill, please.', 'sprout')
const birdCrate = ask('birdhouse', 'Could you turn a crate into a little home for birds?', 'crate')
const birdBoards = ask('birdhouse', 'My birds need a little house made of planks.', 'planks')
const honeyTea = ask('honeytea', 'A warm cup of tea with a spoonful of honey, please.')
const feather = ask('feather', 'A soft feather for my scrapbook, please.')
const honeycomb = ask('comb', 'A whole piece of honeycomb, just as it comes from the hive.')
const iced = ask('icedtea', 'A tall glass of tea with ice for my walk home.')
const mice = ask('mouse', 'Who left those tiny teeth marks on my cheese?')
const toy = ask('cattoy', 'Do you have something for my kitten to chase?')
const birthday = ask('birthday', 'One more candle for our birthday party!')
const pendant = ask('pendant', 'A purple gem to wear on a cord, please.')
const magicMirror = ask('mirrorball', 'A mirror that shows more than my own reflection!')
const skyBroom = ask('flyingbroom', 'A broom that could fly me over the treetops, please.')
const skyLantern = ask('skylight', 'A paper lantern lifted by a candle, please.', 'candle')
const dragonEgg = ask('dragonegg', 'One little scaly egg for the warmest nest in town.')
const treasure = ask('treasure', 'A treasure chest for our festival treasure hunt!')
const scepter = ask('scepter', 'Something fit for a royal procession, with a golden tip.')
const wishTag = ask('tag', 'A little tag for a very big wish.')

// Each line is a hand-written variation of a group. At most one pinned
// ingredient, always from an existing, currently reachable two-item recipe.
const packs: Line[][] = [
  pick(
    [toast, x, tea],
    [applePie, x, nest],
    [coals, x, oven],
    [applePie, x, sunny],
    [toast, x, sunny],
    [x, x, tea],
  ),
  pick(
    [jam, x, berryTea],
    [ask('pie', 'I like my pie with a layer of jam inside.', 'jam'), x, x],
    [x, x, ask('fruittea', 'Stir a spoonful of jam into the tea, please.', 'jam')],
    [x, x, berryTea],
  ),
  pick(
    [ask('lemonade', 'Could you put these lemons through the press?', 'press'), x, bouquet],
    [x, ask('jamtoast', 'Spread the jam straight on fresh bread, please.', 'bread'), x],
    [x, x, bouquet],
    [ask('lemonade', 'Fresh water and a splash of lemon, please.', 'water'), x, x],
  ),
  pick(
    [x, ask('handle', 'The old spade is fine. All I need is a new handle.'), mirror],
    [x, x, mirror],
    [x, ask('planks', 'I promised to bring boards for the first stall.'), x],
    [x, x, ask('glass', 'A sheet of clear glass for our little shop window.')],
  ),
  pick(
    [x, vase, x],
    [nails, sapling, x],
    [nails, vase, x],
    [x, sapling, x],
    [x, ask('pot', 'Just an empty clay pot. I have seeds at home!'), x],
  ),
  pick([x, x, birdCrate], [x, x, birdBoards], [x, x, nest], [x, vase, x]),
  pick(
    [x, honeyTea, x],
    [x, honeycomb, ask('cake', 'A berry cake for Hazel’s birthday, please.', 'berry')],
    [x, ask('honey', 'Please press the honey from a piece of honeycomb.', 'comb'), x],
    [x, honeyTea, ask('cake', 'A fresh cake straight from the oven, please.', 'oven')],
    [x, ask('honey', 'Can your bees visit the sunflowers for this honey?', 'sunflower'), x],
  ),
  pick(
    [x, feather, x],
    [x, x, honeyTea],
    [x, x, ask('wax', 'Beeswax for the breakfast candles, please.')],
    [x, feather, honeyTea],
  ),
  pick(
    [iced, ask('popsicle', 'Could you freeze some lemonade on a stick?', 'lemonade'), x],
    [x, ask('icedtea', 'Ice in my berry tea would be lovely.', 'fruittea'), x],
    [ask('shake', 'Fresh berries in my milkshake, please.', 'berry'), iced, x],
    [x, ask('popsicle', 'Could you freeze apple juice for me?', 'juice'), x],
    [x, ask('icedtea', 'Please chill a cup of lemon tea for me.', 'lemontea'), x],
  ),
  pick(
    [ask('icecream', 'A scoop made with fresh cream, please.', 'cream'), x, mice],
    [x, ask('butter', 'A little fresh butter from the churn for Gran.'), toy],
    [x, ask('cookie', 'I love buttery cookies made from flour.', 'flour'), mice],
    [x, x, ask('kitten', 'My little mouse is looking for a playmate.', 'mouse')],
    [x, x, ask('kitten', 'A tiny friend to chase my ball of yarn!', 'yarn')],
    [ask('icecream', 'Make mine with milk, please.', 'milk'), x, toy],
  ),
  pick(
    [birthday, ask('sundae', 'A drizzle of honey over the ice cream, please.', 'honey'), x],
    [x, x, ask('cheesecake', 'A frosted cake with a cheese filling, please.', 'cake')],
    [x, ask('sundae', 'Top my sundae with fresh berries, please.', 'berry'), birthday],
    [birthday, x, x],
    [ask('sandwich', 'Could you melt some cheese over toast?', 'toast'), x, birthday],
  ),
  pick(
    [x, pendant, ask('owl', 'Maybe a moonlit birdhouse will attract an owl?', 'birdhouse')],
    [x, magicMirror, x],
    [x, ask('orb', 'Can you enchant the crystal with your wand?', 'wand'), skyBroom],
    [x, pendant, skyBroom],
    [x, x, ask('owl', 'I heard a hoot up in that tree.', 'tree')],
  ),
  pick(
    [ask('letter', 'Could you write to Gran with a quill?', 'quill'), skyBroom, x],
    [x, ask('potion', 'Try steeping herbs in moon water.', 'moonwater'), x],
    [x, x, skyLantern],
    [ask('letter', 'Please write my letter in fresh ink.', 'ink'), x, magicMirror],
    [x, ask('potion', 'Could you cast a spell on my herbal tea?', 'tea'), x],
  ),
  pick(
    [dragonEgg, x, ask('fairy', 'I heard there’s a fairy inside a mushroom.', 'mushroom')],
    [ask('dragon', 'Could you hatch my dragon in a warm nest?', 'nest'), x, x],
    [ask('dragon', 'Will those blue flames wake the dragon?', 'spellfire'), x, x],
    [dragonEgg, x, x],
    [x, x, ask('fairy', 'Could a shower of magic wake a sunflower fairy?', 'sunflower')],
  ),
  pick(
    [x, ask('glowcap', 'Can a firefly share its light with a mushroom?', 'firefly'), scepter],
    [ask('phoenix', 'My dragon found a feather. Can it bring the firebird back?', 'dragon'), x, treasure],
    [x, x, scepter],
    [x, x, ask('treasure', 'Could you fill a treasure chest with gold?', 'gold')],
    [ask('phoenix', 'A feather and a little ordinary fire should do it.', 'fire'), x, x],
  ),
  pick(
    [x, ask('garland', 'Please weave a bouquet into my garland.', 'bouquet'), x],
    [x, x, ask('present', 'I want to wrap a cat toy for my little cousin.', 'cattoy')],
    [x, x, ask('present', 'Could you wrap a treasure chest for the gift exchange?', 'treasure')],
    [x, ask('garland', 'A garland woven from fresh sunflowers, please.', 'sunflower'), x],
    [x, x, ask('present', 'A cookie wrapped with a bow will make a perfect gift.', 'cookie')],
    [ask('invitation', 'Please tie a ribbon around my letter.', 'letter'), x, x],
  ),
  pick(
    [x, wishTag, x],
    [x, scepter, ask('lights', 'Little glowing fireflies along a ribbon, please.', 'firefly')],
    [x, x, ask('lights', 'Would you string real stars along the ribbon?', 'star')],
    [x, skyLantern, x],
    [x, treasure, x],
  ),
  pick(
    [ask('lantern', 'Could you make a lantern lit by a firefly?', 'firefly'), x, x],
    [ask('lantern', 'I saved some seed oil for the lantern.', 'oil'), x, x],
    [ask('lantern', 'Could you catch a little star inside the lantern?', 'star'), x, x],
    [x, ask('starcake', 'A star on a cheesecake would be perfect.', 'cheesecake'), x],
    [x, x, ask('wish', 'Can a fairy bless the village tree?', 'fairy')],
    [x, x, ask('wish', 'Let’s hang a wish tag on the branches.', 'tag')],
    [x, x, ask('wish', 'A tree strung with star lights for everyone’s wishes!', 'lights')],
    [ask('lantern', 'Could you put a candle in my lantern?', 'candle'), x, x],
  ),
]
export const original = chapters.flatMap(c => c.rounds)
export const options: Round[][] = original.map((r, i) =>
  packs[i].map(line => ({
    ...r,
    orders: r.orders.map((o, j) => (line[j] ? { ...o, ...line[j] } : o)) as Round['orders'],
  })),
)
export const classic = original.map(() => 0)
export const resolveRound = (base: Round, deck?: number[]) => {
  if (!deck) return base
  const index = original.indexOf(base)
  return options[index][deck[index]]
}
export const filled = (known: Item[], found: string[], o: Order) => {
  const needs = o.needs
  if (!known.includes(o.item)) return false
  return !needs || byResult.get(o.item)!.some(r => r.pair.includes(needs) && found.includes(pairKey(r.pair)))
}
export const validDeck = (d: unknown): d is number[] => {
  if (!Array.isArray(d) || d.length !== original.length) return false
  const seen = new Set<Item>()
  for (const [i, n] of d.entries()) {
    if (!Number.isInteger(n) || !options[i][n]) return false
    for (const o of options[i][n].orders) {
      if (seen.has(o.item)) return false
      seen.add(o.item)
    }
  }
  return true
}
