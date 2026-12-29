// A complete save exported from the original Playwright walkthrough.
// Exercise the same storage upgrade a returning Pages player will see.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { start, observe, failures, engine, state, settle, panel, action, url, key } from './browser.mjs'
import { orders, remainingVisits, servedCount } from '../src/game.ts'
import { byPair, campaignOrders } from '../src/catalog.ts'

const legacy = JSON.parse(await readFile(new URL('./v1-festival.json', import.meta.url), 'utf8'))
const oldKey = 'clover-and-co/shop/v1'
const browser = await start()
const p = await browser.newPage({ viewport: { width: 1100, height: 730 }, reducedMotion: 'reduce' })
observe(p)
const waitIdle = () => p.locator('#veil').waitFor({ state: 'hidden' })
const customer = i => `#customers [data-index="${i}"]`
const click = selector => p.locator(selector).first().click()
async function fillOrder(i) {
  const who = customer(i)
  for (let steps = 0; steps < 10; steps++) {
    if (await p.locator(who + '.ready').count()) return
    const before = await state(p)
    await click(who)
    await panel(p, 'order')
    await click(action('item-hint'))
    await panel(p, 'hint')
    if (await p.locator(action('reveal-hint')).count()) await click(action('reveal-hint'))
    await click(action('load-recipe'))
    await waitIdle()
    const pair = (await state(p)).slots.sort().join('+')
    const result = byPair.get(pair).result
    await click('#craft')
    if (!before.known.includes(result)) {
      await panel(p, 'discovery')
      await p.keyboard.press('Escape')
      await waitIdle()
    }
    await p.waitForFunction(
      ([k, n]) => JSON.parse(localStorage.getItem(k)).crafted === n,
      [key, before.crafted + 1],
    )
  }
  assert.fail('Hints could not complete visit ' + i)
}
try {
  await p.goto(url)
  await settle(p)
  await p.evaluate(
    ([oldKey, old, key]) => {
      localStorage.setItem(oldKey, JSON.stringify(old))
      localStorage.removeItem(key)
      localStorage.removeItem(key + '/backup')
    },
    [oldKey, legacy, key],
  )
  await p.reload()
  await settle(p)
  const upgraded = await state(p)
  assert.equal(upgraded.version, 2)
  assert.equal(remainingVisits(upgraded), 30)
  assert.equal(servedCount(upgraded), 24)
  assert.equal(await p.locator('#xp').textContent(), '24 / 54')
  assert.equal(upgraded.coins, legacy.coins)
  assert.deepEqual(upgraded.owned, legacy.owned)
  assert.ok(legacy.known.every(id => upgraded.known.includes(id)))
  assert.ok(upgraded.keepsakes.includes('butter'))
  assert.ok(!upgraded.found.includes('milk+wood'))
  let earnings = 0
  const guests = new Set()
  for (let visit = 0; visit < 10; visit++) {
    for (const i of [1, 2, 0]) {
      const current = await state(p)
      const request = orders(current)[i]
      assert.equal(remainingVisits(current), 30 - guests.size)
      assert.equal(await p.locator('#xp').textContent(), 24 + guests.size + ' / 54')
      await fillOrder(i)
      await click(customer(i))
      earnings += request.coins
      guests.add(request.item)
      if (i !== 0) await p.locator(customer(i) + '.thanked').waitFor()
      else if (visit < 9) {
        const nextId = orders(await state(p))[0].item
        await p.locator(customer(0) + '[data-request="' + nextId + '"]').waitFor()
      } else await panel(p, 'ending')
      if (visit === 3 && i === 1) {
        const midVisit = await state(p)
        await p.reload()
        await settle(p)
        assert.deepEqual(await state(p), midVisit)
      }
    }
  }
  assert.equal(guests.size, 30)
  const done = await state(p)
  assert.equal(servedCount(done), campaignOrders.length)
  assert.equal(remainingVisits(done), 0)
  assert.equal(await p.locator('#xp').textContent(), 'MAX')
  assert.equal(done.coins, legacy.coins + earnings)
  assert.ok(done.endingPending)
  assert.equal(done.bonusItems.length, 3)
  await p.reload()
  await panel(p, 'ending')
  assert.match(await p.locator('.finale-panel').innerText(), /All 54 orders delivered/)
  await click('#veil ' + action('close'))
  await waitIdle()
  assert.equal((await state(p)).endingPending, false)
  assert.deepEqual(await p.evaluate(k => JSON.parse(localStorage.getItem(k)), oldKey), legacy)
  assert.deepEqual(failures, [])
  console.log('PASS', engine, 'saved v1 festival → 30 new orders → final celebration → free play')
} finally {
  await browser.close()
}
