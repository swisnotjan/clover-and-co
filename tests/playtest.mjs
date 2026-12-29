// Real browser walkthrough using only user actions. No fixtures or in-page state overrides.
import {
  start,
  engine as browserName,
  observe,
  failures,
  url,
  state as readState,
  action as act,
  tile,
} from './browser.mjs'
import { resolveRound } from '../src/season.ts'
import { campaignOrders, chapters } from '../src/catalog.ts'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const mobile = process.argv.includes('--phone')
const live = process.argv.includes('--motion')
const which = browserName + (mobile ? '-phone' : '-desk') + (live ? '-motion' : '')
const dest = '.work/' + which
await mkdir(dest, { recursive: true })
const browser = await start()
const page = await browser.newPage({
  viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  hasTouch: mobile,
  reducedMotion: live ? 'no-preference' : 'reduce',
})
observe(page)
const began = Date.now()
const state = () => readState(page)
const snap = async key => {
  await page.evaluate(async () => {
    await Promise.all([...document.images].map(img => img.decode().catch(() => {})))
  })
  await page.waitForTimeout(live ? 360 : 40)
  await page.screenshot({ path: dest + '/' + key + '.png' })
}
const customer = i => '#customers [data-index="' + i + '"]'
const click = async selector => {
  const button = page.locator(selector).first()
  if (mobile) await button.tap()
  else await button.click()
}
const modal = name => page.locator('#veil[data-panel="' + name + '"]').waitFor()
const idle = async () => {
  await page.locator('#veil').waitFor({ state: 'hidden' })
}
const continueButton = async () => {
  await click('#veil ' + act('close'))
  await idle()
}
const drag = async (a, b) => {
  const at = await page.locator(a).boundingBox(),
    bt = await page.locator(b).boundingBox()
  assert.ok(at && bt, a + ' → ' + b)
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2)
  await page.mouse.down()
  await page.mouse.move(bt.x + bt.width / 2, bt.y + bt.height / 2, { steps: 10 })
  await page.mouse.up()
}
const discover = async expected => {
  await modal('discovery')
  const g = await state()
  if (expected) assert.equal(g.result, expected)
  const name = g.result
  if (['herb', 'honey', 'orb', 'starcake', 'wish'].includes(name)) await snap('new-' + name)
  // The card is self-dismissing. Tap the icon in its current position instead of
  // waiting for an idle animation to stop, and never retry over the game board.
  const card = page.locator('#veil[data-panel="discovery"] .hero-icon')
  if (await card.isVisible()) {
    const rect = await card.boundingBox()
    if (rect && (await card.isVisible())) {
      const x = rect.x + rect.width / 2,
        y = rect.y + rect.height / 2
      if (mobile) await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
    }
  }
  await idle()
  return name
}
const doCraft = async item => {
  await click('#craft')
  await discover(item)
}
const served = async (i, levelEnd = false) => {
  if (levelEnd) await page.locator('#veil').waitFor()
  else {
    await page.locator(customer(i) + '.thanked').waitFor()
    await page.waitForTimeout(live ? 600 : 10)
  }
}
const cards = []
async function useHints(i) {
  const c = customer(i)
  for (let n = 0; n < 10; n++) {
    if (await page.locator(c + '.ready').count()) return
    const stateBefore = await state()
    const before = stateBefore.known.length
    await click(c)
    await modal('order')
    await click(act('item-hint'))
    await modal('hint')
    if (await page.locator(act('reveal-hint')).count()) await click(act('reveal-hint'))
    await click(act('load-recipe'))
    await idle()
    assert.ok((await state()).slots.every(Boolean))
    await click('#craft')
    await page.waitForFunction(
      n => JSON.parse(localStorage.getItem('clover-and-co/shop/v2')).found.length > n,
      stateBefore.found.length,
    )
    if ((await state()).known.length > before) await discover()
    else await idle()
    const after = await state()
    assert.equal(after.found.length, stateBefore.found.length + 1)
  }
  throw new Error('Hints did not lead to an order')
}
try {
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  await snap('opening')
  assert.deepEqual((await state()).slots, ['sprout', 'water'])
  assert.equal(await page.locator('.customer').count(), 3)
  await click('#clear')
  if (!mobile) {
    await drag(tile('sprout'), '#slot-0')
    await drag(tile('water'), '#slot-1')
  } else {
    await click(tile('sprout'))
    await click(tile('water'))
  }
  assert.deepEqual((await state()).slots, ['sprout', 'water'])
  await doCraft('herb')
  await click(tile('sun'))
  await doCraft('sunflower')
  if (!mobile) await drag('#result', customer(1))
  else await click('#craft')
  await served(1)
  assert.equal((await state()).coins, 20)
  await snap('first-sale')
  await useHints(0)
  await click(customer(0))
  await served(0)
  assert.equal((await state()).coins, 50)
  await useHints(2)
  await click(customer(2))
  await served(2, true)
  await modal('levelup')
  await snap('second-level')
  await continueButton()
  for (let ch = 1; ch < 8; ch++) {
    await snap('chapter-' + (ch + 1))
    const initial = await state()
    assert.equal(initial.chapter, ch)
    assert.equal(await page.locator('#shop.night').count(), Number(ch >= 5))
    assert.equal(initial.served.length, 0)
    if (ch === 1 || ch === 5) {
      await page.reload()
      assert.deepEqual(await state(), initial)
    }
    const deliveries = []
    for (const [j, round] of chapters[ch].rounds.entries()) {
      if (j > 0) await snap('chapter-' + (ch + 1) + '-' + (j + 1))
      assert.equal((await state()).round, j)
      const names = await page
        .locator('#customers .customer')
        .evaluateAll(nodes => nodes.map(el => el.dataset.request))
      assert.deepEqual(
        names,
        resolveRound(round, initial.season).orders.map(o => o.item),
      )
      deliveries.push(...names)
      for (const [k, i] of [2, 0, 1].entries()) {
        await useHints(i)
        assert.ok((await state()).known.includes(names[i]))
        await click(customer(i))
        if (k === 2 && j + 1 < chapters[ch].rounds.length) {
          await page
            .locator(
              '.customer[data-index="0"][data-request="' +
                resolveRound(chapters[ch].rounds[j + 1], initial.season).orders[0].item +
                '"]',
            )
            .waitFor()
          assert.equal((await state()).served.length, 0)
          if (ch === 2 && j === 0) {
            const visit = await state()
            await page.reload()
            assert.deepEqual(await state(), visit)
          }
        } else await served(i, k === 2)
      }
    }
    const g = await state()
    cards.push({
      completed: ch + 1,
      orders: deliveries,
      coins: g.coins,
      items: g.known.length,
      mixes: g.crafted,
    })
    console.log(which, JSON.stringify(cards.at(-1)))
    if (ch < 7) {
      await modal('levelup')
      if (ch === 4 || ch === 6) await snap('level-' + (ch + 2))
      await continueButton()
    } else {
      await modal('ending')
      await snap('ending')
      assert.ok(g.finished && g.endingPending)
      assert.ok(g.owned.includes('festival'))
      assert.equal(g.display, 'festival')
      assert.equal(
        g.coins,
        campaignOrders.reduce((sum, o) => sum + o.coins, 0),
      )
      assert.ok(g.known.length >= 81 && g.known.length <= 128)
      assert.equal(
        cards.reduce((n, x) => n + x.orders.length, 3),
        54,
      )
      await page.reload()
      await modal('ending')
      await continueButton()
      await idle()
      assert.equal((await state()).endingPending, false)
      await snap('after-hours')
      await click('#level')
      await modal('progress')
      await click(act('ending'))
      await modal('ending')
      await continueButton()
    }
  }
  await click('#journal')
  await modal('collection')
  await snap('collection')
  await click('#veil .x')
  await click('#coins')
  await modal('boutique')
  const balance = (await state()).coins
  await click('[data-style=cherry]')
  await click('[data-style=wizard]')
  assert.equal((await state()).coins, balance - 65 - 225)
  await click('#veil .x')
  await snap('new-colors')
  await page.reload()
  const restored = await state()
  assert.equal(restored.decor, 'cherry')
  assert.equal(restored.display, 'wizard')
  assert.equal(restored.bonusItems.length, 3)
  await click('#level')
  await modal('progress')
  await snap('progress')
  await click('#veil .x')
  assert.deepEqual(failures, [])
  await writeFile(
    dest + '/report.json',
    JSON.stringify({ cards, restored, seconds: (Date.now() - began) / 1000, failures }, null, 2),
  )
  console.log('PASS', which, (Date.now() - began) / 1000, 's')
} catch (e) {
  console.error(e, failures)
  console.log(
    await page.evaluate(() => ({
      dialog: document.querySelector('#veil').dataset.panel,
      body: document.body.innerText,
      game: localStorage.getItem('clover-and-co/shop/v2'),
    })),
  )
  await snap('failure')
  process.exitCode = 1
} finally {
  await browser.close()
}
