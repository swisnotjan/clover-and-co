import { byResult, pairKey } from './catalog.ts'
import type { Item, Recipe } from './catalog.ts'
// Build a dependency path using only the player's unlocked basics.
// Prefer the authored clue path. Alternate routes can bypass unavailable materials.
export function pathTo(
  g: { known: Item[]; found: string[] },
  target: Item,
  fresh = false,
  demand?: Item,
): Recipe[] | null {
  function visit(id: Item, known: Set<Item>, ancestors: Set<Item>): Recipe[] | null {
    if (known.has(id)) return []
    if (ancestors.has(id)) return null
    const path = new Set(ancestors).add(id)
    const candidates = byResult.get(id) ?? []
    for (const r of candidates) {
      if (id === target && demand && !r.pair.includes(demand)) continue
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
  if (demand) known.delete(target)
  else if (fresh) {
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
