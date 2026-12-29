// Check the critical hit targets, text and overlays after resizing one live shop.
import {
  start,
  engine,
  output,
  failures,
  url,
  observe,
  close,
  panel,
  grab,
  upload,
  settle,
} from './browser.mjs'
import { startGame, nextSecret, setPair, craft, serve } from '../src/game.ts'
import { chapters } from '../src/catalog.ts'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
const browser = await start()
const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
observe(p)
const runs = []
const problems = []
const sizes = [
  '280x653',
  '320x480',
  '320x568',
  '360x640',
  '375x667',
  '390x710',
  '390x844',
  '393x852',
  '412x915',
  '430x932',
  '480x700',
  '540x720',
  '600x800',
  '720x1024',
  '768x1024',
  '820x1180',
  '960x1024',
  '1024x1366',
  '912x1368',
  '500x500',
  '740x740',
  '940x930',
  '480x320',
  '568x320',
  '640x360',
  '667x375',
  '740x360',
  '844x390',
  '896x414',
  '932x430',
  '960x540',
  '1024x576',
  '1024x768',
  '1180x820',
  '1280x600',
  '1280x720',
  '1280x800',
  '1366x768',
  '1440x900',
  '1536x864',
  '1600x900',
  '1920x1080',
  '2100x920',
  '2560x1080',
  '2560x1440',
  '3440x1440',
  '3840x2160',
]
const modalSizes = ['320x480', '390x844', '540x720', '568x320', '844x390', '1024x768', '1440x900']
const setSize = async size => {
  const [width, height] = size.split('x').map(Number)
  await p.setViewportSize({ width, height })
  await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())))
}
function inspect() {
  const box = node => node.getBoundingClientRect()
  const q = selector => document.querySelector(selector)
  const rect = selector => box(q(selector))
  const issues = []
  const bounds = [
    '#level',
    '#coins',
    '#settings',
    '.customer',
    '.slot',
    '#craft',
    '#clear',
    '#hint',
    '#journal',
    '#result',
    '.tile',
    '.step',
    '.dot',
  ]
  for (const node of document.querySelectorAll(bounds.join(','))) {
    const name = node.id || node.dataset.token || node.className
    const r = box(node)
    const x = r.left + r.width / 2,
      y = r.top + r.height / 2
    const hit = document.elementFromPoint(x, y)
    if (!node.disabled && hit !== node && !node.contains(hit))
      issues.push(name + ' covered by ' + (hit?.id || hit?.className || 'edge'))
    if (r.left < -2 || r.right > innerWidth + 2 || r.top < -2 || r.bottom > innerHeight + 3)
      issues.push(name + ' outside viewport')
    if (!r.width || !r.height) issues.push(name + ' empty')
  }
  for (const node of document.querySelectorAll('.label,.reward,.tool-name,#balance,#xp')) {
    if (node.scrollWidth > node.clientWidth + 1)
      issues.push(node.textContent + ' text too wide ' + (node.scrollWidth - node.clientWidth))
  }
  for (const bubble of document.querySelectorAll('.bubble')) {
    if (
      box(bubble).top < rect('.logo').bottom - 3 &&
      box(bubble).left < rect('.logo').right &&
      box(bubble).right > rect('.logo').left
    )
      issues.push('logo overlaps a request')
  }
  if (rect('#customers').bottom > rect('#worktop').top + 2) issues.push('orders overlap table')
  if (rect('#worktop').bottom > rect('#inventory').top + 2) issues.push('table overlaps shelf')
  if (rect('#clear').left < rect('#craft').right - 1) issues.push('broom overlaps craft')
  if (rect('#level').right > rect('.logo').left && rect('#level').bottom > rect('.logo').top + 1)
    issues.push('badge overlaps logo')
  if (rect('.logo').right > rect('#coins img').left + 2 && rect('#coins img').bottom > rect('.logo').top + 1)
    issues.push('coins overlap logo')
  return [...new Set(issues)]
}
try {
  await p.goto(url)
  await settle(p)
  for (const size of sizes) {
    await setSize(size)
    const list = await p.evaluate(inspect)
    if (list.length) problems.push([size, 'opening', list])
  }
  const save = startGame(true)
  for (const c of chapters)
    for (const batch of c.rounds) {
      for (let r = nextSecret(save); r; r = nextSecret(save)) {
        setPair(save, r.pair)
        craft(save)
      }
      for (let i = 0; i < batch.orders.length; i++) serve(save, i)
    }
  save.endingPending = false
  await p.setViewportSize({ width: 1366, height: 768 })
  await p.click('#settings')
  await upload(p, save)
  for (const size of sizes) {
    await setSize(size)
    const list = await p.evaluate(inspect)
    // Scan every late-game token label at the current dimensions.
    const extra = await p.evaluate(() => {
      const long = new Set()
      const count = document.querySelectorAll('.dot').length
      for (let i = 0; i < count; i++) {
        document.querySelectorAll('.dot')[i].click()
        for (const label of document.querySelectorAll('.tile .label')) {
          const tile = label.parentElement
          if (label.scrollWidth > tile.clientWidth + 1) long.add(label.textContent)
          if (label.getBoundingClientRect().bottom > tile.getBoundingClientRect().bottom + 1)
            long.add(label.textContent + ' (low)')
        }
      }
      document.querySelector('.dot').click()
      return [...long]
    })
    if (list.length || extra.length) problems.push([size, 'full', [...list, ...extra]])
    if (modalSizes.includes(size)) {
      await grab(p, 'layout-' + size)
      for (const [selector, name] of [
        ['#journal', 'collection'],
        ['#settings', 'settings'],
        ['#coins', 'boutique'],
        ['#level', 'progress'],
        ['.customer', 'order'],
        ['#hint', 'hint'],
      ]) {
        await p.locator(selector).first().click()
        await panel(p, name)
        const trouble = await p.evaluate(() => {
          const errors = []
          for (const node of document.querySelectorAll('.scroll,.book-grid,.sheet-wrap')) {
            if (node.scrollWidth > node.clientWidth + 3)
              errors.push(node.className + ' overflow ' + (node.scrollWidth - node.clientWidth))
          }
          for (const node of document.querySelectorAll('.x,.wood-title')) {
            const r = node.getBoundingClientRect()
            if (r.top < -1 || r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1)
              errors.push('clipped ' + node.className)
          }
          return errors
        })
        if (trouble.length) problems.push([size, name, trouble])
        if (['320x480', '568x320', '844x390'].includes(size)) await grab(p, 'layout-' + size + '-' + name)
        await close(p)
      }
    }
    runs.push(size)
  }
  await writeFile(output + '/layouts.json', JSON.stringify({ runs, problems, failures }, null, 2))
  console.log(engine, runs.length, 'sizes,', modalSizes.length * 6, 'dialogs.', problems.length, 'issues')
  if (problems.length) console.log(JSON.stringify(problems.slice(0, 20)))
  assert.deepEqual(failures, [])
  assert.equal(problems.length, 0)
} catch (e) {
  console.error(e, failures)
  process.exitCode = 1
} finally {
  await browser.close()
}
