import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { classic, options, resolveRound, validDeck } from '../src/season.ts'
import { trace, newSeason } from '../src/draw.ts'
import { items, chapters, category, recipes, byResult, campaignOrders, pairKey } from '../src/catalog.ts'
import {
  startSeason as startGame,
  craft,
  plan,
  ready,
  orders,
  serve,
  setPair,
  restore,
  totalXP,
  servedCount,
  stockThrough,
  activeRound,
  nextSecret,
} from '../src/game.ts'
import { pathTo } from '../src/path.ts'
import { startGame as old } from '../src/game.ts'
let rng = 352911
const random = () => {
  rng = (rng * 1664525 + 1013904223) >>> 0
  return rng / 4294967296
}
const diff = (a, b) => Array.from(a).filter(k => !b.has(k)).length
const counts = {},
  freq = options.map(pack => pack.map(() => 0))
function record(k, n) {
  ;(counts[k] ??= []).push(n)
}
const allBasic = items.filter(id => category(id) === 'Basics')
const six = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
]
const expected = { coins: 1640, xp: 1355 }
function legal(g) {
  const c = structuredClone(g)
  assert.deepEqual(restore(c), g)
}
function perform(g, r) {
  assert.ok(setPair(g, r.pair))
  const res = craft(g)
  assert.ok(res.success)
  assert.equal(res.item, r.result)
}
function complete(g, i, save = false) {
  const o = orders(g)[i]
  const required = plan(g, o.item, g.finished)
  assert(required, o.item)
  for (const r of required) {
    perform(g, r)
    if (save) legal(g)
  }
  assert.ok(ready(g, i), JSON.stringify(o))
  assert.ok(serve(g, i))
  if (save) legal(g)
}
// Every possible authored order is reachable with the precise stock of that visit.
const keys = new Set()
let nd = 0
for (const [i, group] of options.entries()) {
  const chapter = chapters.findIndex(c => c.rounds.includes(chapters.flatMap(x => x.rounds)[i]))
  const round = chapters[chapter].rounds.indexOf(chapters.flatMap(x => x.rounds)[i])
  const stock = stockThrough(chapter, round)
  const variations = new Set()
  for (const r of group) {
    const code = r.orders.map(o => [o.item, o.needs || ''].join('/')).join('-')
    assert(!variations.has(code), 'duplicate ' + code)
    variations.add(code)
    assert(new Set(r.orders.map(o => o.guest)).size === 3)
    assert(r.orders.filter(o => o.needs).length <= 1)
    for (const [j, o] of r.orders.entries()) {
      const available = byResult
        .get(o.item)
        .filter(s => s.pair.every(id => pathTo({ known: stock, found: [] }, id)))
      const route = pathTo({ known: stock, found: [] }, o.item, false, o.needs)
      assert(route?.length > 0, 'unreachable ' + o.item)
      assert.equal(route.at(-1).result, o.item)
      assert.equal(o.coins, group[0].orders[j].coins)
      assert.equal(o.xp, group[0].orders[j].xp)
      if (o.needs) {
        assert(route.at(-1).pair.includes(o.needs))
        assert(
          available.some(r => !r.pair.includes(o.needs)),
          'no alternative ' + o.item + ' ' + o.needs,
        )
        nd++
      }
      keys.add(o.item)
    }
  }
}
console.log(
  'Available targets',
  keys.size,
  'variants',
  options.flat().length,
  'orders with explicit ingredient',
  nd,
)
let last = classic,
  from = trace(classic),
  fallback = 0
const base = trace(classic)
const unique = new Set()
const size = Number(process.argv[2] ?? 1000)
console.time('trials')
for (let i = 0; i < size; i++) {
  const next = newSeason(last, random)
  assert(validDeck(next))
  const t = trace(next)
  if (!next.some(n => n)) fallback++

  unique.add(next.join('.'))
  next.forEach((v, s) => freq[s][v]++)
  record('goals', diff(t.goals, from.goals))
  record('vsOriginal', diff(t.goals, base.goals))
  record('changedPairs', diff(t.pairs, from.pairs))
  record('pairs', t.pairs.size)
  record('prefilled', t.prefilled)
  record('pinned', t.special)
  record('usedBasics', allBasic.filter(id => t.used.has(id)).length)
  record('longest', t.longest)
  record('identical', last.filter((v, j) => v === next[j]).length)
  record('shortest', Math.min(...t.steps))
  assert.equal(t.goals.size, 54)
  assert.equal(t.prefilled, 0)
  assert(allBasic.every(id => t.used.has(id)))
  assert(t.special >= 7 && t.special <= 13)
  assert(t.pairs.size >= 81 && t.pairs.size <= 92)
  assert(t.longest <= 5)
  assert(last.every((v, j) => v !== next[j]))
  assert(options[0][next[0]].orders.some((o, j) => o.item !== options[0][last[0]].orders[j].item))
  if (i < 36) {
    const g = startGame(true)
    g.season = next.slice()
    for (let group = 0; group < 18; group++) {
      const before = structuredClone(g)
      const offered = activeRound(g)
      assert.strictEqual(offered, options[group][next[group]])
      assert(
        orders(g).every((o, z) => !ready(g, z)),
        'already at arrival ' +
          orders(g)
            .map(o => o.item)
            .join(' '),
      )
      for (const perm of six) {
        const copy = structuredClone(before)
        for (const z of perm) {
          // Crafting the shovel can also fill the axe order in the same visit.
          complete(copy, z, i < 2)
        }
        assert.equal(servedCount(copy), 3 * (group + 1))
        legal(copy)
      }
      for (const z of six[i % 6]) complete(g, z, i < 3)
    }
    assert(g.finished)
    assert.deepEqual({ coins: g.coins, xp: totalXP(g) }, expected)
    assert.equal(g.known.length, g.found.length + 27)
    assert.deepEqual(new Set(g.found), t.pairs)
    for (let k = 0; k < 6; k++) complete(g, k % 3)
    legal(g)
    if (i < 6) {
      let nextRecipe = nextSecret(g)
      while (nextRecipe) {
        perform(g, nextRecipe)
        nextRecipe = nextSecret(g)
      }
      assert.equal(g.found.length, recipes.length)
      assert.equal(g.known.length, items.length)
      legal(g)
    }
  }
  last = next
  from = t
}
console.timeEnd('trials')
const stats = {}
for (const [k, v] of Object.entries(counts))
  stats[k] = {
    min: Math.min(...v),
    mean: +(v.reduce((a, b) => a + b) / size).toFixed(2),
    max: Math.max(...v),
  }
console.log(stats)
console.log(
  'fallback',
  fallback,
  'unique',
  unique.size,
  'of',
  size,
  'never used',
  freq.flatMap((a, i) => a.flatMap((n, j) => (n === 0 ? [i + '.' + j] : []))),
)
assert.equal(fallback, 0)
assert.equal(unique.size, size)
assert.deepEqual(restore(old(true)), old(true))
const g = startGame(true)
for (const value of [false, true, 'hi', 0, null, [], [1, 2], Array(18).fill(4000), Array(18).fill(-1)])
  assert.equal(restore({ ...g, season: value }), null)
assert.equal(restore({ ...g, season: classic.map((n, i) => (i === 0 ? 2 : i === 5 ? 3 : 0)) }), null)
const mismatched = startGame(true)
mismatched.season = classic.slice()
mismatched.season[0] = 4
perform(mismatched, { pair: ['soil', 'water'], result: 'clay' })
perform(mismatched, { pair: ['clay', 'fire'], result: 'brick' })
assert(!ready(mismatched, 2))
assert.equal(serve(mismatched, 2), null)
assert(!restore({ ...mismatched, served: [2] }))
assert.equal(pairKey(plan(mismatched, 'brick')[0].pair), 'clay+sun')
complete(mismatched, 2, true)
assert(restore(JSON.parse(readFileSync('tests/v1-festival.json', 'utf8'))))

console.log(
  'PASS all authored variants, permutations, saves, finale, all 186 recipes, old saves and wrong ingredients',
)
