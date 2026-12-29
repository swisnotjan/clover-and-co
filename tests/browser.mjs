import { chromium, firefox, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

export const engine = process.env.BROWSER || 'chromium'
export const url = process.env.SHOP_URL || pathToFileURL(resolve('index.html')).href
export const key = 'clover-and-co/shop/v2'
export const output = '.work/' + engine + '-checks'
export const failures = []
export const start = async () => {
  await mkdir(output, { recursive: true })
  if (engine === 'msedge' || engine === 'chrome') return chromium.launch({ channel: engine, headless: true })
  return { chromium, firefox, webkit }[engine].launch({ headless: true })
}
export const state = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)
export const action = name => '[data-action="' + name + '"]'
export const tile = id => '#tray [data-token="' + id + '"]'
export const panel = (page, name) => page.locator('#veil[data-panel="' + name + '"]').waitFor()
export const close = async p => {
  await p.keyboard.press('Escape')
  await p.locator('#veil').waitFor({ state: 'hidden' })
}
export const grab = async (page, name) => {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(image => image.decode()))
  })
  await page.screenshot({ path: output + '/' + name + '.png', animations: 'disabled' })
}

export function observe(p) {
  p.setDefaultTimeout(15000)
  p.setDefaultNavigationTimeout(45000)
  p.on('pageerror', err => failures.push(err.message.slice(0, 250)))
  p.on('console', m => {
    if (m.type() === 'error') failures.push(m.text().slice(0, 250))
  })
  p.on('requestfailed', request => {
    if (!request.failure()?.errorText.toLowerCase().includes('abort'))
      failures.push(request.url().slice(0, 200) + ' ' + request.failure()?.errorText)
  })
  p.on('request', req => {
    if (/^https?:/.test(req.url()) && url.startsWith('file:'))
      failures.push('Unexpected network request ' + req.url().slice(0, 80))
  })
}
export async function upload(p, contents, confirm = true) {
  const wait = p.waitForEvent('filechooser')
  await p.click(action('import'))
  const chooser = await wait
  await chooser.setFiles({
    name: 'Clover-and-Co.json',
    mimeType: 'application/json',
    buffer: Buffer.from(typeof contents === 'string' ? contents : JSON.stringify(contents)),
  })
  if (confirm) {
    await panel(p, 'import')
    await p.click(action('import-confirm'))
  }
}
export async function settle(p) {
  await p.waitForFunction(() => document.querySelectorAll('#tray .tile').length === 8)
  const fonts = await p.evaluate(async () => {
    await document.fonts.ready
    return (
      (await document.fonts.load('600 16px Fredoka')).length > 0 && document.fonts.check('600 16px Fredoka')
    )
  })
  assert.ok(fonts)
}
