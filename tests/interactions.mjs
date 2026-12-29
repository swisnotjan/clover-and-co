import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  start,
  key,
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
  tile,
} from './browser.mjs'

const browser = await start()
const context = await browser.newContext({
  reducedMotion: 'reduce',
  viewport: { width: 1366, height: 768 },
  acceptDownloads: true,
})
const p = await context.newPage()
const click = selector => p.locator(selector).first().click()
const press = key => p.keyboard.press(key)
const slots = async (...expected) => assert.deepEqual((await state(p)).slots, expected)
const discovery = async id => {
  await panel(p, 'discovery')
  assert.equal((await state(p)).result, id)
  await close(p)
}
const act = async name => click(action(name))
observe(p)

try {
  // Exercise the real playback APIs. Only observe events, do not bypass media policy.
  await p.addInitScript(() => {
    window.heard = { music: 0, effects: 0, failed: 0, active: [] }
    const songs = new WeakSet()
    window.Audio = new Proxy(window.Audio, {
      construct(T, args) {
        const element = Reflect.construct(T, args)
        if (!args.length) songs.add(element)
        return element
      },
    })
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function (...args) {
      const task = play.apply(this, args)
      task.then(
        () => {
          if (songs.has(this)) {
            window.heard.music++
            window.heard.active.push(this)
          } else window.heard.effects++
        },
        () => {
          window.heard.failed++
        },
      )
      return task
    }
    if (typeof AudioBufferSourceNode === 'undefined') return
    const fire = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.heard.effects++
      return fire.apply(this, args)
    }
  })
  await p.goto(url)
  await settle(p)
  await click(tile('sprout'))
  await slots('sprout', null)
  await click(tile('water'))
  await slots('sprout', 'water')
  await press('Space')
  await discovery('herb')
  await slots('herb', null)
  await click('#next')
  await click(tile('herb'))
  await slots('herb', null)
  await click('#prev')
  await click(tile('sun'))
  await press('Space')
  await discovery('sunflower')
  await click('#customers [data-index="1"]')
  assert.equal((await state(p)).coins, 20)
  await p.waitForFunction(
    () => window.heard.music > 0 && window.heard.effects >= 4 && window.heard.active[0].currentTime > 0,
  )
  assert.equal(await p.evaluate(() => window.heard.failed), 0)
  console.log('PASS', engine, 'shelf selection, Space, delivery and audible playback events')
  await click('#clear')
  await press('4')
  await press('2')
  await slots('fire', 'water')
  await press('Space')
  await p
    .locator('#toast.show')
    .filter({ hasText: /No match/ })
    .waitFor()
  await slots('fire', null)
  assert.deepEqual((await state(p)).tried, ['fire+water'])
  assert.ok(await p.locator(tile('water')).evaluate(n => n.classList.contains('near-miss')))
  await press('2')
  assert.equal((await p.locator('#craft span').innerText()).trim(), 'Retry')
  await press('Escape')
  await slots(null, null)
  await press('ArrowRight')
  assert.ok(await p.locator(tile('sunflower')).count())
  await press('ArrowLeft')
  // An intentional Tab must still let Space press the focused control normally.
  await p.locator('#settings').focus()
  await press('Tab')
  await press('Space')
  await panel(p, 'order')
  await close(p)
  await press('b')
  await panel(p, 'collection')
  await click('[data-filter=Nature]')
  await p.fill('input[type=search]', 'sunf')
  assert.equal(await p.locator('#book-grid .entry').count(), 1)
  await click('#book-grid [data-id=sunflower]')
  await grab(p, 'sunflower-detail')
  await act('journal-back')
  assert.equal(await p.inputValue('input[type=search]'), 'sunf')
  await click('#book-grid [data-id=sunflower]')
  await act('secret')
  await panel(p, 'hint')
  await grab(p, 'alternate-clue')
  await act('reveal-hint')
  await act('load-recipe')
  await slots('sprout', 'sun')
  await click('#craft')
  assert.equal((await state(p)).found.length, 3)
  assert.equal((await state(p)).known.length, 10)
  assert.equal((await state(p)).coins, 20)
  await click('#journal')
  await click('[data-id=herb]')
  await act('use-item')
  await slots('herb', null)
  await click('#journal')
  await click('#book-grid [data-id=water]')
  await act('use-item')
  await slots('herb', 'water')
  await click('#result')
  await discovery('tea')
  await click('#result')
  await slots('tea', null)
  await click('#journal')
  await click('#book-grid [data-id=dragon]')
  assert.match(await p.locator('#dialog').innerText(), /Unlocks at level 7/)
  await close(p)
  await click('#coins')
  await click('[data-style=festival]')
  assert.equal((await state(p)).display, 'garden')
  assert.ok(!(await state(p)).owned.includes('festival'))
  await click('[data-style=cherry]')
  assert.equal((await state(p)).coins, 20)
  assert.equal((await state(p)).decor, 'meadow')
  await grab(p, 'boutique')
  await close(p)
  console.log(
    'PASS',
    engine,
    'keyboard, failure feedback, collection filters, recipe hints and purchase safeguards',
  )
  await click('#settings')
  await click('[data-name=music]')
  assert.equal((await state(p)).settings.music, 0)
  assert.ok(await p.evaluate(() => window.heard.active.every(el => el.paused)))
  await click('[data-name=music]')
  await p.locator('#music').focus()
  await press('End')
  await press('ArrowLeft')
  assert.equal((await state(p)).settings.music, 99)
  await click('[data-name=effects]')
  assert.equal((await state(p)).settings.effects, 0)
  await click('[data-value=night]')
  assert.ok(await p.locator('#shop.night').count())
  await click('[data-value=day]')
  assert.equal(await p.locator('#shop.night').count(), 0)
  await act('motion')
  assert.equal((await state(p)).settings.reduced, false)
  await act('motion')
  const download = p.waitForEvent('download')
  await act('export')
  const f = await download
  await f.saveAs(output + '/exported.json')
  const original = JSON.parse(await readFile(output + '/exported.json', 'utf8'))
  assert.deepEqual(original, await state(p))
  await act('reset')
  await panel(p, 'reset')
  await close(p)
  assert.deepEqual(await state(p), original)
  await click('#settings')
  await act('reset')
  await act('reset-confirm')
  await slots('sprout', 'water')
  assert.equal((await state(p)).known.length, 8)
  assert.deepEqual((await state(p)).settings, original.settings)
  await click('#settings')
  await upload(p, '{"incomplete":', false)
  await p
    .locator('#toast.show')
    .filter({ hasText: /could not be read/ })
    .waitFor()
  assert.equal((await state(p)).known.length, 8)
  await upload(p, original, false)
  await panel(p, 'import')
  await close(p)
  assert.equal((await state(p)).known.length, 8)
  await click('#settings')
  await upload(p, original)
  await p.reload()
  await settle(p)
  assert.deepEqual(await state(p), original)
  // After another edit the backup should still be able to recover the imported shop.
  await click('#clear')
  await p.evaluate(k => localStorage.setItem(k, '!broken'), key)
  await p.reload()
  await settle(p)
  assert.deepEqual(await state(p), original)
  console.log(
    'PASS',
    engine,
    'sound controls, lighting, reset, invalid import, export, re-import and backup recovery',
  )
  const q = await context.newPage()
  observe(q)
  await q.goto(url)
  await settle(q)
  await q.click('#journal')
  await p.bringToFront()
  await click('#clear')
  await click(tile('sprout'))
  await q.bringToFront()
  await q.locator('#slot-0[data-token=sprout]').waitFor()
  await q.locator('#veil').waitFor({ state: 'hidden' })
  await q.click(tile('soil'))
  await q.click('#craft')
  await panel(q, 'discovery')
  await close(q)
  await p.bringToFront()
  await p.locator('#book-count').filter({ hasText: '12 / 128' }).waitFor()
  await click('#settings')
  await click('[data-value=auto]')
  assert.ok((await state(q)).known.includes('tree'))
  await q.close()
  console.log('PASS', engine, 'two open tabs preserve the latest craft')
  const blocked = await browser.newPage({ reducedMotion: 'reduce' })
  observe(blocked)
  await blocked.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage disabled')
      },
    }),
  )
  await blocked.goto(url)
  await settle(blocked)
  await blocked.click('#craft')
  await panel(blocked, 'discovery')
  await close(blocked)
  await blocked.click('#settings')
  assert.match(await blocked.locator('.save-status').innerText(), /Storage unavailable/)
  const downloads = blocked.waitForEvent('download')
  await blocked.click(action('export'))
  const offsite = await downloads
  assert.ok(offsite.suggestedFilename().endsWith('.json'))
  await blocked.close()
  console.log('PASS', engine, 'play and export with unavailable browser storage')
  assert.deepEqual(failures, [])
} catch (error) {
  console.error(error, failures)
  console.error(
    'active panel',
    await p.getAttribute('#veil', 'data-panel'),
    await p.evaluate(() => ({
      ...window.heard,
      active: window.heard.active.map(a => [a.currentTime, a.paused, a.readyState]),
    })),
  )
  await p.screenshot({ path: output + '/interaction-issue.png' })
  process.exitCode = 1
} finally {
  await browser.close()
}
