// Split the illustrated production sheets at their gutters, retaining the native alpha.
import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const dir = 'public/art'
await mkdir(dir, { recursive: true })

const atlas = {
  'items-a': 'sprout water sun soil fire stone wood wheat herb sunflower flour dough bread clay brick tea',
  'items-b': 'berry jam pie fruittea tree apple juice applepie ore iron axe planks shovel sand glass bottle',
  'items-c': 'egg nest chick hen cake bee honey pancakes milk cheese butter cookie ice icecream kitten mouse',
  'items-d':
    'moon star crystal wand potion orb owl mushroom dust firefly dragon phoenix fairy lantern starcake wish',
  tools: 'level coin gear book bulb broom purse medal shine arrow plus mystery chest shop daisy heart',
  guests: 'bear bunny fox raccoon',
  friends: 'tabby hedgehog fawn pup',
  props: 'flowers potions lamp basket',
}
const source = name => sharp('artwork/' + name + '.png')
const target = (name, group = '') => path.join(dir, group, name + '.webp')
const transparent = { r: 0, g: 0, b: 0, alpha: 0 }
const encode = (pipeline, name, group = '', quality = 90) =>
  pipeline.webp({ quality, alphaQuality: 96, effort: 5 }).toFile(target(name, group))
function bounds(l, t, r, b) {
  return { left: l, top: t, width: r - l, height: b - t }
}
function cell(src, n, i) {
  // The character sheets use a staggered centre seam at the tips of the ears.
  if (src === 'guests')
    return [
      bounds(0, 0, 611, 630),
      bounds(626, 0, 1254, 634),
      bounds(0, 630, 608, 1254),
      bounds(609, 635, 1254, 1254),
    ][i]
  if (src === 'friends')
    return [
      bounds(0, 0, 612, 623),
      bounds(612, 0, 1254, 623),
      bounds(0, 623, 605, 1254),
      bounds(605, 623, 1254, 1254),
    ][i]
  if (src === 'props')
    return [
      bounds(0, 0, 640, 604),
      bounds(640, 0, 1254, 604),
      bounds(0, 604, 590, 1254),
      bounds(590, 604, 1254, 1254),
    ][i]
  const cx = i % n,
    cy = Math.floor(i / n)
  const x = [0, 311, 623, 933, 1254],
    y = [0, 318, 625, 926, 1254]
  return bounds(x[cx], y[cy], x[cx + 1], y[cy + 1])
}
// Locate the inked silhouette without letting isolated low-alpha specks dictate scaling.
async function ink(pipeline, padding = 3) {
  const {
    data,
    info: { width: w, height: h },
  } = await pipeline.ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  let l = w,
    r = 0,
    t = h,
    b = 0
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] < 120) continue
      l = Math.min(l, x)
      r = Math.max(r, x)
      t = Math.min(t, y)
      b = Math.max(b, y)
    }
  if (r <= l || b <= t) throw new Error('Missing sprite')
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).extract(
    bounds(
      Math.max(0, l - padding),
      Math.max(0, t - padding),
      Math.min(w, r + padding + 1),
      Math.min(h, b + padding + 1),
    ),
  )
}
const sizes = {}
for (const [sheet, list] of Object.entries(atlas)) {
  const group = sheet.startsWith('items')
    ? 'items'
    : sheet === 'tools'
      ? 'ui'
      : sheet === 'props'
        ? 'props'
        : 'guests'
  const names = list.split(' ')
  await mkdir(path.join(dir, group), { recursive: true })
  const variants = group === 'guests' ? ['', '-joy'] : ['']
  for (const suffix of variants) {
    const src = source(sheet + suffix)
    const { width, height } = await src.metadata()
    if (width !== 1254 || height !== 1254) throw new Error('Unexpected sheet size for ' + sheet)
    await Promise.all(
      names.map(async (name, i) => {
        const crop = await ink(src.clone().extract(cell(sheet, Math.sqrt(names.length), i)))
        const size = { items: 256, ui: 256, guests: 492, props: 460 }[group]
        const out = crop.resize(size, size, { fit: 'inside', background: transparent })
        const info = await encode(out, name + suffix, group)
        sizes[name + suffix] = [info.width, info.height]
      }),
    )
  }
}
const rewards = source('rewards')
const { width: rw, height: rh } = await rewards.metadata()
for (const [i, name] of ['grimoire', 'wish-tree', 'star-cake'].entries()) {
  const crop = await ink(
    rewards.clone().extract(bounds(Math.round((rw * i) / 3), 0, Math.round((rw * (i + 1)) / 3), rh)),
  )
  const size = i === 0 ? 340 : 460
  const info = await encode(
    crop.resize(size, size, { fit: 'inside', background: transparent }),
    name,
    i === 0 ? 'ui' : 'props',
  )
  sizes[name] = [info.width, info.height]
}
for (const [name, width] of Object.entries({ mat: 1960, sign: 1010, awning: 2140, ribbon: 1150 })) {
  await encode((await ink(source(name), 1)).resize({ width }), name)
}
for (const theme of ['cherry', 'ocean', 'plum', 'maple']) {
  const name = 'style-' + theme
  const { width, height } = await source(name).metadata()
  const cloth = await ink(source(name).extract(bounds(0, 0, width, 592)), 1)
  const canopy = await ink(source(name).extract(bounds(0, 592, width, height)), 1)
  await encode(cloth, 'mat-' + theme, '', 86)
  await encode(canopy, 'awning-' + theme, '', 88)
}
for (const [name, width] of Object.entries({ counter: 1920, village: 1983, night: 1983, finale: 1330 })) {
  await encode(source(name).resize({ width }), name, '', name === 'counter' ? 82 : 88)
}
await sharp(target('shop', 'ui'))
  .resize(128, 128, { fit: 'contain', background: transparent })
  .png()
  .toFile(dir + '/favicon.png')
await mkdir('.work', { recursive: true })
await writeFile('.work/sprite-sizes.json', JSON.stringify(sizes, null, 2))
console.log('Prepared ' + Object.keys(sizes).length + ' transparent game pieces and the scene.')
