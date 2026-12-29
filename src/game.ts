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
import type { Guest, Item, Order, Pair, Recipe, Slot, Slots } from './catalog.ts'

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
  version: 1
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
    version: 1,
    known: [...starters[0]],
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

export function orders(g: Game): Order[] {
  if (!g.finished) return chapters[g.chapter].orders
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
export const servedCount = (g: Game) =>
  (g.finished ? campaignOrders.length + g.bonusRound * 3 : g.chapter * 3) + g.served.length
export const currentXP = (g: Game) =>
  g.finished ? chapterXP(g.chapter) : g.served.reduce((n, i) => n + chapters[g.chapter].orders[i].xp, 0)
export const totalXP = (g: Game) =>
  currentXP(g) + chapters.slice(0, g.chapter).reduce((n, _, i) => n + chapterXP(i), 0)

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
  if (firstPair) g.found.push(key)
  if (g.finished && g.bonusItems.includes(item) && !g.fresh.includes(item)) g.fresh.push(item)
  g.crafted++
  g.slots = [null, null]
  g.result = item
  return { pair, success: true, item, discovery, firstPair } as const
}

function bonus(g: Game) {
  // Give undiscovered items priority, then rotate through the full recipe book.
  const craftable = items.filter(id => category(id) !== 'Basics')
  const index = (g.bonusRound * 3) % craftable.length
  const deck = craftable.slice(index).concat(craftable.slice(0, index))
  const earlier = g.bonusItems
  g.bonusItems = deck
    .filter(id => !earlier.includes(id))
    .sort((a, b) => Number(g.known.includes(a)) - Number(g.known.includes(b)))
    .slice(0, 3)
  g.fresh = []
  g.served = []
}

export function serve(g: Game, i: number) {
  if (!ready(g, i)) return null
  const receipt = orders(g)[i]
  g.coins += receipt.coins
  g.served.push(i)
  if (g.result === receipt.item) g.result = null
  let transition: 'next' | 'finale' | 'bonus' | null = null
  if (g.served.length === 3) {
    clearBoard(g)
    g.served = []
    if (g.finished) {
      g.bonusRound++
      bonus(g)
      transition = 'bonus'
    } else if (g.chapter + 1 === levelCount) {
      g.finished = true
      g.endingPending = true
      // Show the festival gift straight away unless the player has already
      // chosen a different arrangement for their counter.
      g.owned.push('festival')
      if (g.display === 'garden') g.display = 'festival'
      bonus(g)
      transition = 'finale'
    } else {
      g.chapter++
      for (const id of starters[g.chapter]) if (!g.known.includes(id)) g.known.push(id)
      transition = 'next'
    }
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

export function nextSecret(g: Game, target?: Item) {
  const available = (target ? byResult.get(target)! : recipes).filter(
    r => r.pair.every(i => g.known.includes(i)) && !g.found.includes(pairKey(r.pair)),
  )
  return available.find(r => !g.known.includes(r.result)) ?? available[0]
}

export function earliestLevels() {
  const result = new Map<Item, number>()
  const g = startGame()
  for (let i = 0; i < levelCount; i++) {
    g.known = starters.slice(0, i + 1).flat()
    for (const item of items) if (!result.has(item) && plan(g, item)) result.set(item, i + 1)
  }
  return result
}
export const availableAt = earliestLevels()

function integer(v: unknown, min: number, max = 1e9): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max
}

// Explicit field validation keeps a broken or hand-edited save from wedging the shop.
export function restore(raw: unknown): Game | null {
  if (!raw || typeof raw !== 'object') return null
  const g = raw as Game
  if (
    g.version !== 1 ||
    !integer(g.chapter, 0, levelCount - 1) ||
    !integer(g.coins, 0) ||
    !integer(g.crafted, 0) ||
    !integer(g.bonusRound, 0) ||
    typeof g.finished !== 'boolean' ||
    (g.finished && g.chapter !== levelCount - 1)
  )
    return null
  if (![g.known, g.found, g.tried, g.slots, g.served, g.bonusItems, g.fresh, g.owned].every(Array.isArray))
    return null
  const unlocked = starters.slice(0, g.chapter + 1).flat()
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
    !g.tried.every(k => {
      if (typeof k !== 'string' || byPair.has(k)) return false
      const [a, b, ...rest] = k.split('+')
      return !rest.length && isItem(a) && isItem(b) && a < b && g.known.includes(a) && g.known.includes(b)
    }) ||
    new Set(g.tried).size !== g.tried.length
  )
    return null
  if (
    g.served.length >= 3 ||
    new Set(g.served).size !== g.served.length ||
    !g.served.every(i => integer(i, 0, 2))
  )
    return null
  if (
    g.finished &&
    (g.bonusItems.length !== 3 ||
      !g.bonusItems.every(i => isItem(i) && category(i) !== 'Basics') ||
      new Set(g.bonusItems).size !== 3 ||
      !g.fresh.every(i => g.bonusItems.includes(i) && g.known.includes(i)))
  )
    return null
  if (new Set(g.fresh).size !== g.fresh.length) return null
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
  if (g.known.some(id => category(id) !== 'Basics' && !logged.has(id))) return null
  const servedBefore = chapters.slice(0, g.finished ? levelCount : g.chapter).flatMap(c => c.orders)
  if (servedBefore.some(o => !g.known.includes(o.item))) return null
  if (g.served.some(i => !(g.finished ? g.fresh : g.known).includes(orders(g)[i].item))) return null
  if (new Set(g.owned).size !== g.owned.length || !g.owned.includes('meadow') || !g.owned.includes('garden'))
    return null
  if (!g.finished && g.owned.includes('festival')) return null
  // Older version-one saves from before the festival display keep their progress.
  if (g.finished && !g.owned.includes('festival')) return { ...g, owned: [...g.owned, 'festival'] }
  return g
}
