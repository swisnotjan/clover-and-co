import {
  byPair,
  byResult,
  campaignOrders,
  category,
  chapters,
  chapterXP,
  isFull,
  isItem,
  items,
  levelCount,
  pairKey,
  recipes,
  starters,
  visitors,
} from './catalog.ts'
import type { Guest, Item, Order, Pair, Recipe, Round, Slot, Slots } from './catalog.ts'
import { originalOrders, originalResults, originalStock } from './legacy.ts'

export const decorations = [
  { id: 'meadow', name: 'Meadow', cost: 0, icon: 'daisy', swatch: '#147961' },
  { id: 'cherry', name: 'Cherry', cost: 65, icon: 'heart', swatch: '#ad2433' },
  { id: 'ocean', name: 'Bluebell', cost: 130, icon: 'shine', swatch: '#175b96' },
  { id: 'plum', name: 'Mulberry', cost: 200, icon: 'book', swatch: '#6f2e79' },
  { id: 'maple', name: 'Honey', cost: 280, icon: 'purse', swatch: '#8f4918' },
] as const
export type Decor = (typeof decorations)[number]['id']
export const displays = [
  { id: 'garden', name: 'Garden', cost: 0, left: 'flowers', right: 'potions' },
  { id: 'market', name: 'Orchard', cost: 90, left: 'basket', right: 'flowers' },
  { id: 'fireside', name: 'Hearth', cost: 150, left: 'lamp', right: 'basket' },
  { id: 'wizard', name: 'Wizard', cost: 225, left: 'potions', right: 'lamp' },
  { id: 'festival', name: 'Festival', cost: 0, left: 'wish-tree', right: 'star-cake' },
] as const
export type Display = (typeof displays)[number]['id']
export type Prop = (typeof displays)[number]['left' | 'right']
export type Style = Decor | Display
export const styles = [...decorations, ...displays]
export type TimeOfDay = 'auto' | 'day' | 'night'
export interface Preferences {
  music: number
  effects: number
  reduced: boolean
  day: TimeOfDay
}
export interface Game {
  version: 2
  round: number
  // Older saves can have items whose recipe changed and new customers from past levels.
  keepsakes: Item[]
  returning: Item[]
  known: Item[]
  found: string[]
  tried: string[]
  slots: Slots
  result: Slot
  chapter: number
  served: number[]
  coins: number
  crafted: number
  finished: boolean
  bonusRound: number
  bonusItems: Item[]
  fresh: Item[]
  owned: Style[]
  decor: Decor
  display: Display
  settings: Preferences
  endingPending: boolean
  albumComplete: boolean
}

export function startGame(reduced = false): Game {
  return {
    version: 2,
    round: 0,
    keepsakes: [],
    returning: [],
    known: [...chapters[0].rounds[0].stock],
    found: [],
    tried: [],
    slots: ['sprout', 'water'],
    result: null,
    chapter: 0,
    served: [],
    coins: 0,
    crafted: 0,
    finished: false,
    bonusRound: 0,
    bonusItems: [],
    fresh: [],
    owned: ['meadow', 'garden'],
    decor: 'meadow',
    display: 'garden',
    settings: { music: 42, effects: 70, reduced, day: 'auto' },
    endingPending: false,
    albumComplete: false,
  }
}

const requests: Record<Guest, string> = {
  bear: 'Could I take one home with me today?',
  bunny: 'I came all the way from the meadow for this!',
  fox: 'I have a little surprise planned for my sister.',
  raccoon: 'I’ve been saving my coins for this all week.',
  tabby: 'My gran told me to ask for your very best.',
  hedgehog: 'I’ve saved a special spot for this at home.',
  fawn: 'A little something to remember the festival by.',
  pup: 'I’d love one just like the picture in your book!',
}

// Each round has three customers. A unique first request is also its permanent
// identifier in the queue of additional visits for returning shopkeepers.
const rounds = new Map(chapters.flatMap(c => c.rounds.map(r => [r.orders[0].item, r] as const)))
export function activeRound(g: Game): Round | null {
  if (!g.finished) return chapters[g.chapter].rounds[g.round]
  return g.bonusItems.length ? null : (rounds.get(g.returning[0]) ?? null)
}
export function stockThrough(chapter: number, round: number) {
  return [
    ...starters.slice(0, chapter).flat(),
    ...chapters[chapter].rounds.slice(0, round + 1).flatMap(r => r.stock),
  ]
}
export function orders(g: Game): Order[] {
  const visit = activeRound(g)
  if (visit) return visit.orders
  const guests = Object.keys(visitors) as Guest[]
  return g.bonusItems.map((item, i) => {
    const guest = guests[(g.bonusRound * 3 + i) % guests.length]
    return { guest, item, coins: 60, xp: 0, note: requests[guest] }
  })
}

export function ready(g: Game, i: number) {
  const order = orders(g)[i]
  return !!order && !g.served.includes(i) && (g.finished ? g.fresh : g.known).includes(order.item)
}
const beforeLevel = (g: Game) => chapters.slice(0, g.chapter).flatMap(c => c.orders)
const xpFor = (orders: Order[]) => orders.reduce((n, o) => n + o.xp, 0)
const servedHere = (g: Game) => g.served.map(i => orders(g)[i])
export const servedCount = (g: Game) =>
  (g.finished ? campaignOrders.length + g.bonusRound * 3 : beforeLevel(g).length + g.round * 3) -
  g.returning.length * 3 +
  g.served.length
export const currentXP = (g: Game) =>
  g.finished
    ? chapterXP(g.chapter)
    : xpFor(chapters[g.chapter].orders.slice(0, g.round * 3)) + xpFor(servedHere(g))
export const totalXP = (g: Game) =>
  currentXP(g) +
  xpFor(beforeLevel(g)) -
  xpFor(g.returning.flatMap(id => rounds.get(id)!.orders)) +
  (g.finished ? xpFor(servedHere(g)) : 0)
export const remainingVisits = (g: Game) =>
  g.returning.length * 3 - (g.finished && activeRound(g) ? g.served.length : 0)

export function choose(g: Game, item: Item, index?: 0 | 1) {
  if (!g.known.includes(item)) return
  const [a, b] = g.slots
  let slot = index
  if (slot === undefined) {
    if (item === a || item === b) {
      // A repeated tap on a selected tile deselects it.
      slot = a === item ? 0 : 1
      g.slots[slot] = null
      g.result = null
      return slot
    }
    if (!a) slot = 0
    else if (!b) slot = 1
    else {
      g.slots = [null, null]
      slot = 0
    }
  }
  g.slots[slot] = item
  if (g.slots[1 - slot] === item) g.slots[1 - slot] = null
  g.result = null
  return slot
}

export function clearBoard(g: Game) {
  g.slots = [null, null]
  g.result = null
}

export function setPair(g: Game, pair: Pair) {
  if (pair[0] === pair[1] || !pair.every(id => g.known.includes(id))) return false
  g.slots = [...pair]
  g.result = null
  return true
}
export function preview(g: Game) {
  if (g.result) return g.result
  if (!isFull(g.slots)) return null
  const key = pairKey(g.slots)
  return g.found.includes(key) ? (byPair.get(key)?.result ?? null) : null
}
export function craft(g: Game) {
  if (!isFull(g.slots) || !g.slots.every(id => g.known.includes(id))) return null
  const pair: Pair = [...g.slots]
  const key = pairKey(pair)
  const recipe = byPair.get(key)
  if (!recipe) {
    if (!g.tried.includes(key)) g.tried.push(key)
    g.slots = [pair[0], null]
    g.result = null
    return { pair, success: false } as const
  }
  const item = recipe.result
  const discovery = !g.known.includes(item)
  const firstPair = !g.found.includes(key)
  if (discovery) g.known.push(item)
  if (firstPair) {
    g.found.push(key)
    if (g.keepsakes.includes(item)) g.keepsakes = g.keepsakes.filter(id => id !== item)
  }
  if (g.finished && orders(g).some(o => o.item === item) && !g.fresh.includes(item)) g.fresh.push(item)
  g.crafted++
  g.slots = [null, null]
  g.result = item
  return { pair, success: true, item, discovery, firstPair } as const
}

function bonus(g: Game) {
  g.fresh = []
  g.served = []
  if (g.returning.length) {
    g.bonusItems = []
    return
  }
  // Give undiscovered items priority, then rotate through the full recipe book.
  const craftable = items.filter(id => category(id) !== 'Basics')
  const index = (g.bonusRound * 3) % craftable.length
  const deck = craftable.slice(index).concat(craftable.slice(0, index))
  const earlier = g.bonusItems
  const choices = deck
    .filter(id => !earlier.includes(id))
    .sort((a, b) => Number(g.known.includes(a)) - Number(g.known.includes(b)))
  const blocked = new Set<Item>()
  g.bonusItems = []
  for (const id of choices) {
    // Avoid requesting an intermediate alongside a product that already
    // includes it in the suggested route, e.g. mirror and magic mirror.
    if (blocked.has(id)) continue
    const steps = plan(g, id, true)!
    if (steps.some(s => g.bonusItems.includes(s.result))) continue
    for (const s of steps) blocked.add(s.result)
    g.bonusItems.push(id)
    if (g.bonusItems.length === 3) break
  }
}

export function serve(g: Game, i: number) {
  if (!ready(g, i)) return null
  const receipt = orders(g)[i]
  g.coins += receipt.coins
  g.served.push(i)
  if (g.result === receipt.item) g.result = null
  let transition: 'round' | 'next' | 'finale' | 'reunion' | 'bonus' | null = null
  if (g.served.length === 3) {
    g.served = []
    if (g.finished) {
      clearBoard(g)
      const visit = activeRound(g)
      if (visit) g.returning.shift()
      else g.bonusRound++
      bonus(g)
      if (visit && !g.returning.length) {
        // Returning players have now seen every story order in both editions.
        g.endingPending = true
        transition = 'reunion'
      } else transition = 'bonus'
    } else if (g.round + 1 < chapters[g.chapter].rounds.length) {
      // Keep experiments on the mat between groups within a level.
      g.round++
      transition = 'round'
    } else if (g.chapter + 1 === levelCount) {
      clearBoard(g)
      g.finished = true
      g.endingPending = true
      // Show the festival gift straight away unless the player has already
      // chosen a different arrangement for their counter.
      g.owned.push('festival')
      if (g.display === 'garden') g.display = 'festival'
      bonus(g)
      transition = 'finale'
    } else {
      clearBoard(g)
      g.chapter++
      g.round = 0
      transition = 'next'
    }
    if (!g.finished) for (const id of activeRound(g)!.stock) if (!g.known.includes(id)) g.known.push(id)
  }
  return { receipt, transition }
}

export function buy(g: Game, id: Style) {
  const style = styles.find(it => it.id === id)
  if (!style || (id === 'festival' && !g.finished)) return false
  if (!g.owned.includes(id)) {
    if (style.cost > g.coins) return false
    g.coins -= style.cost
    g.owned.push(id)
  }
  if ('swatch' in style) g.decor = style.id
  else g.display = style.id
  return true
}

// Build a dependency path using only the player's unlocked basics.
// Prefer the authored clue path. Alternate routes can bypass unavailable materials.
export function plan(g: Game, target: Item, fresh = false): Recipe[] | null {
  function visit(id: Item, known: Set<Item>, ancestors: Set<Item>): Recipe[] | null {
    if (known.has(id)) return []
    if (ancestors.has(id)) return null
    const path = new Set(ancestors).add(id)
    const candidates = byResult.get(id) ?? []
    for (const r of candidates) {
      const have = new Set(known)
      const route: Recipe[] = []
      for (const part of r.pair) {
        const steps = visit(part, have, path)
        if (!steps) break
        for (const step of steps) {
          have.add(step.result)
          route.push(step)
        }
      }
      if (r.pair.every(it => have.has(it))) return [...route, r]
    }
    return null
  }
  const known = new Set(g.known)
  if (fresh) {
    // Serve a fresh copy using a recipe the player has already discovered, even
    // if their first solution differed from the storybook path.
    const logged = byResult
      .get(target)
      ?.find(r => g.found.includes(pairKey(r.pair)) && r.pair.every(id => known.has(id)))
    if (logged) return [logged]
    known.delete(target)
  }
  return visit(target, known, new Set())
}

export function suggestion(g: Game) {
  const pending = orders(g).filter((_, i) => !g.served.includes(i) && !ready(g, i))
  if (isFull(g.slots)) {
    const pair = pairKey(g.slots)
    const possible = pending.find(o => plan(g, o.item, g.finished)?.some(r => pairKey(r.pair) === pair))
    if (possible) return possible.item
  }
  const pinned = g.result || g.slots[0] || g.slots[1]
  if (pinned) {
    const target = pending.find(o => plan(g, o.item, g.finished)?.[0]?.pair.includes(pinned))
    if (target) return target.item
  }
  return pending[0]?.item ?? null
}

export function newUse(g: Game, item: Item) {
  const options = recipes.filter(
    r =>
      r.pair.includes(item) && r.pair.every(i => g.known.includes(i)) && !g.found.includes(pairKey(r.pair)),
  )
  const wanted = orders(g)
    .filter((_, i) => !ready(g, i) && !g.served.includes(i))
    .map(o => o.item)
  return (
    options.find(r => wanted.includes(r.result)) ??
    options.find(r => !g.known.includes(r.result)) ??
    options[0]
  )
}

export function nextSecret(g: Game, target?: Item) {
  const available = (target ? byResult.get(target)! : recipes).filter(
    r => r.pair.every(i => g.known.includes(i)) && !g.found.includes(pairKey(r.pair)),
  )
  return available.find(r => !g.known.includes(r.result)) ?? available[0]
}

// A delivery can arrive partway through a level. Compute the earliest visit
// that can produce each item, including shortcuts and the day's new tools.
function firstVisit() {
  const available = new Map<Item, { level: number; round: number }>()
  const have = new Set<Item>()
  for (const [chapter, c] of chapters.entries())
    for (const [round, visit] of c.rounds.entries()) {
      for (const id of visit.stock) have.add(id)
      let size = -1
      while (size !== have.size) {
        size = have.size
        for (const r of recipes) if (r.pair.every(id => have.has(id))) have.add(r.result)
      }
      for (const id of have) if (!available.has(id)) available.set(id, { level: chapter + 1, round })
    }
  return available
}
const visits = firstVisit()
export const availableAt = new Map(Array.from(visits, ([id, visit]) => [id, visit.level]))
export function unlockNote(g: Game, id: Item) {
  const first = visits.get(id)!
  if (g.known.includes(id)) return ''
  // Some migrated players have a star from before it became a festival supply.
  if ((g.keepsakes.length || (g.chapter < 7 && g.known.includes('star'))) && plan(g, id)) return ''
  if (first.level > g.chapter + 1) return 'Lv. ' + first.level
  if (first.level === g.chapter + 1 && first.round > g.round) return 'Group ' + (first.round + 1)
  return ''
}

function integer(v: unknown, min: number, max = 1e9): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max
}

type Legacy = Omit<Game, 'version' | 'round' | 'keepsakes' | 'returning'> & { version: 1 }

const isOriginalRound = (visit: Round, chapter: number) =>
  visit.orders.every((o, i) => o.item === originalOrders[chapter][i])

function earlierRounds(g: Game) {
  return chapters
    .slice(0, g.chapter + 1)
    .flatMap((c, i) => c.rounds.filter((_, j) => i < g.chapter || g.finished || j < g.round))
}
const isExtra = (r: Round) => !originalOrders.some((_, i) => isOriginalRound(r, i))
function legitimateMiss(k: string, known: Item[]) {
  if (typeof k !== 'string') return false
  const [a, b, ...rest] = k.split('+')
  return !rest.length && isItem(a) && isItem(b) && a < b && known.includes(a) && known.includes(b)
}

// Verify the old journal on its own terms before applying the new rules. Credit
// past sales, keep inventory, and retire only the pairs whose outcome changed.
// Omitted visits will be playable after the festival with their original notes.
function migrate(old: Legacy): Game | null {
  const supplies = originalStock.slice(0, old.chapter + 1).flat()
  const owned = new Set(old.known)
  const results = new Set<Item>(supplies)
  if (
    !supplies.every(id => owned.has(id)) ||
    owned.size !== old.known.length ||
    old.crafted < old.found.length ||
    new Set(old.found).size !== old.found.length ||
    new Set(old.tried).size !== old.tried.length
  )
    return null
  for (const key of old.found) {
    const id = originalResults.get(key)
    if (!id || !owned.has(id) || !key.split('+').every(it => owned.has(it as Item))) return null
    results.add(id)
  }
  if (
    !old.known.every(id => results.has(id)) ||
    !old.tried.every(k => legitimateMiss(k, old.known) && !originalResults.has(k))
  )
    return null
  if (typeof old.albumComplete !== 'boolean' || (old.albumComplete && owned.size !== 64)) return null
  const round = chapters[old.chapter].rounds.findIndex(r => isOriginalRound(r, old.chapter))
  if (round < 0) return null
  const found = old.found.filter(k => byPair.get(k)?.result === originalResults.get(k))
  const logged = new Set(found.map(k => byPair.get(k)!.result))
  const g: Game = {
    ...old,
    version: 2,
    round,
    known: [...new Set([...old.known, ...stockThrough(old.chapter, round)])],
    found,
    tried: old.tried.filter(k => !byPair.has(k)),
    keepsakes: old.known.filter(id => category(id) !== 'Basics' && !logged.has(id)),
    returning: [],
    albumComplete: false,
  }
  // Stars now arrive in the festival parade. A requested star that wasn't yet made
  // becomes moon water, while a prepared or served star remains credited.
  if (g.result === 'star' && !g.slots.some(Boolean)) {
    g.result = null
    g.slots = ['star', null]
  }
  if (g.finished) {
    const oldGoods = new Set(originalResults.values())
    if (
      g.bonusItems.length !== 3 ||
      new Set(g.bonusItems).size !== 3 ||
      !g.bonusItems.every(id => oldGoods.has(id))
    )
      return null
    if (!g.owned.includes('festival')) g.owned = [...g.owned, 'festival']
    if (!g.fresh.includes('star')) g.bonusItems = g.bonusItems.map(id => (id === 'star' ? 'moonwater' : id))
  }
  g.returning = earlierRounds(g)
    .filter(isExtra)
    .map(r => r.orders[0].item)
  if (g.finished && !g.served.length && !g.fresh.length && g.returning.length) g.bonusItems = []
  return g
}

// Explicit field validation keeps a broken or hand-edited save from wedging the shop.
export function restore(raw: unknown): Game | null {
  if (!raw || typeof raw !== 'object') return null
  const source = raw as Game | Legacy
  if (
    (source.version !== 1 && source.version !== 2) ||
    !integer(source.chapter, 0, levelCount - 1) ||
    ![
      source.known,
      source.found,
      source.tried,
      source.slots,
      source.served,
      source.bonusItems,
      source.fresh,
      source.owned,
    ].every(Array.isArray)
  )
    return null
  const g = source.version === 1 ? migrate(source) : source
  if (
    !g ||
    !integer(g.round, 0, chapters[g.chapter].rounds.length - 1) ||
    (g.finished && g.round !== chapters[g.chapter].rounds.length - 1) ||
    !integer(g.coins, 0) ||
    !integer(g.crafted, 0) ||
    !integer(g.bonusRound, 0) ||
    typeof g.finished !== 'boolean' ||
    (g.finished && g.chapter !== levelCount - 1)
  )
    return null
  if (
    !Array.isArray(g.keepsakes) ||
    !Array.isArray(g.returning) ||
    new Set(g.returning).size !== g.returning.length ||
    new Set(g.keepsakes).size !== g.keepsakes.length
  )
    return null
  const earlier = earlierRounds(g)
  const extras = earlier.filter(isExtra).map(r => r.orders[0].item)
  if (!g.returning.every(id => extras.includes(id))) return null
  const unlocked = stockThrough(g.chapter, g.round)
  // A star used to be discoverable as soon as the moon appeared.
  if (g.chapter >= 5 && g.known.includes('star') && !unlocked.includes('star')) unlocked.push('star')
  if (
    !g.known.every(id => isItem(id) && (category(id) !== 'Basics' || unlocked.includes(id))) ||
    !unlocked.every(id => g.known.includes(id)) ||
    new Set(g.known).size !== g.known.length
  )
    return null
  if (g.slots.length !== 2 || ![...g.slots, g.result].every(id => id === null || g.known.includes(id)))
    return null
  if (
    !g.found.every(k => {
      const r = byPair.get(k)
      return r && [r.result, ...r.pair].every(id => g.known.includes(id))
    }) ||
    !g.tried.every(k => !byPair.has(k) && legitimateMiss(k, g.known)) ||
    new Set(g.tried).size !== g.tried.length
  )
    return null
  if (
    g.served.length >= 3 ||
    new Set(g.served).size !== g.served.length ||
    !g.served.every(i => integer(i, 0, 2))
  )
    return null
  if (g.finished) {
    if (g.bonusItems.length) {
      if (
        g.bonusItems.length !== 3 ||
        new Set(g.bonusItems).size !== 3 ||
        !g.bonusItems.every(
          i => isItem(i) && (category(i) !== 'Basics' || (i === 'star' && g.fresh.includes(i))),
        )
      )
        return null
    } else if (!g.returning.length) return null
    if (
      !g.fresh.every(i => g.known.includes(i) && orders(g).some(o => o.item === i)) ||
      new Set(g.fresh).size !== g.fresh.length
    )
      return null
  }
  if (
    !g.owned.every(id => styles.some(style => style.id === id)) ||
    !g.owned.includes(g.decor) ||
    !g.owned.includes(g.display) ||
    !decorations.some(row => row.id === g.decor) ||
    !displays.some(row => row.id === g.display)
  )
    return null
  if (
    !g.settings ||
    !integer(g.settings.music, 0, 100) ||
    !integer(g.settings.effects, 0, 100) ||
    typeof g.settings.reduced !== 'boolean' ||
    !['auto', 'day', 'night'].includes(g.settings.day)
  )
    return null
  if (typeof g.albumComplete !== 'boolean' || typeof g.endingPending !== 'boolean') return null
  if (!g.finished && (g.bonusItems.length || g.bonusRound || g.fresh.length || g.endingPending)) return null
  if (g.albumComplete && g.known.length !== items.length) return null
  if (g.result && (g.slots.some(Boolean) || category(g.result) === 'Basics')) return null
  if (g.slots[0] && g.slots[0] === g.slots[1]) return null
  if (g.crafted < g.found.length || new Set(g.found).size !== g.found.length) return null
  const logged = new Set(g.found.map(k => byPair.get(k)!.result))
  if (g.keepsakes.length) {
    const retired = new Set<Item>()
    for (const [key, id] of originalResults) {
      if (byPair.get(key)?.result !== id && key.split('+').every(part => g.known.includes(part as Item)))
        retired.add(id)
    }
    if (
      !g.keepsakes.every(
        id => retired.has(id) && g.known.includes(id) && !logged.has(id) && category(id) !== 'Basics',
      )
    )
      return null
  }
  if (
    g.crafted < g.found.length + g.keepsakes.length ||
    g.known.some(id => category(id) !== 'Basics' && !logged.has(id) && !g.keepsakes.includes(id))
  )
    return null
  for (const r of earlier) {
    if (!g.returning.includes(r.orders[0].item) && r.orders.some(o => !g.known.includes(o.item))) return null
  }
  if (g.served.some(i => !(g.finished ? g.fresh : g.known).includes(orders(g)[i].item))) return null
  if (new Set(g.owned).size !== g.owned.length || !g.owned.includes('meadow') || !g.owned.includes('garden'))
    return null
  if (!g.finished && g.owned.includes('festival')) return null
  if (g.finished && !g.owned.includes('festival')) return null
  return g
}
