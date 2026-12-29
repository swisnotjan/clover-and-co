import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  byPair,
  items,
  recipes,
  chapters,
  starters,
  chapterXP,
  pairKey,
  category,
  campaignOrders,
} from '../src/catalog.ts'
import type { Item } from '../src/catalog.ts'
import {
  startGame,
  craft,
  plan,
  serve,
  ready,
  restore,
  setPair,
  servedCount,
  currentXP,
  totalXP,
  orders,
  styles,
  buy,
  preview,
  choose,
  availableAt,
  activeRound,
  unlockNote,
  nextSecret,
} from '../src/game.ts'
import type { Game } from '../src/game.ts'

function roundTrip(g: Game) {
  const recovered = restore(JSON.parse(JSON.stringify(g)))
  assert.deepEqual(recovered, g)
  return recovered
}

function complete(g: Game, id: Item) {
  const steps = plan(g, id, g.finished)
  assert.ok(steps, id + ' must be reachable')
  for (const step of steps) {
    assert.ok(setPair(g, step.pair))
    const result = craft(g)
    assert.ok(result?.success)
    assert.equal(result.item, step.result)
    roundTrip(g)
  }
  assert.ok(g.known.includes(id))
}

test('every unordered pair has one result, every inventory item has a path', () => {
  assert.equal(availableAt.size, items.length)
  assert.equal(byPair.size, recipes.length)
  assert.equal(starters.flat().length, items.filter(i => category(i) === 'Basics').length)
  for (const {
    pair: [a, b],
    result,
  } of recipes) {
    assert.notEqual(a, b)
    assert.equal(byPair.get(pairKey([b, a]))?.result, result)
    assert.ok(!starters.flat().includes(result))
  }
  // Also verify reachability independently of the in-game route helper.
  const have = new Set<Item>()
  for (const [i, c] of chapters.entries()) {
    starters[i].forEach(id => have.add(id))
    let previous = -1
    while (previous !== have.size) {
      previous = have.size
      recipes.filter(r => r.pair.every(id => have.has(id))).forEach(r => have.add(r.result))
    }
    for (const o of c.orders) assert.ok(have.has(o.item), o.item)
    for (const id of have) assert.ok(availableAt.get(id)! <= i + 1)
  }
  assert.equal(have.size, items.length)
})

test('tutorial, failed mixes, reuse, alternative pair and duplicate reward safeguards', () => {
  const g = startGame()
  assert.equal(preview(g), null)
  assert.equal(craft(g)?.item, 'herb')
  choose(g, 'herb')
  choose(g, 'sun')
  assert.equal(craft(g)?.item, 'sunflower')
  assert.ok(ready(g, 1))
  assert.equal(serve(g, 1)?.receipt.coins, 20)
  assert.equal(serve(g, 1), null)
  assert.equal(serve(g, 0), null)
  assert.equal(g.coins, 20)
  assert.equal(setPair(g, ['dust', 'berry']), false)
  assert.equal(setPair(g, ['water', 'water']), false)
  setPair(g, ['sun', 'herb'])
  assert.equal(preview(g), 'sunflower')
  assert.equal(craft(g)?.discovery, false)
  setPair(g, ['sprout', 'sun'])
  assert.equal(craft(g)?.firstPair, true)
  const n = g.known.length
  setPair(g, ['fire', 'water'])
  assert.equal(craft(g)?.success, false)
  assert.deepEqual(g.slots, ['fire', null])
  assert.equal(g.known.length, n)
  assert.equal(g.coins, 20)
  assert.equal(g.tried.length, 1)
  roundTrip(g)
})

test('the story can be played from a blank save in any customer order, even after spending coins', () => {
  for (const sequence of [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ]) {
    const g = startGame()
    let xp = 0
    for (const [i, c] of chapters.entries()) {
      assert.equal(g.chapter, i)
      assert.equal(currentXP(g), 0)
      for (const [j, round] of c.rounds.entries())
        for (const slot of sequence) {
          assert.equal(g.round, j)
          assert.deepEqual(activeRound(g), round)
          complete(g, round.orders[slot].item)
          assert.ok(ready(g, slot))
          const receipt = serve(g, slot)
          assert.ok(receipt)
          xp += receipt.receipt.xp
          assert.equal(totalXP(g), xp)
          for (const style of styles) buy(g, style.id)
          assert.ok(g.coins >= 0)
          roundTrip(g)
        }
    }
    assert.equal(g.finished, true)
    assert.equal(g.endingPending, true)
    assert.equal(servedCount(g), campaignOrders.length)
    assert.equal(currentXP(g), chapterXP(chapters.length - 1))
    assert.equal(g.owned.length, styles.length)
    for (let i = 0; i < 4; i++) {
      const orderList = orders(g)
      assert.equal(orderList.length, 3)
      for (const slot of sequence) {
        assert.ok(!ready(g, slot))
        complete(g, orderList[slot].item)
        assert.ok(ready(g, slot))
        serve(g, slot)
        roundTrip(g)
      }
    }
    assert.equal(servedCount(g), campaignOrders.length + 12)
    for (let count = 0; count < recipes.length; count++) {
      const secret = nextSecret(g)
      if (!secret) break
      setPair(g, secret.pair)
      craft(g)
    }
    assert.equal(g.known.length, items.length)
    assert.equal(g.found.length, recipes.length)
    roundTrip(g)
  }
})

test('malformed saves, invalid coordinates and unaffordable purchases are rejected', () => {
  const g = startGame()
  assert.equal(buy(g, 'maple'), false)
  assert.equal(buy(g, 'festival'), false)
  assert.equal(serve(g, -1), null)
  assert.equal(serve(g, 99), null)
  for (const raw of [
    null,
    undefined,
    [],
    true,
    {},
    'x',
    { ...g, chapter: -1 },
    { ...g, known: [] },
    { ...g, slots: ['dragon', null] },
    { ...g, coins: -3 },
    { ...g, version: 99 },
    { ...g, round: 99 },
    { ...g, finished: true },
    { ...g, served: [0, 0] },
    { ...g, found: ['???'] },
  ])
    assert.equal(restore(raw), null)
})

test('each clue has a unique pair, and every hidden trail stays playable at its level', () => {
  const g = startGame()
  assert.equal(new Set(recipes.map(r => r.clue)).size, recipes.length)
  for (const [chapter, section] of chapters.entries()) {
    assert.equal(g.chapter, chapter)
    for (const batch of section.rounds) {
      while (true) {
        const secret = nextSecret(g)
        if (!secret) break
        assert.equal(nextSecret(g, secret.result), secret)
        assert.ok(setPair(g, secret.pair))
        const mix = craft(g)
        assert.equal(mix?.success, true)
        assert.ok(mix?.firstPair)
        roundTrip(g)
      }
      for (const id of items) {
        assert.equal(g.known.includes(id), !unlockNote(g, id), id)
        if (batch === section.rounds.at(-1))
          assert.equal(g.known.includes(id), availableAt.get(id)! <= chapter + 1, id)
      }
      for (const [i, o] of batch.orders.entries()) {
        assert.equal(ready(g, i), true, o.item)
        assert.ok(serve(g, i))
      }
      roundTrip(g)
    }
  }
  assert.equal(g.known.length, 128)
  assert.equal(g.found.length, recipes.length)
  assert.equal(nextSecret(g), undefined)
  assert.equal(g.finished, true)
})

test('fresh-order hints respect the player’s own solution', () => {
  const g = startGame()
  setPair(g, ['sprout', 'sun'])
  craft(g)
  const route = plan(g, 'sunflower', true)
  assert.deepEqual(
    route?.map(r => r.pair),
    [['sprout', 'sun']],
  )
  assert.deepEqual(plan(g, 'sunflower'), [])
  assert.equal(plan(g, 'dragon'), null)
})

test('inconsistent progress does not survive restore', () => {
  const g = startGame()
  const wrong = [
    { slots: ['sprout', 'sprout'] },
    { result: 'sprout' },
    { bonusRound: 2 },
    { bonusItems: ['bread'] },
    { fresh: ['bread'] },
    { endingPending: true },
    { albumComplete: true },
    { served: [2] },
    { tried: ['a+b'] },
    { tried: ['sprout+water'] },
    { tried: ['fire+water', 'fire+water'] },
    { owned: ['garden', 'meadow', 'garden'] },
    { display: 'wizard' },
    { decor: 'garden' },
    { chapter: 1, known: [...g.known, 'berry'] },
    { known: [...g.known, 'dragon'] },
    { known: [...g.known, 'herb'], crafted: 2, found: ['sprout+water', 'sprout+water'] },
    { settings: { ...g.settings, music: 300 } },
    { settings: { ...g.settings, day: 'sundown' } },
  ]
  for (const fragment of wrong) assert.equal(restore({ ...g, ...fragment }), null, JSON.stringify(fragment))
})

test('finishing unlocks a display and respects the current decor', () => {
  const g = startGame()
  for (const chapter of chapters) {
    for (const batch of chapter.rounds)
      for (const [i, o] of batch.orders.entries()) {
        complete(g, o.item)
        serve(g, i)
        if (!g.finished) {
          assert.equal(buy(g, 'festival'), false)
          if (g.coins >= 90 && !g.owned.includes('market')) assert.ok(buy(g, 'market'))
        }
      }
  }
  assert.ok(g.owned.includes('festival'))
  assert.equal(g.display, 'market')
  const old = structuredClone(g)
  old.owned = old.owned.filter(item => item !== 'festival')
  assert.equal(restore(old), null)
  const coins = g.coins
  assert.ok(buy(g, 'festival'))
  assert.equal(g.display, 'festival')
  assert.equal(g.coins, coins)
  roundTrip(g)
})

test('the full set of possible experiments remains reversible and fits the save limit', () => {
  const g = startGame()
  for (const chapter of chapters)
    for (const _round of chapter.rounds) {
      for (let next = nextSecret(g); next; next = nextSecret(g)) {
        setPair(g, next.pair)
        assert.ok(craft(g)?.success)
      }
      for (const i of [1, 2, 0]) serve(g, i)
    }
  const coins = g.coins
  for (const a of items) {
    for (const b of items) {
      if (a === b) continue
      assert.ok(setPair(g, [a, b]))
      const result = craft(g)
      const valid = byPair.has(pairKey([a, b]))
      assert.equal(result?.success, valid)
      if (valid) assert.equal(result?.firstPair, false)
      else assert.deepEqual(g.slots, [a, null])
    }
  }
  assert.equal(g.coins, coins)
  assert.equal(g.known.length, items.length)
  assert.equal(g.tried.length + g.found.length, (items.length * (items.length - 1)) / 2)
  assert.ok(JSON.stringify(g).length < 512000)
  roundTrip(g)
})
