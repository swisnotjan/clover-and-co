// Check the final Continue action and the level-up gift without relying on scrolling.
import { start, observe, failures, url, panel, grab, upload, settle, engine } from './browser.mjs'
import { startGame, craft, plan, serve, setPair } from '../src/game.ts'
import { chapters } from '../src/catalog.ts'
import assert from 'node:assert/strict'
const browser = await start()
const p = await browser.newPage({ reducedMotion: 'reduce' })
observe(p)
const levels = []
const save = startGame(true)
for (const section of chapters) {
  for (const round of section.rounds)
    for (const [i, o] of round.orders.entries()) {
      for (const step of plan(save, o.item)) {
        setPair(save, step.pair)
        craft(save)
      }
      if (i === 2 && round === section.rounds.at(-1)) levels.push(structuredClone(save))
      serve(save, i)
    }
}
const sizes = [
  '280x653',
  '320x480',
  '320x568',
  '375x550',
  '428x560',
  '360x640',
  '375x667',
  '390x710',
  '390x844',
  '430x932',
  '480x700',
  '540x720',
  '500x500',
  '600x530',
  '600x700',
  '640x600',
  '768x768',
  '768x1024',
  '480x320',
  '568x320',
  '667x375',
  '844x390',
  '896x414',
  '960x540',
  '1024x576',
  '1024x768',
  '1280x600',
  '1280x720',
  '1280x800',
  '1366x768',
  '1440x900',
  '1920x1080',
]
const problems = []
try {
  await p.goto(url)
  await settle(p)
  for (const chapter of [0, 3, 6, 7]) {
    const kind = chapter === 7 ? 'ending' : 'levelup'
    await p.click('#settings')
    await upload(p, levels[chapter])
    await p.click('.customer[data-index="2"]')
    await panel(p, kind)
    await p.evaluate(() => Promise.all([...document.images].map(img => img.decode())))
    for (const size of sizes) {
      const [width, height] = size.split('x').map(Number)
      await p.setViewportSize({ width, height })
      const errors = await p.evaluate(() => {
        const q = selector => document.querySelector(selector).getBoundingClientRect()
        const action = q('#dialog .primary')
        const view = q('.scroll')
        const title = q('.ribbon span')
        const defects = []
        if (action.bottom > view.bottom + 1)
          defects.push('button below the fold by ' + Math.round(action.bottom - view.bottom))
        if (title.top < 0 || title.left < 0 || title.right > innerWidth) defects.push('title cut')
        if (action.right > view.right + 1 || action.left < view.left - 1) defects.push('button clipped')
        const scroll = document.querySelector('.scroll')
        if (scroll.scrollWidth > scroll.clientWidth + 3) defects.push('horizontal overflow')
        return defects
      })
      if (errors.length) problems.push([chapter + 1, size, ...errors])
      if (
        chapter === 7 &&
        ['320x480', '480x320', '568x320', '960x540', '1280x720', '1366x768'].includes(size)
      )
        await grab(p, 'finale-' + size)
    }
    await p.click('#dialog .primary')
  }
  console.log(engine, 'milestones across', sizes.length, 'viewports,', problems.length, 'issues')
  if (problems.length) console.log(JSON.stringify(problems))
  assert.equal(problems.length, 0)
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
}
