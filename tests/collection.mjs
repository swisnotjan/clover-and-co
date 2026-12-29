// Start from a legal story clear, then use the game's ordinary import and collection UI.
import assert from 'node:assert/strict'
import {
  start,
  engine,
  output,
  failures,
  url,
  observe,
  close,
  panel,
  state,
  grab,
  upload,
  settle,
  action,
} from './browser.mjs'
import { startGame, plan, serve, craft, setPair, restore } from '../src/game.ts'
import { chapters, items, recipes, pairKey } from '../src/catalog.ts'

const save = startGame(true)
for (const c of chapters) {
  for (const round of c.rounds)
    for (const [i, o] of round.orders.entries()) {
      for (const step of plan(save, o.item)) {
        setPair(save, step.pair)
        assert.ok(craft(save).success)
      }
      assert.ok(serve(save, i))
    }
}
save.endingPending = false
assert.ok(save.finished && restore(save))
const browser = await start()
const p = await browser.newPage({
  reducedMotion: 'reduce',
  viewport: { width: 390, height: 844 },
  hasTouch: true,
})
const click = selector => p.locator(selector).first().tap()
const act = name => click(action(name))
observe(p)
try {
  await p.goto(url)
  await settle(p)
  await click('#settings')
  await upload(p, save)
  let current = await state(p)
  assert.deepEqual(current, save)
  console.log('Story clear', current.known.length, 'items,', current.found.length, 'recipes')
  for (let n = current.found.length; n < recipes.length; n++) {
    await click('#journal')
    await panel(p, 'collection')
    await act('secret')
    await panel(p, 'hint')
    await act('reveal-hint')
    await act('load-recipe')
    const key = pairKey((await state(p)).slots)
    assert.ok(!current.found.includes(key), key)
    const result = recipes.find(r => pairKey(r.pair) === key).result
    const fresh = !current.known.includes(result)
    await click('#craft')
    if (fresh) {
      await panel(p, 'discovery')
      await click('.reveal-card')
      if (current.known.length === items.length - 1) {
        await panel(p, 'complete')
        await grab(p, 'full-collection')
        await close(p)
      }
    }
    current = await state(p)
    assert.equal(current.found.length, n + 1)
    assert.ok(current.known.includes(result))
    if ((n + 1) % 20 === 0) console.log(engine, current.found.length, 'recipes found.')
  }
  await panel(p, 'mastery')
  await grab(p, 'mastery')
  await close(p)
  assert.equal(current.known.length, items.length)
  assert.equal(current.found.length, recipes.length)
  assert.ok(current.albumComplete)
  assert.ok(restore(current))
  await p.reload()
  await settle(p)
  assert.deepEqual(await state(p), current)
  await click('#journal')
  await grab(p, 'journal-100')
  await act('secret')
  await panel(p, 'mastery')
  await close(p)
  await click('#journal')
  await act('album')
  await panel(p, 'complete')
  await close(p)
  // Deliver the newly made bonus items, then replay an already known recipe for a fresh order.
  for (let i = 0; i < 3; i++) await click('#customers [data-index="' + i + '"].ready')
  const after = await state(p)
  assert.equal(after.bonusRound, 1)
  assert.equal(after.coins, current.coins + 180)
  await click('#customers [data-index="1"]')
  await act('item-hint')
  await panel(p, 'hint')
  await act('load-recipe')
  await click('#craft')
  await click('#craft')
  assert.equal((await state(p)).coins, current.coins + 240)
  await click('#level')
  await panel(p, 'progress')
  await grab(p, 'progress-58')
  await close(p)
  await click('#coins')
  for (const style of ['cherry', 'ocean', 'plum', 'maple', 'market', 'fireside', 'wizard']) {
    await click('[data-style="' + style + '"]')
    await close(p)
    await grab(p, 'style-' + style)
    await click('#coins')
  }
  await click('[data-style=festival]')
  assert.equal((await state(p)).owned.length, 10)
  assert.equal((await state(p)).display, 'festival')
  assert.ok(await p.locator('#journal.master').count())
  assert.deepEqual(failures, [])
  console.log(
    'PASS',
    engine,
    'all items, recipes, rewards, four deliveries after the finale, all decorations',
  )
} catch (error) {
  console.error(error, failures, await p.locator('#veil').getAttribute('data-panel'))
  await p.screenshot({ path: output + '/completion-issue.png' })
  process.exitCode = 1
} finally {
  await browser.close()
}
