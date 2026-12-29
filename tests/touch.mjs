// Real single- and multi-event touch gestures on a mobile Chromium viewport.
import assert from 'node:assert/strict'
import {
  start,
  engine,
  output,
  failures,
  url,
  observe,
  panel,
  state,
  settle,
  tile,
  grab,
} from './browser.mjs'
assert.equal(engine, 'chromium', 'Native touch injection uses Chromium CDP')
const browser = await start()
const context = await browser.newContext({
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 2,
  reducedMotion: 'no-preference',
  viewport: { width: 390, height: 844 },
})
const p = await context.newPage()
const cdp = await context.newCDPSession(p)
observe(p)
const center = async selector => {
  const r = await p.locator(selector).first().boundingBox()
  assert.ok(r, selector)
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
}
const touch = (type, pt) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] })
const tap = async selector => {
  await touch('touchStart', await center(selector))
  await p.waitForTimeout(58)
  await touch('touchEnd')
  await p.waitForTimeout(80)
}
const drag = async (from, to, cancel = false) => {
  const a = await center(from),
    b = await center(to)
  await touch('touchStart', a)
  for (let i = 1; i <= 8; i++)
    await touch('touchMove', { x: a.x + ((b.x - a.x) * i) / 8, y: a.y + ((b.y - a.y) * i) / 8 })
  assert.equal(await p.locator('.drag-ghost').count(), 1)
  await touch(cancel ? 'touchCancel' : 'touchEnd')
  await p.locator('.drag-ghost').waitFor({ state: 'detached' })
}
const slots = async (...expected) => assert.deepEqual((await state(p)).slots, expected)
const reveal = async id => {
  await panel(p, 'discovery')
  assert.equal((await state(p)).result, id)
  await p.waitForTimeout(290)
  await tap('.reveal-card')
  await p.locator('#veil').waitFor({ state: 'hidden' })
}
try {
  await p.goto(url)
  await settle(p)
  await tap(tile('water'))
  await tap(tile('sprout'))
  await slots('water', 'sprout')
  await drag(tile('wheat'), '.recipe .plus')
  await slots('wheat', null)
  await drag(tile('stone'), '.recipe .arrow')
  await slots('wheat', 'stone')
  await tap('#clear')
  await slots(null, null)
  await drag(tile('sprout'), '#slot-0', true)
  await slots(null, null)
  for (const ms of [125, 470, 820]) {
    await drag(tile('sprout'), '#slot-0')
    await slots('sprout', null)
    await p.waitForTimeout(ms)
    await tap(tile('water'))
    await slots('sprout', 'water')
    await tap('#clear')
    await slots(null, null)
    await p.waitForTimeout(230)
  }
  await drag(tile('sprout'), '#slot-0')
  await drag(tile('water'), '#slot-0')
  await reveal('herb')
  await slots('herb', null)
  await tap(tile('sun'))
  await slots('herb', 'sun')
  await drag('#slot-0', '#slot-1')
  await reveal('sunflower')
  await drag('#result', '#customers [data-index="0"]')
  await p.waitForTimeout(450)
  assert.equal((await state(p)).coins, 0)
  assert.equal((await state(p)).result, 'sunflower')
  await drag('#result', '#customers [data-index="1"]')
  await p.waitForTimeout(1000)
  assert.equal((await state(p)).coins, 20)
  await drag(tile('stone'), tile('wheat'))
  await reveal('flour')
  // Only a current order's intermediate goes straight back to the mat.
  if (!(await state(p)).slots[0]) await drag('#result', '#slot-0')
  await slots('flour', null)
  await drag('#slot-0', '#inventory')
  await slots(null, null)
  await tap('#next')
  assert.ok(await p.locator(tile('flour')).count())
  await tap('#prev')
  assert.ok(await p.locator(tile('sprout')).count())
  await p.setViewportSize({ width: 844, height: 390 })
  await p.waitForTimeout(240)
  await tap('#journal')
  await panel(p, 'collection')
  await p.waitForTimeout(350)
  await grab(p, 'touch-journal-landscape')
  await tap('#veil .x')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(240)
  await tap('#settings')
  await panel(p, 'settings')
  await p.waitForTimeout(350)
  await tap('[data-action=help]')
  await panel(p, 'help')
  assert.equal((await state(p)).coins, 20)
  assert.equal((await state(p)).known.length, 11)
  assert.deepEqual(failures, [])
  console.log(
    'PASS mobile Chromium · fast drag then tap, cancellation, direct mixing, delivery, shelf and screen rotation',
  )
} catch (error) {
  console.error(error, failures, await state(p))
  await p.screenshot({ path: output + '/touch-issue.png' })
  process.exitCode = 1
} finally {
  await browser.close()
}
