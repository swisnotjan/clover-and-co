// Make a self-contained edition for copying to a computer without Node or a server.
// Blobs keep the same tiny URLs for repeated uses of a sprite, even in the recipe book.
const mediaTypes = { webp: 'image/webp', png: 'image/png', mp3: 'audio/mpeg', woff2: 'font/woff2' }

function mountAssets(files, css) {
  const cache = new Map()
  function url(path) {
    if (cache.has(path)) return cache.get(path)
    const [mime, encoded] = files[path]
    let bytes
    if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(encoded)
    else {
      const binary = atob(encoded)
      bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    }
    const asset = URL.createObjectURL(new Blob([bytes], { type: mime }))
    cache.set(path, asset)
    delete files[path]
    return asset
  }
  window.cloverFile = url
  const style = document.createElement('style')
  style.textContent = css.replace(
    /url\((["']?)\.\/([^"')]+)\1\)/g,
    (_, quote, path) => 'url("' + url(path) + '")',
  )
  document.head.append(style)
  for (const node of document.querySelectorAll('[data-file]')) {
    node.setAttribute(node.tagName === 'LINK' ? 'href' : 'src', url(node.dataset.file))
    node.removeAttribute('data-file')
  }
  document.currentScript.remove()
}

export function portable(files) {
  const read = path => Buffer.from(files[path]).toString('utf8')
  const bundle = {}
  const licenses = []
  for (const [path, data] of Object.entries(files)) {
    if (path.endsWith('-license.txt')) licenses.push(read(path))
    const mime = mediaTypes[path.split('.').pop()]
    if (mime) bundle[path.replace(/^public\//, '')] = [mime, Buffer.from(data).toString('base64')]
  }
  const install = `(${mountAssets.toString()})(${JSON.stringify(bundle)},${JSON.stringify(read('public/style.css'))});`
  const scripts = [install, read('public/main.js')]
    .map(code => '<script>' + code.replace(/<\/script/gi, '<\\/script') + '</script>')
    .join('\n')
  const html = read('index.html')
    .replace(/ *<link rel="(?:preload|stylesheet)"[^>]+>\s*/g, '')
    .replace(/<script defer src="\.\/public\/main\.js(?:\?v=\d+)?"><\/script>/, '')
    .replace(/(?:src|href)="\.\/public\/([^"]+)"/g, (_, path) => {
      if (!bundle[path]) throw new Error('Missing inline image ' + path)
      return 'data-file="' + path + '"'
    })
    .replace(
      '</body>',
      () =>
        `<script type="text/plain" id="font-licenses">${licenses.join('\n\n')}</script>\n${scripts}\n</body>`,
    )
  return html
}
