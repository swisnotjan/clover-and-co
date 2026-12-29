import assert from 'node:assert/strict'
import {
  start,
  engine,
  failures,
  output,
  url,
  observe,
  panel,
  close,
  state,
  settle,
  upload,
  tile,
} from './browser.mjs'
import { chapters } from '../src/catalog.ts'
import { startGame, craft, plan, setPair, serve, buy } from '../src/game.ts'

const browser = await start()
const p = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  hasTouch: true,
  reducedMotion: 'no-preference',
})
observe(p)
const on = selector => p.locator(selector).first()
const left = '.prop.left',
  right = '.prop.right'
const press = async (selector, touch = false) => {
  const target = on(selector)
  const box = await target.boundingBox()
  assert.ok(box)
  const x = Math.max(0, box.x),
    y = Math.max(0, box.y)
  const w = Math.min(p.viewportSize().width, box.x + box.width) - x
  const h = Math.min(p.viewportSize().height, box.y + box.height) - y
  const at = [x + w * 0.5, y + h * 0.56]
  // Use the exposed part of the drawing, including on narrow, clipped monitors.
  if (touch) await p.touchscreen.tap(...at)
  else await p.mouse.click(...at)
}
const judge = async () =>
  p.evaluate(() => {
    const broken = []
    for (const n of document.querySelectorAll('.prop')) {
      const r = n.getBoundingClientRect()
      const l = Math.max(0, r.left),
        t = Math.max(0, r.top)
      const w = Math.min(r.right, innerWidth) - l,
        h = Math.min(r.bottom, innerHeight) - t
      if (w < 24 || h < 24) broken.push('size ' + n.dataset.art + ' ' + w + 'x' + h)
      const hit = document.elementFromPoint(l + w * 0.5, t + h * 0.56)
      if (!n.contains(hit)) broken.push('covered ' + n.dataset.art + ' by ' + (hit?.id || hit?.className))
    }
    for (const n of document.querySelectorAll('.bubble')) {
      const r = n.getBoundingClientRect()
      if (
        !n.parentElement.contains(document.elementFromPoint(r.left + r.width * 0.5, r.top + r.height * 0.66))
      )
        broken.push('covered ' + n.parentElement.dataset.guest)
    }
    return broken
  })
const makeShop = () => {
  const g = startGame(false)
  for (const c of chapters)
    for (const r of c.rounds)
      for (const [i, t] of r.orders.entries()) {
        for (const s of plan(g, t.item)) {
          assert.ok(setPair(g, s.pair))
          assert.ok(craft(g)?.success)
        }
        assert.ok(serve(g, i))
      }
  g.endingPending = false
  for (const style of ['market', 'fireside', 'wizard', 'garden']) assert.ok(buy(g, style))
  return g
}
try {
  await p.addInitScript(() => {
    window.flights = []
    const animate = Element.prototype.animate
    Element.prototype.animate = function (frames, timing) {
      if (this.matches('.flying')) {
        const value = this.getBoundingClientRect()
        const tr = new DOMMatrix(frames.at(-1).transform)
        const y = value.top + value.height / 2
        window.flights.push({ src: this.src.split('/').pop(), start: y, end: y + tr.f })
      }
      return animate.call(this, frames, timing)
    }
  })
  await p.goto(url)
  await settle(p)
  const startState = await state(p)
  for (const s of [
    '280x653',
    '320x480',
    '360x720',
    '390x844',
    '430x932',
    '480x700',
    '540x720',
    '768x1024',
    '904x1024',
    '940x930',
    '540x510',
    '480x320',
    '568x320',
    '640x360',
    '844x390',
    '1024x768',
    '1280x720',
    '1366x768',
    '1440x900',
    '1920x1080',
    '2560x1080',
  ]) {
    const [width, height] = s.split('x').map(Number)
    await p.setViewportSize({ width, height })
    await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
    assert.deepEqual(await judge(), [], s)
    for (const side of [left, right]) {
      const old = Number(await on(side).getAttribute('data-taps')) || 0
      await press(side, true)
      assert.equal(Number(await on(side).getAttribute('data-taps')), old + 1, s + ' ' + side)
    }
  }
  assert.deepEqual(await state(p), startState)
  await p.reload()
  await p.setViewportSize({ width: 1440, height: 900 })
  await settle(p)
  await press('#craft')
  await panel(p, 'discovery')
  await close(p)
  const outward = async () =>
    p.evaluate(() => {
      const y = document.querySelector('#result').getBoundingClientRect()
      const top = y.top + y.height / 2
      return window.flights.filter(f => Math.abs(f.start - top) < 16 && f.end > top + 24)
    })
  assert.equal((await outward()).length, 1)
  await p.click('#clear')
  await p.click(tile('sprout'))
  await p.click(tile('water'))
  await p.evaluate(() => {
    window.flights = []
  })
  await press('#craft')
  await p.waitForTimeout(770)
  assert.equal((await state(p)).crafted, 2)
  assert.deepEqual(await outward(), [])
  assert.equal(await on('#veil').isVisible(), false)
  await p.click(tile('sun'))
  await press('#craft')
  await panel(p, 'discovery')
  await close(p)
  await p.click('#clear')
  await p.click(tile('sprout'))
  await p.click(tile('sun'))
  await p.evaluate(() => {
    window.flights = []
  })
  await press('#craft')
  await p.waitForTimeout(760)
  assert.deepEqual(await outward(), [])
  assert.equal((await state(p)).found.length, 3)
  assert.equal((await state(p)).known.length, 10)
  assert.equal(await on('#veil').isVisible(), false)
  console.log('PASS', engine, 'first discovery flies, known items and new routes to known items stay put')
  const shop = makeShop()
  await p.click('#settings')
  await upload(p, shop)
  const tapped = new Set()
  for (const [display, expected] of Object.entries({
    garden: 'fairy',
    market: 'bee',
    wizard: 'dragon',
    fireside: 'mouse',
    festival: 'chick',
  })) {
    if (display !== shop.display) {
      await p.click('#coins')
      await p.click('[data-style="' + display + '"]')
      await close(p)
    }
    const before = await state(p)
    assert.equal(before.display, display)
    for (const selector of [left, right]) {
      const art = await on(selector).getAttribute('data-art')
      if (tapped.has(art)) continue
      tapped.add(art)
      await press(selector, true)
      await p.waitForTimeout(140)
      await press(selector)
      await p.waitForTimeout(155)
      await on(selector).press('Enter')
      assert.equal(await p.locator('#shop').evaluate(n => n.scrollLeft), 0, 'focus shifted the shop')
      const who = {
        flowers: 'bee',
        potions: 'dragon',
        basket: 'mouse',
        lamp: 'firefly',
        'wish-tree': 'fairy',
        'star-cake': 'chick',
      }[art]
      await p
        .locator('[data-friend="' + who + '"]')
        .first()
        .waitFor()
      await p.waitForTimeout(320)
      await p.screenshot({ path: output + '/tap-' + art + '.png' })
      assert.deepEqual(await state(p), before)
      await p.click('#level')
      assert.equal(await p.locator('#counter-fx > *').count(), 0)
      await close(p)
    }
    await press(left)
    await press(right)
    await press(left)
    await p
      .locator('[data-friend="' + expected + '"]')
      .first()
      .waitFor()
    await p.waitForTimeout(560)
    await p.screenshot({ path: output + '/surprise-' + display + '.png' })
    assert.deepEqual(await state(p), before)
  }
  assert.equal(tapped.size, 6)
  await p.waitForTimeout(2800)
  assert.equal(await p.locator('#counter-fx > *').count(), 0)
  await p.evaluate(() => {
    for (let i = 0; i < 80; i++) document.querySelector(i % 2 ? '.prop.left' : '.prop.right').click()
  })
  assert.ok((await p.locator('#counter-fx > *').count()) <= 50)
  await p.click('#settings')
  await p.click('[data-action=motion]')
  await close(p)
  await press(left)
  assert.equal(
    await p.evaluate(() => document.querySelector('#counter-fx').getAnimations({ subtree: true }).length),
    0,
  )
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(260)
  await p.tap('#slot-0')
  await panel(p, 'pantry')
  await p.fill('.search input', 'cream')
  await p.tap('.entry[data-id=cream]')
  await p.tap('#slot-1')
  await p.tap('[data-filter=Basics]')
  await p.tap('.entry[data-id=churn]')
  assert.deepEqual((await state(p)).slots, ['cream', 'churn'])
  await p.tap('#craft')
  assert.equal((await state(p)).result, 'butter')
  await p.tap('#pages .pantry')
  await panel(p, 'pantry')
  await p.screenshot({ path: output + '/quick-shelf.png' })
  await close(p)
  await p.keyboard.press('/')
  await panel(p, 'pantry')
  await p.fill('.search input', 'ca')
  await p.keyboard.press('Enter')
  await panel(p, 'pantry')
  await p.fill('.search input', 'Cream')
  await p.keyboard.press('Enter')
  assert.deepEqual((await state(p)).slots, ['cream', null])
  await p.keyboard.press('/')
  await panel(p, 'pantry')
  await p.click('[data-filter=Tools]')
  await p.fill('.search input', 'chur')
  await p.keyboard.press('Enter')
  assert.deepEqual((await state(p)).slots, ['cream', 'churn'])
  await p.tap('#journal')
  await p.tap('#book-grid [data-id=glass]')
  await panel(p, 'detail')
  await p.screenshot({ path: output + '/glass-uses.png' })
  await p.tap('[data-action=use-hint]')
  await panel(p, 'hint')
  await p.tap('[data-action=reveal-hint]')
  await p.tap('[data-action=load-recipe]')
  assert.ok((await state(p)).slots.includes('glass'))
  assert.deepEqual(failures, [])
  console.log(
    'PASS',
    engine,
    'six animated counter pieces, all five secrets, touch, cleanup, quick shelf and reduced motion',
  )
} catch (error) {
  console.error(error, failures, await p.locator('#live').textContent())
  await p.screenshot({ path: output + '/counter-error.png' })
  process.exitCode = 1
} finally {
  await browser.close()
}
