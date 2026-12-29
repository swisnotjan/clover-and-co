// Verify both releases, including playing them from paths with spaces and non-ASCII text.
import { mkdir, readFile, writeFile, copyFile, readdir } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { unzipSync } from 'fflate'
import assert from 'node:assert/strict'
import { start, engine, observe, settle, failures, output } from './browser.mjs'

// Playwright's Windows WebKit media backend only accepts ASCII file paths.
const winKit = engine === 'webkit' && process.platform === 'win32'
const base = resolve('.work', 'release ' + engine, winKit ? 'Festival Shop' : 'Лавка ☆')
const unpacked = resolve(base, 'archive')
const single = resolve(base, 'single')
await mkdir(single, { recursive: true })
const portable = single + sep + 'Clover-and-Co.html'
await copyFile('Clover-and-Co.html', portable)
assert.deepEqual(await readdir(single), ['Clover-and-Co.html'])
const files = unzipSync(await readFile('Clover-and-Co.zip'))
const art = [],
  songs = []
for (const [name, bytes] of Object.entries(files)) {
  assert.ok(name === 'index.html' || name.startsWith('public/'), name)
  assert.ok(bytes.length > 0)
  const target = resolve(unpacked, name)
  assert.ok(target.startsWith(unpacked + sep))
  assert.deepEqual(Buffer.from(bytes), await readFile(name))
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, bytes)
  if (/\.webp$|\.png$/.test(name)) art.push(name.substring(7))
  if (name.endsWith('.mp3')) songs.push(name.substring(7))
}
assert.equal(art.filter(n => n.startsWith('art/items/')).length, 128)
assert.equal(art.filter(n => n.startsWith('art/guests/')).length, 16)
assert.equal(songs.length, 22)
const browser = await start()
const configurations = [
  ['archive', resolve(unpacked, 'index.html')],
  ['single', portable],
]
try {
  for (const [kind, path] of configurations) {
    const p = await browser.newPage({ reducedMotion: 'reduce' })
    observe(p)
    const requests = []
    p.on('request', req => {
      if (req.url().startsWith('file:')) requests.push(req.url())
    })
    await p.addInitScript(() => {
      window.music = []
      const Actual = window.Audio
      window.Audio = new Proxy(Actual, {
        construct(Target, args) {
          const player = Reflect.construct(Target, args)
          if (!args.length) window.music.push(player)
          return player
        },
      })
    })
    await p.goto(pathToFileURL(path).href)
    await settle(p)
    const unsupported =
      kind === 'single' && (await p.evaluate(() => !window.AudioContext && !window.webkitAudioContext))
    if (unsupported) {
      // A Windows WebKit test host without Web Audio or media blob support
      // must still be able to play the game without missing file requests.
      await p.click('#settings')
      await p.locator('.audio-warning').waitFor()
      await p.keyboard.press('Escape')
      await p.click('#craft')
      await p.locator('#veil[data-panel=discovery]').waitFor()
      assert.deepEqual(
        requests.filter(u => u !== pathToFileURL(path).href),
        [],
      )
      console.log('PASS', engine, 'standalone silent fallback. Use the archive for audio in this host.')
      await p.close()
      continue
    }
    await p.click('#settings')
    await p.waitForFunction(() => window.music[0].currentTime > 0.08)
    const summary = await p.evaluate(
      async ({ art, songs }) => {
        const asset = path => window.cloverFile?.(path) ?? new URL('./public/' + path, document.baseURI).href
        const graphics = await Promise.all(
          art.map(async path => {
            const img = new Image()
            img.src = asset(path)
            await img.decode()
            return img.naturalHeight > 0 && img.naturalWidth > 0
          }),
        )
        const tracks = {}
        for (const path of songs) {
          const recorded = new Audio(asset(path))
          recorded.preload = 'metadata'
          await new Promise((ok, fail) => {
            recorded.onloadedmetadata = ok
            recorded.onerror = () => fail(new Error('Cannot read ' + path))
            recorded.load()
          })
          tracks[path] = recorded.duration
          recorded.removeAttribute('src')
          recorded.load()
        }
        const fonts = await Promise.all(
          ['500 16px Fredoka', '600 16px Fredoka', '700 16px Fredoka', '800 16px Nunito'].map(f =>
            document.fonts.load(f),
          ),
        )
        return { images: graphics.filter(Boolean).length, tracks, fonts: fonts.filter(v => v.length).length }
      },
      { art, songs },
    )
    assert.equal(summary.images, art.length)
    assert.equal(summary.fonts, 4)
    for (const seconds of Object.values(summary.tracks)) assert.ok(Number.isFinite(seconds) && seconds > 0.3)
    const lengths = Object.values(summary.tracks).filter(n => n > 80)
    assert.equal(lengths.length, 3)
    const total = lengths.reduce((sum, n) => sum + n, 0)
    assert.ok(total > 347 && total < 350)
    // Let each MP3 end naturally after a seek and verify the playlist wraps.
    const expected = [115, 121, 112]
    for (const duration of expected) {
      await p.evaluate(() => {
        const song = window.music[0]
        song.currentTime = song.duration - 0.26
      })
      await p.waitForFunction(
        n => {
          const song = window.music[0]
          return (
            !song.paused &&
            Math.abs(song.duration - n) < 0.25 &&
            song.currentTime > 0.04 &&
            song.currentTime < 5
          )
        },
        duration,
        { timeout: 10000 },
      )
    }
    // Firefox does not emit a Playwright request event for file navigations.
    if (kind === 'single')
      assert.deepEqual(
        requests.filter(u => u !== pathToFileURL(path).href),
        [],
      )
    await p.keyboard.press('Escape')
    await p.click('#craft')
    await p.locator('#veil[data-panel=discovery]').waitFor()
    await p.keyboard.press('Escape')
    await p.reload()
    await p.locator('#slot-0[data-token=herb]').waitFor()
    await p.close()
    await writeFile(output + '/' + kind + '-release.json', JSON.stringify(summary, null, 2))
    console.log(
      'PASS',
      engine,
      kind,
      summary.images,
      'images,',
      summary.fonts,
      'fonts,',
      Object.keys(summary.tracks).length,
      'recordings, full playlist rotation, craft and reload',
    )
  }
  assert.deepEqual(failures, [])
} catch (error) {
  console.error(error, failures.slice(0, 8))
  process.exitCode = 1
} finally {
  await browser.close()
}
