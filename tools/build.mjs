// Produce classic scripts with relative URLs so a copied game works over file:// too.
import { build, context } from 'esbuild'
import { mkdir, copyFile, readFile, readdir, writeFile } from 'node:fs/promises'
import { portable } from './portable.mjs'
import { fileURLToPath } from 'node:url'
import { zipSync } from 'fflate'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const watch = process.argv.includes('--watch')
await mkdir('public/fonts', { recursive: true })
for (const name of ['fredoka', 'nunito']) {
  const pkg = 'node_modules/@fontsource/' + name
  for (const weight of name === 'fredoka' ? [500, 600, 700] : [800]) {
    await copyFile(
      `${pkg}/files/${name}-latin-${weight}-normal.woff2`,
      `public/fonts/${name}-${weight}.woff2`,
    )
  }
  await copyFile(`${pkg}/LICENSE`, `public/fonts/${name}-license.txt`)
}
const options = {
  entryPoints: ['src/main.ts', 'src/style.css'],
  bundle: true,
  minify: !watch,
  outdir: 'public',
  platform: 'browser',
  format: 'iife',
  loader: { '.mp3': 'binary' },
  target: ['chrome104', 'safari16', 'firefox104'],
  external: ['./art/*', './fonts/*', './sounds/*'],
  charset: 'utf8',
  legalComments: 'none',
}
if (watch) {
  const dev = await context(options)
  await dev.watch()
  console.log('Watching source files. Open index.html and refresh to see changes.')
} else {
  await build(options)
  const files = { 'index.html': new Uint8Array(await readFile('index.html')) }
  async function add(folder) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      const key = folder + '/' + entry.name
      if (entry.isDirectory()) await add(key)
      else files[key] = new Uint8Array(await readFile(key))
    }
  }
  await add('public')
  const html = portable(files)
  await writeFile('Clover-and-Co.html', html)
  console.log('Standalone HTML ready, ' + (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB.')
  const archive = zipSync(files, { level: 1 })
  await writeFile('Clover-and-Co.zip', archive)
  console.log(
    'Game ready. ' +
      Object.keys(files).length +
      ' files, ' +
      (archive.length / 1048576).toFixed(2) +
      ' MiB portable zip.',
  )
}
