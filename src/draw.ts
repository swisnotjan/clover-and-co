import { options, classic, filled } from './season.ts'
import { pairKey, starters } from './catalog.ts'
import type { Item } from './catalog.ts'
import { pathTo } from './path.ts'

export function trace(deck: number[]) {
  const known: Item[] = [],
    found: string[] = [],
    goals = new Set<Item>(),
    used = new Set<Item>()
  let prefilled = 0,
    special = 0,
    longest = 0
  const steps: number[] = []
  for (const [i, n] of deck.entries()) {
    const r = options[i][n]
    known.push(...r.stock)
    const start = found.length
    for (const o of r.orders) {
      goals.add(o.item)
      if (o.needs) special++
      if (filled(known, found, o)) prefilled++
      const path = pathTo({ known, found }, o.item, false, o.needs)
      if (!path) throw Error('Unreachable request: ' + o.item)
      longest = Math.max(longest, path.length)
      for (const s of path) {
        if (!known.includes(s.result)) known.push(s.result)
        const key = pairKey(s.pair)
        if (!found.includes(key)) found.push(key)
        used.add(s.pair[0])
        used.add(s.pair[1])
      }
    }
    steps.push(found.length - start)
  }
  return { goals, used, pairs: new Set(found), prefilled, special, longest, steps }
}

const newCount = <T>(a: Set<T>, b: Set<T>) => {
  let n = 0
  for (const x of a) if (!b.has(x)) n++
  return n
}

// The draw happens once at the start of a run. Saves contain the actual
// selections, so refreshes, imports and picking customers in any order are safe.
export function candidate(prev: number[], random: () => number) {
  const seen = new Set<Item>(),
    deck: number[] = []
  for (const [i, pack] of options.entries()) {
    const last = pack[prev[i]]
    const candidates = pack
      .map((r, j) => ({ r, j }))
      .filter(
        ({ r, j }) =>
          prev[i] !== j &&
          !r.orders.some(o => seen.has(o.item)) &&
          (i !== 0 || r.orders.some((o, t) => last.orders[t].item !== o.item)),
      )
    if (!candidates.length) return null
    const { r, j } = candidates[Math.floor(random() * candidates.length)]
    deck.push(j)
    r.orders.forEach(o => seen.add(o.item))
  }
  return deck
}

// Measure the actual hint path through the existing crafting graph. Keep the
// stock schedule, favour new goals and crafts, and bound the work at startup.
export function newSeason(prev = classic, random = Math.random) {
  const last = trace(prev)
  let best: number[] | null = null,
    score = -Infinity
  for (let iteration = 0; iteration < 96; iteration++) {
    const deck = candidate(prev, random)
    if (!deck) continue
    const t = trace(deck)
    if (
      t.prefilled ||
      t.pairs.size < 81 ||
      t.pairs.size > 92 ||
      t.special > 13 ||
      t.special < 7 ||
      t.longest > 5 ||
      !starters.every(stock => stock.every(it => t.used.has(it)))
    )
      continue
    const targets = newCount(t.goals, last.goals)
    const crafts = newCount(t.pairs, last.pairs)
    const rank = targets * 1.6 + crafts - Math.abs(t.pairs.size - 87) * 0.45 - Math.abs(t.special - 11) * 0.4
    if (rank > score) {
      best = deck
      score = rank
    }
    if (targets >= 13 && crafts >= 19) return deck
  }
  // Even an unavailable or pathological random source must leave the shop playable.
  if (best) return best
  return prev[0] === 0 ? [5, 1, 4, 1, 2, 4, 5, 2, 1, 3, 4, 3, 4, 3, 1, 6, 1, 7] : classic.slice()
}
