import { test } from 'node:test'
import assert from 'node:assert/strict'
import { byPair, campaignOrders, chapters, items, pairKey, recipes } from '../src/catalog.ts'
import type { Item, Pair } from '../src/catalog.ts'
import { originalOrders, originalResults, originalStock } from '../src/legacy.ts'
import {
  restore,
  orders,
  ready,
  craft,
  setPair,
  plan,
  serve,
  servedCount,
  totalXP,
  remainingVisits,
  startGame,
  nextSecret,
} from '../src/game.ts'
import type { Game } from '../src/game.ts'

function oldShop(chapter: number, served: number[] = [], finished = false) {
  const known = new Set(originalStock.slice(0, chapter + 1).flat())
  const found = new Set<string>()
  let count = -1
  while (count !== known.size) {
    count = known.size
    for (const [key, item] of originalResults) {
      if (!key.split('+').every(it => known.has(it as Item))) continue
      found.add(key)
      known.add(item)
    }
  }
  return {
    version: 1,
    chapter,
    served,
    slots: ['sprout', 'water'],
    result: null,
    known: [...known],
    found: [...found],
    tried: ['bread+fire', 'fire+water'],
    crafted: found.size + 8,
    coins: 432,
    finished,
    fresh: [] as Item[],
    bonusItems: finished ? ['flour', 'herb', 'bread'] : ([] as Item[]),
    bonusRound: 0,
    owned: ['garden', 'meadow', 'cherry', 'market', ...(finished ? ['festival'] : [])],
    decor: 'cherry',
    display: 'market',
    settings: { music: 65, effects: 44, reduced: true, day: 'night' },
    albumComplete: known.size === 64,
    endingPending: false,
  }
}

function deliver(g: Game, i: number) {
  const order = orders(g)[i]
  const before = servedCount(g),
    xp = totalXP(g)
  if (!ready(g, i))
    for (const r of plan(g, order.item, g.finished)!) {
      assert.ok(setPair(g, r.pair))
      assert.ok(craft(g)?.success)
      assert.deepEqual(restore(structuredClone(g)), g)
    }
  assert.ok(serve(g, i))
  assert.equal(servedCount(g), before + 1)
  assert.equal(totalXP(g), xp + order.xp)
  assert.deepEqual(restore(structuredClone(g)), g)
}
function finish(g: Game) {
  let limit = 60
  while (!g.finished || g.returning.length) {
    assert.ok(limit-- > 0)
    const i = [1, 0, 2].find(i => !g.served.includes(i))!
    deliver(g, i)
  }
  assert.ok(g.endingPending, 'Guests celebrate the last story order')
  assert.equal(g.bonusItems.length, 3)
  assert.equal(servedCount(g), campaignOrders.length + 3 * g.bonusRound)
  assert.equal(
    totalXP(g),
    campaignOrders.reduce((n, o) => n + o.xp, 0),
  )
}

test('all eight legacy chapters resume on the same customers, then catch up without lost sales', () => {
  for (let level = 0; level < 8; level++)
    for (const served of [[], [0], [1], [2], [1, 0], [1, 2], [0, 2]]) {
      const legacy = oldShop(level, served)
      const g = restore(structuredClone(legacy))
      assert.ok(g)
      assert.equal(g.chapter, level)
      assert.deepEqual(
        orders(g).map(o => o.item),
        originalOrders[level],
      )
      assert.equal(servedCount(g), level * 3 + served.length)
      assert.equal(g.coins, legacy.coins)
      assert.equal(g.crafted, legacy.crafted)
      assert.deepEqual(g.owned, legacy.owned)
      assert.deepEqual(g.settings, legacy.settings)
      assert.equal(g.display, legacy.display)
      assert.ok(legacy.known.every(id => g.known.includes(id)))
      assert.ok(!g.tried.includes('bread+fire') && g.tried.includes('fire+water'))
      assert.ok(!g.found.includes('milk+planks'))
      assert.deepEqual(restore(structuredClone(g)), g)
      if (served.length === 1 && served[0] === 1) finish(g)
    }
})

test('an old full collection keeps every item and the festival, with 30 added requests', () => {
  const old = oldShop(7, [], true)
  old.owned = old.owned.filter(it => it !== 'festival')
  assert.equal(old.known.length, 64)
  assert.equal(old.found.length, 120)
  const g = restore(old)!
  assert.ok(g.finished && g.owned.includes('festival'))
  assert.equal(g.albumComplete, false)
  assert.equal(remainingVisits(g), 30)
  assert.equal(servedCount(g), 24)
  assert.deepEqual(
    orders(g).map(o => o.item),
    ['lemonade', 'jamtoast', 'lemontea'],
  )
  assert.ok(g.keepsakes.includes('butter'))
  assert.ok(g.known.includes('butter'))
  assert.ok(!g.found.includes(pairKey(['milk', 'wood'])))
  finish(g)
  for (let secret = nextSecret(g); secret; secret = nextSecret(g)) {
    assert.ok(setPair(g, secret.pair))
    assert.ok(craft(g)?.success)
  }
  assert.equal(g.keepsakes.length, 0)
  assert.equal(g.known.length, items.length)
  assert.equal(g.found.length, recipes.length)
  assert.deepEqual(restore(g), g)
})

test('v1 in-progress rotating orders and prepared goods survive the update', () => {
  for (const star of ['absent', 'made', 'served', 'waiting']) {
    const old = oldShop(7, [0], true)
    old.bonusRound = 5
    old.fresh = ['flour']
    if (star !== 'absent') old.bonusItems[2] = 'star'
    if (star === 'made' || star === 'served') old.fresh.push('star')
    if (star === 'served') old.served.push(2)
    const g = restore(old)!
    assert.equal(orders(g)[2].item, star === 'waiting' ? 'moonwater' : old.bonusItems[2])
    assert.equal(remainingVisits(g), 30)
    assert.equal(servedCount(g), 24 + 15 + old.served.length)
    assert.deepEqual(g.fresh, old.fresh)
    finish(g)
  }
})

test('old saves are validated before any retired journal entries are filtered', () => {
  const complete = oldShop(7, [], true)
  for (const bonusItems of [
    ['bread', 'bread', 'flour'],
    ['jam', 'flour', 'milk'],
    ['jam', 'flour', 'lime'],
  ])
    assert.equal(restore({ ...complete, bonusItems }), null)
  const legacy = oldShop(4)
  for (const diff of [
    { known: [] },
    { found: [...legacy.found, 'fake'] },
    { tried: ['a+b'] },
    { crafted: 1 },
    { albumComplete: true },
    { served: [3] },
    { chapter: 25 },
  ]) {
    assert.equal(restore({ ...legacy, ...diff }), null)
  }
  const g = startGame()
  for (const diff of [
    { round: -1 },
    { round: 1 },
    { keepsakes: ['dragon'] },
    { returning: ['lantern'] },
    { returning: ['broom'] },
    { returning: [{}, true] },
  ])
    assert.equal(restore({ ...g, ...diff }), null)
})

test('every group provides three distinct goals, and every new supply has a purpose', () => {
  assert.equal(chapters.length, 8)
  assert.equal(campaignOrders.length, 54)
  assert.equal(new Set(campaignOrders.map(o => o.item)).size, 54)
  const g = startGame()
  const ingredients = new Set<Item>()
  for (const c of chapters)
    for (const r of c.rounds) {
      assert.equal(new Set(r.orders.map(o => o.guest)).size, 3)
      for (const [i, ticket] of r.orders.entries()) {
        assert.equal(ready(g, i), false, ticket.item)
        for (const s of plan(g, ticket.item)!) {
          for (const part of s.pair) ingredients.add(part)
        }
        deliver(g, i)
      }
    }
  assert.equal(g.crafted, 88)
  assert.equal(g.known.length, 115)
  assert.equal(recipes.length, 186)
  for (const c of chapters)
    for (const r of c.rounds) for (const id of r.stock) assert.ok(ingredients.has(id), id)
})

test('the workshop, dairy and meadow follow their ingredients in either order', () => {
  for (const pair of [
    ['milk', 'wood'],
    ['planks', 'milk'],
    ['iron', 'soil'],
    ['cheese', 'wood'],
    ['berry', 'egg'],
    ['egg', 'herb'],
    ['glass', 'planks'],
    ['sand', 'sun'],
    ['owl', 'fire'],
    ['fire', 'hen'],
    ['dust', 'chick'],
    ['chick', 'fire'],
  ] as Pair[]) {
    assert.ok(!byPair.has(pairKey(pair)), pair.join(' + '))
  }
  for (const [a, b, id] of [
    ['churn', 'cream', 'butter'],
    ['lemon', 'milk', 'cheese'],
    ['water', 'sprout', 'herb'],
    ['sun', 'herb', 'sunflower'],
    ['oven', 'batter', 'cake'],
    ['iron', 'handle', 'shovel'],
    ['hive', 'sunflower', 'bee'],
    ['egg', 'nest', 'chick'],
    ['fire', 'feather', 'phoenix'],
    ['comb', 'fire', 'wax'],
    ['wax', 'yarn', 'candle'],
    ['glass', 'candle', 'lantern'],
  ] as [Item, Item, Item][]) {
    assert.equal(byPair.get(pairKey([b, a]))?.result, id)
  }
})
