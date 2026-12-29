import { byPair, isFull, items, recipes, title, visitors } from './catalog.ts'
import type { Item, Pair, Recipe } from './catalog.ts'
import {
  activeRound,
  buy,
  choose,
  clearBoard,
  craft,
  decorations,
  nextSecret,
  newUse,
  orders,
  plan,
  ready,
  serve,
  setPair,
  startGame,
  styles,
  suggestion,
  currentXP,
} from './game.ts'
import type { Game, Style, TimeOfDay } from './game.ts'
import {
  $,
  ambience,
  art,
  numPages,
  paintBoard,
  paintHud,
  paintOrders,
  paintTray,
  perPage,
  readyIndex,
} from './view.ts'
import * as panels from './panels.ts'
import { Effects, center, sleep } from './fx.ts'
import { Soundtrack } from './audio.ts'
import { Counter } from './counter.ts'
import { bindDrag } from './pointer.ts'
import { changedShop, download, key, pickSave, restoreShop, saveShop } from './storage.ts'

let game = restoreShop()
// The opening combination is a demonstration. A first shelf tap can also
// start a fresh pair, even when it matches one of the two staged tokens.
const openingPair = () =>
  !game.crafted && !game.tried.length && game.slots[0] === 'sprout' && game.slots[1] === 'water'
let staged = openingPair()
let carried: Item | null = null
let page = 0
let lock = false
let keyboardNav = false
let syncTimer = 0
let storageOk = true
let unread: Item[] = []
let pendingImport: Game | null = null
let filter: panels.Filter = 'All'
let query = ''
let gridOffset = 0
let openSlot: 0 | 1 | undefined
let rememberedFocus: HTMLElement | null = null
let toastTimer = 0
let tipTimer = 0
let revealTimer = 0
let generation = 0
let tip: HTMLElement | null = null
const remembered = { music: 42, effects: 70 }
const shop = $('#shop')
const veil = $('#veil')
const dialog = $('#dialog')
const fx = new Effects()
const sound = new Soundtrack(game.settings, game.chapter >= 5)
const counter = new Counter(sound, fx)
const modal = () => !veil.hidden
const delay = (ms: number) => (fx.reduced ? Promise.resolve() : sleep(ms))
const source = (item: Item) => art('items/' + item)
const guest = (i: number) => $('#customers').children[i] as HTMLElement
const tokenOnTray = (id: Item) => document.querySelector<HTMLElement>('#tray [data-token="' + id + '"]')
const slot = (i: number) => $('#slot-' + i)

function save(reset = false) {
  storageOk = saveShop(game, reset)
  if (!storageOk) queueSync()
}
function queueSync() {
  window.clearTimeout(syncTimer)
  syncTimer = window.setTimeout(sync, 80)
}
function sync() {
  if (lock) {
    queueSync()
    return
  }
  const latest = changedShop()
  if (!latest) return
  cancelDrag()
  window.clearTimeout(revealTimer)
  if (modal()) {
    veil.hidden = true
    shop.inert = false
    delete veil.dataset.panel
    dialog.replaceChildren()
    rememberedFocus = null
  }
  counter.clear()
  game = latest
  staged = openingPair()
  carried = null
  storageOk = true
  unread = []
  paint()
  sound.update(game.settings)
  if (game.endingPending) showEndingIfPending()
  else message('Shop updated in another tab')
}
function tray() {
  page = Math.min(numPages(game) - 1, Math.max(0, page))
  paintTray(game, page, unread)
}
function board() {
  paintBoard(game)
  tray()
}
function paint() {
  fx.reduced = game.settings.reduced
  paintHud(game)
  paintOrders(game)
  board()
}
function live(message: string) {
  $('#live').textContent = message
}
function hideTip() {
  window.clearTimeout(tipTimer)
  tip?.remove()
  tip = null
}
function message(text: string, ms = 1750) {
  const box = $('#toast')
  window.clearTimeout(toastTimer)
  box.textContent = text
  box.classList.add('show')
  toastTimer = window.setTimeout(() => box.classList.remove('show'), ms)
}

function open(panel: string, content: string) {
  counter.clear()
  hideTip()
  cancelDrag()
  window.clearTimeout(revealTimer)
  $('#toast').classList.remove('show')
  if (!modal()) rememberedFocus = document.activeElement as HTMLElement
  const keep = modal() && veil.dataset.panel === panel
  const top = keep ? dialog.querySelector('.scroll')?.scrollTop : 0
  shop.inert = true
  veil.hidden = false
  veil.dataset.panel = panel
  dialog.innerHTML = content
  if (keep) {
    dialog.querySelector<HTMLElement>('.sheet')?.style.setProperty('animation', 'none')
    if (top) dialog.querySelector('.scroll')!.scrollTop = top
  }
  dialog.focus({ preventScroll: true })
}
function welcomeVisitors() {
  if (fx.reduced) return
  for (const [i, child] of Array.from($('#customers').children).entries()) {
    child.animate(
      [
        { translate: '0 12%', opacity: 0 },
        { translate: '0 -4%', opacity: 1, offset: 0.58 },
        { translate: '0 0' },
      ],
      {
        duration: 400,
        delay: i * 74,
        fill: 'backwards',
        easing: 'ease-out',
      },
    )
  }
}
function close() {
  if (!modal()) return
  const panel = veil.dataset.panel
  window.clearTimeout(revealTimer)
  veil.hidden = true
  shop.inert = false
  delete veil.dataset.panel
  dialog.replaceChildren()
  if (rememberedFocus?.isConnected) rememberedFocus.focus({ preventScroll: true })
  rememberedFocus = null
  if (panel === 'discovery') {
    finishReveal(true)
    return
  }
  if (panel === 'levelup' || panel === 'ending') welcomeVisitors()
  if (panel === 'levelup') {
    fx.bounce($('#level'))
    for (const id of activeRound(game)!.stock) {
      const cell = tokenOnTray(id)
      if (cell) fx.bounce(cell)
    }
  }
  if (panel === 'ending' && game.endingPending) {
    game.endingPending = false
    save()
    message(
      game.returning.length
        ? 'New visits · Craft each request to order'
        : 'Fresh orders · Craft each request again',
      3100,
    )
  }
  if (panel === 'complete' || panel === 'mastery') fx.bounce($('#journal'))
}

function journal(keep = false, picking = false) {
  if (!keep) {
    filter = 'All'
    query = ''
    gridOffset = 0
  }
  open(picking ? 'pantry' : 'collection', panels.collection(game, filter, picking))
  const search = $<HTMLInputElement>('.search input')
  search.value = query
  refreshGrid()
  if (picking && matchMedia('(pointer:fine)').matches) search.focus({ preventScroll: true })
}
function refreshGrid() {
  const grid = $('#book-grid')
  grid.innerHTML = panels.collectionGrid(game, filter, query, veil.dataset.panel === 'pantry')
  grid.scrollTop = gridOffset
}
function changePage(to: number) {
  const n = numPages(game)
  if (n <= 1) return
  const next = (to + n) % n
  if (next === page) return
  const direction = next > page ? 1 : -1
  page = next
  hideTip()
  unread = unread.filter(
    id =>
      !game.known
        .slice(
          Math.min(page * perPage, game.known.length - perPage),
          Math.min((page + 1) * perPage, game.known.length),
        )
        .includes(id),
  )
  tray()
  sound.play('pages')
  if (!fx.reduced)
    $('#tray').animate(
      [
        { opacity: 0.42, translate: `${direction * 8}px 0` },
        { opacity: 1, translate: '0 0' },
      ],
      { duration: 180, easing: 'ease-out' },
    )
  live(`Ingredient shelf ${page + 1} of ${n}`)
}
function clear() {
  if (!game.slots.some(Boolean) && !game.result) return
  staged = false
  carried = null
  sound.play('swish')
  clearBoard(game)
  board()
  save()
  live('Table cleared')
  if (!fx.reduced)
    $('#clear').animate(
      [
        { rotate: '0deg' },
        { rotate: '-28deg', translate: '-18px 0' },
        { rotate: '11deg' },
        { rotate: '0deg' },
      ],
      { duration: 330 },
    )
}
function pick(item: Item, index?: 0 | 1, fly = true) {
  if (!game.known.includes(item)) return
  // A just-crafted intermediate is already in the first circle. Re-selecting
  // its newly unlocked shelf tile keeps it there for the next ingredient.
  const confirm = carried === item && index === undefined && game.slots[0] === item && !game.slots[1]
  carried = null
  if (confirm) {
    sound.play('pick')
    fx.bounce(slot(0))
    return
  }
  const origin = tokenOnTray(item)
  const before = origin ? center(origin) : null
  if (staged && index === undefined) clearBoard(game)
  staged = false
  const who = choose(game, item, index)
  if (who === undefined) return
  unread = unread.filter(id => id !== item)
  board()
  save()
  if (!game.slots[who]) {
    sound.play('pick')
    return
  }
  sound.play('put')
  const target = slot(who)
  if (fly && before) fx.fly(source(item), before, center(target), target.clientWidth * 0.53, 225, 0, 0.92, 33)
  fx.bounce(target, 1.08)
  live(title(item) + (isFull(game.slots) ? ' · Ready to craft' : ' selected'))
}
function remove(which: number) {
  const id = game.slots[which]
  if (!id) {
    openSlot = which as 0 | 1
    sound.play('pages')
    journal(false, true)
    return
  }
  staged = false
  carried = null
  game.slots[which] = null
  sound.play('pick')
  board()
  save()
  const cell = tokenOnTray(id)
  if (cell)
    fx.fly(source(id), center(slot(which)), center(cell), slot(which).clientWidth * 0.58, 220, 0, 0.65, 20)
}
function place(pair: Pair) {
  if (!setPair(game, pair)) return
  staged = false
  carried = null
  board()
  save()
  sound.play('put')
  fx.bounce(slot(0))
  fx.bounce(slot(1))
  fx.bounce($('#craft'), 1.06)
}
function focusItem(item: Item) {
  // When coming from the book, keep a single ingredient already on the mat.
  if (isFull(game.slots)) clearBoard(game)
  if (!game.slots.includes(item)) pick(item, game.slots[0] ? 1 : 0, false)
  else {
    board()
    fx.bounce(slot(game.slots.indexOf(item)))
  }
}
function finishReveal(discovery: boolean) {
  const item = game.result
  if (!item) return
  const start = center($('#result'))
  if (discovery) {
    const target = tokenOnTray(item) ?? $('#journal')
    fx.fly(source(item), start, center(target), $('#result').clientWidth * 0.56, 420, 0, 0.42, 55)
    fx.bounce($('#book-count'))
  }
  // Carry intermediates forward so a chain takes just one new choice per step.
  const intermediate = orders(game).some(
    ({ item: wanted }, i) =>
      !game.served.includes(i) &&
      !ready(game, i) &&
      plan(game, wanted, game.finished)?.[0]?.pair.includes(item),
  )
  const readyAt = readyIndex(game, item)
  if (readyAt >= 0) {
    const bubble = guest(readyAt).querySelector('.bubble')!
    fx.bounce(bubble)
    fx.burst(center(bubble), 9, 0.52, true)
    fx.bounce($('#craft'), 1.08)
    live(title(item) + ' ready · Serve ' + visitors[orders(game)[readyAt].guest])
  } else if (intermediate || (item === 'herb' && game.known.length === 9)) {
    choose(game, item, 0)
    carried = item
    board()
    save()
    fx.fly(source(item), start, center(slot(0)), slot(0).clientWidth * 0.64, 275, 0, 0.94, 40)
    fx.bounce(slot(0), 1.05)
    if (item === 'herb' && game.known.length === 9) {
      const sun = tokenOnTray('sun')
      if (sun) fx.bounce(sun)
      message('Try Herb + Sun', 2300)
    }
  }
  if (game.known.length === items.length && !game.albumComplete) {
    game.albumComplete = true
    save()
    open('complete', panels.completeAlbum())
    sound.play('rank')
    fx.confetti()
  }
}

async function mix() {
  if (lock || modal()) return
  hideTip()
  if (game.result) {
    const who = readyIndex(game, game.result)
    if (who >= 0) await deliver(who)
    else pick(game.result, 0, false)
    return
  }
  if (!isFull(game.slots)) {
    const missing = game.slots.findIndex(id => !id)
    fx.bounce(slot(missing), 1.12)
    message(game.slots.every(id => !id) ? 'Pick two ingredients' : 'Pick one more ingredient')
    return
  }
  lock = true
  staged = false
  const action = ++generation
  const [a, b] = game.slots
  const point = center($('#result'))
  const outcome = craft(game)!
  save()
  const speed = !outcome.success ? 235 : outcome.discovery ? 345 : 245
  if (!fx.reduced) {
    ;[a, b].forEach((id, i) => {
      const element = slot(i)
      const origin = center(element)
      const destination = outcome.success ? point : center($('.recipe .plus'))
      fx.fly(source(id), origin, destination, element.clientWidth * 0.75, speed, i * 25, 0.38, i ? 30 : 62)
      element.querySelector('.piece')?.animate(
        [
          { opacity: 1, scale: '1' },
          { opacity: 0.2, scale: '.65' },
        ],
        { duration: 170, fill: 'forwards' },
      )
    })
  }
  sound.play('mix')
  await delay(speed)
  if (action !== generation) return
  for (const node of document.querySelectorAll('.slot .piece')) node.getAnimations().forEach(a => a.cancel())
  if (!outcome.success) {
    board()
    fx.shake($('#mat'))
    sound.play('nope')
    fx.burst(center($('.recipe .plus')), 7, 0.4)
    message('No match · Try another pair', 1350)
    lock = false
    return
  }
  const { item, discovery, firstPair } = outcome
  if (discovery) unread.push(item)
  paint()
  fx.burst(point, discovery ? 35 : 18, 0.78)
  fx.bounce($('#result'))
  live((discovery ? 'New discovery! ' : 'Made ') + title(item))
  if (discovery) {
    await delay(115)
    sound.play('discover')
    open('discovery', panels.discovery(item, [a, b]))
    fx.burst(center($('.hero-icon')), 65, 1.55)
    revealTimer = window.setTimeout(
      () => {
        if (veil.dataset.panel === 'discovery') close()
      },
      fx.reduced ? 1850 : 2200,
    )
  } else {
    if (firstPair) {
      sound.play('bell')
      message('New recipe · ' + title(item))
    }
    finishReveal(false)
    if (firstPair && game.found.length === recipes.length) showMastery()
  }
  lock = false
}

async function deliver(i: number) {
  if (lock || !ready(game, i)) return
  lock = true
  hideTip()
  const prev = orders(game)[i]
  const origin = center(guest(i).querySelector('.bubble')!)
  const dest = center(guest(i).querySelector('.guest')!)
  const sourcePos =
    game.result === prev.item ? center($('#result')) : center(tokenOnTray(prev.item) ?? $('#journal'))
  const oldXP = currentXP(game)
  const sale = serve(game, i)!
  save()
  fx.fly(source(prev.item), sourcePos, origin, guest(i).clientWidth * 0.26, 340, 0, 0.8, 45)
  await delay(265)
  const { receipt, transition } = sale
  if (!transition) paintOrders(game)
  else {
    const node = guest(i)
    node.className = 'customer thanked'
    node.querySelector('img')!.src = art('guests/' + prev.guest + '-joy')
    node.querySelector('.bubble')!.innerHTML = `<img src="${art('ui/heart')}" alt="">`
  }
  paintBoard(game)
  fx.bounce(guest(i).querySelector('.guest')!)
  fx.burst(dest, 14, 0.72, true)
  const width = Math.max(22, Math.min(43, guest(i).clientWidth * 0.14))
  for (let n = 0; n < 6; n++)
    fx.fly(
      art('ui/coin'),
      { x: origin.x + (Math.random() - 0.5) * 68, y: origin.y + (Math.random() - 0.5) * 26 },
      center($('#coins img')),
      width,
      510,
      n * 48,
      0.69,
      66,
    )
  if (receipt.xp) fx.fly(art('ui/level'), origin, center($('#level-count')), width + 3, 530, 50, 0.8, 58)
  sound.play('coins')
  if (transition === 'next' || transition === 'finale') {
    $('#xp-fill').style.width = '100%'
    $('#xp').textContent = oldXP + receipt.xp + ' / ' + (oldXP + receipt.xp) + ' XP'
  }
  message(`+${receipt.coins} coins${receipt.xp ? '   ·   +' + receipt.xp + ' XP' : ''}`, 1200)
  await delay(540)
  if (transition === 'next' || transition === 'round') {
    const stock = activeRound(game)!.stock
    if (stock.length) {
      unread = [...stock]
      page = numPages(game) - 1
    }
    carried = null
  }
  paint()
  fx.bounce($('#coins'), 1.08)
  fx.bounce($('.level-badge'), 1.09)
  if (transition) {
    const celebrate = transition === 'finale' || transition === 'reunion'
    sound.play(transition === 'next' ? 'rank' : celebrate ? 'victory' : 'bell')
    if (transition === 'next') open('levelup', panels.levelUp(game))
    if (celebrate) open('ending', panels.ending(game))
    if (transition === 'round' || transition === 'bonus') {
      const visit = activeRound(game)
      const intro = visit?.name ?? 'Three new orders'
      const stock = !game.finished && visit?.stock.length ? '  ·  +' + visit.stock.map(title).join(' & ') : ''
      message(intro + stock, 2200)
      welcomeVisitors()
      if (transition === 'round')
        for (const id of visit!.stock) {
          const cell = tokenOnTray(id)
          if (cell) fx.bounce(cell)
        }
    } else fx.confetti(celebrate ? 185 : 65)
  }
  lock = false
}

function showMastery() {
  open('mastery', panels.mastery())
  sound.play('victory')
  fx.confetti(145)
}
function secret(item?: Item) {
  if (game.found.length === recipes.length) {
    showMastery()
    return
  }
  const next = nextSecret(game, item)
  if (next) showHint(next.result, false, next, true)
  else message(item ? 'Keep exploring to unlock more pairs' : 'More recipes at the next level')
}
function showHint(item?: Item, revealed = false, chosen?: Recipe, extra = false) {
  const target = item ?? suggestion(game)
  if (!target) {
    const who = orders(game).findIndex((_, i) => ready(game, i))
    if (who >= 0) {
      message('Tap a glowing order to serve')
      fx.bounce(guest(who).querySelector('.bubble')!)
      return
    }
    secret()
    return
  }
  const route = plan(game, target, game.finished || game.keepsakes.includes(target))
  const r = chosen ?? route?.[0]
  if (!r) {
    message(route ? 'Ready to serve' : 'More ingredients will arrive soon')
    return
  }
  open('hint', panels.hintInfo(game, target, r, revealed, extra))
}
function visitor(i: number) {
  if (ready(game, i)) return void deliver(i)
  if (game.served.includes(i)) {
    const node = guest(i).querySelector('.guest')!
    sound.play('bell')
    fx.bounce(node)
    fx.burst(center(node), 8, 0.48, true)
    return
  }
  sound.play('click')
  open('order', panels.orderInfo(game, orders(game)[i]))
}

function applySettings() {
  paintHud(game)
  fx.reduced = game.settings.reduced
  sound.update(game.settings)
  save()
}
function replaceShop(next: Game) {
  close()
  game = next
  staged = openingPair()
  carried = null
  page = 0
  unread = []
  save(true)
  paint()
  sound.update(game.settings)
  showEndingIfPending()
}
function showEndingIfPending() {
  if (game.finished && game.endingPending) open('ending', panels.ending(game))
}

function handleButton(el: HTMLElement) {
  if (lock) return
  const d = el.dataset
  const a = d.action
  if (!a) return
  const item = (d.id ?? d.token) as Item
  if (
    [
      'settings',
      'progress',
      'boutique',
      'help',
      'reset',
      'motion',
      'lighting',
      'filter',
      'inspect',
      'export',
      'import',
      'item-hint',
      'reveal-hint',
      'hint',
    ].includes(a)
  )
    sound.play('click')
  switch (a) {
    case 'prop':
      counter.press(el, game.display)
      break
    case 'pick':
      pick(item)
      break
    case 'slot':
      remove(Number(d.slot))
      break
    case 'result':
      if (game.result) pick(game.result, 0, false)
      else if (isFull(game.slots)) void mix()
      else showHint()
      break
    case 'craft':
      void mix()
      break
    case 'clear':
      clear()
      break
    case 'order':
      visitor(Number(d.index))
      break
    case 'previous':
      changePage(page - 1)
      break
    case 'next':
      changePage(page + 1)
      break
    case 'page':
      changePage(Number(d.page))
      break
    case 'pantry':
      openSlot = undefined
      sound.play('pages')
      journal(false, true)
      break
    case 'select-ingredient':
      close()
      if (openSlot !== undefined) pick(item, openSlot, false)
      else focusItem(item)
      openSlot = undefined
      break
    case 'journal':
      sound.play('pages')
      journal()
      break
    case 'filter':
      filter = d.filter as panels.Filter
      gridOffset = 0
      for (const button of dialog.querySelectorAll<HTMLElement>('.tab'))
        button.setAttribute('aria-pressed', String(button === el))
      refreshGrid()
      break
    case 'inspect':
      gridOffset = $('#book-grid').scrollTop
      open('detail', panels.detail(game, item))
      break
    case 'journal-back':
      journal(true)
      break
    case 'use-item':
      close()
      focusItem(item)
      break
    case 'hint':
      showHint()
      break
    case 'use-hint': {
      sound.play('pages')
      const use = newUse(game, item)
      if (use) showHint(use.result, false, use, true)
      break
    }
    case 'secret':
      sound.play('pages')
      secret(item)
      break
    case 'album':
      open('complete', panels.completeAlbum())
      sound.play('rank')
      fx.confetti()
      break
    case 'item-hint':
      showHint(item)
      break
    case 'reveal-hint':
      showHint(item, true, byPair.get(d.key!), d.extra === '1')
      break
    case 'load-recipe': {
      const r = byPair.get(d.key!)
      if (r) {
        close()
        place(r.pair)
      }
      break
    }
    case 'settings':
      open('settings', panels.settings(game, storageOk))
      break
    case 'help':
      open('help', panels.help())
      break
    case 'progress':
      open('progress', panels.progress(game))
      break
    case 'ending':
      if (game.finished) {
        open('ending', panels.ending(game))
        sound.play('victory')
        fx.confetti()
      }
      break
    case 'boutique':
      open('boutique', panels.boutique(game))
      for (const row of decorations) {
        if (row.id === 'meadow') continue
        const sample = new Image()
        sample.src = art('mat-' + row.id)
      }
      break
    case 'buy': {
      const id = d.style as Style
      const style = styles.find(it => it.id === id)!
      const owned = game.owned.includes(id)
      if (id === 'festival' && !game.finished) {
        fx.shake(el)
        sound.play('nope')
        message('Finish the Starlight Festival to unlock')
        break
      }
      if (!buy(game, id)) {
        const needed = style.cost - game.coins
        fx.shake(el)
        sound.play('nope')
        message(`${needed} more ${needed === 1 ? 'coin' : 'coins'} needed`)
        break
      }
      save()
      paintHud(game)
      sound.play(owned ? 'put' : 'coins')
      open('boutique', panels.boutique(game))
      const target = $('[data-style="' + id + '"]')
      fx.burst(center(target), 20, 0.52)
      fx.bounce(target, 1.05)
      break
    }
    case 'mute': {
      const which = d.name as 'music' | 'effects'
      if (game.settings[which]) {
        remembered[which] = game.settings[which]
        game.settings[which] = 0
      } else game.settings[which] = remembered[which]
      applySettings()
      open('settings', panels.settings(game, storageOk))
      sound.play('click')
      break
    }
    case 'motion':
      game.settings.reduced = !game.settings.reduced
      el.setAttribute('aria-checked', String(game.settings.reduced))
      applySettings()
      break
    case 'lighting':
      game.settings.day = d.value as TimeOfDay
      dialog
        .querySelectorAll<HTMLElement>('[data-action=lighting]')
        .forEach(node => node.setAttribute('aria-pressed', String(node === el)))
      applySettings()
      break
    case 'export':
      download(game)
      break
    case 'import':
      pickSave(g => {
        if (!g) {
          message('That save could not be read')
          return
        }
        pendingImport = g
        open('import', panels.ask(false))
      })
      break
    case 'import-confirm':
      if (pendingImport) {
        replaceShop(pendingImport)
        pendingImport = null
        message('Shop restored')
      }
      break
    case 'reset':
      open('reset', panels.ask(true))
      break
    case 'reset-confirm': {
      const initial = startGame()
      initial.settings = { ...game.settings }
      replaceShop(initial)
      sound.play('bell')
      break
    }
    case 'close':
      close()
      break
  }
}
function enterGame() {
  ambience()
  paint()
  save()
  // Keep the first exchange and level change free of decoding stutters.
  const paths = [
    'ribbon',
    'ui/heart',
    'ui/medal',
    'guests/bear-joy',
    'guests/bunny-joy',
    'guests/fox-joy',
    'items/herb',
    'items/flour',
    'items/clay',
    'effects/bee',
    'effects/dragon',
    'effects/white',
    'effects/leaf',
    'effects/cork',
    'effects/bubble',
    'effects/aqua',
  ]
  for (const path of paths) {
    const img = new Image()
    img.src = art(path)
  }
  // Gradually warm the journal so its first page and silhouettes appear together.
  const remaining = items.filter(id => !game.known.includes(id))
  const warm = () => {
    if (!remaining.length || document.hidden) return
    for (const id of remaining.splice(0, 4)) {
      const img = new Image()
      img.fetchPriority = 'low'
      img.src = source(id)
    }
    window.setTimeout(warm, 100)
  }
  window.setTimeout(warm, 850)
  if (!storageOk) message('Storage unavailable · Export in Settings', 3500)
  else if (game.finished && activeRound(game)) message('Festival visits · ' + activeRound(game)!.name, 3000)
  showEndingIfPending()
}

const cancelDrag = bindDrag(
  shop,
  () => !lock && !modal(),
  () => {
    hideTip()
    sound.play('pick')
  },
  (drag, land) => {
    const origin = drag.owner
    const id = drag.token
    if (land?.matches('.customer')) {
      const i = Number(land.dataset.index)
      if (orders(game)[i].item === id && ready(game, i)) void deliver(i)
      else {
        sound.play('nope')
        fx.shake(land.querySelector('.bubble')!)
        message(game.served.includes(i) ? 'Already served' : 'They want ' + title(orders(game)[i].item))
      }
      return
    }
    if (land && land !== origin) {
      if (land.matches('#clear') || (land.matches('#inventory') && !origin.matches('.tile'))) {
        if (origin.matches('.slot')) remove(Number(origin.dataset.slot))
        else if (origin.matches('#result')) clear()
        return
      }
      if (land.matches('.slot')) {
        const index = Number(land.dataset.slot) as 0 | 1
        const other = game.slots[index]
        if (other && other !== id && (!game.slots[1 - index] || game.slots[1 - index] === id)) {
          setPair(game, [other, id])
          board()
          void mix()
          return
        }
        if (origin.matches('.slot')) game.slots[Number(origin.dataset.slot)] = null
        pick(id, index, false)
        return
      }
      if (land.matches('#mat') || (land.matches('#result') && !land.dataset.token)) {
        if (origin.matches('.slot')) {
          if (land.matches('#result') && isFull(game.slots)) void mix()
          return
        }
        // A drop anywhere on the cloth fills the free circle. The first drop
        // starts a new pair when the mat already shows a complete combination.
        if (isFull(game.slots)) clearBoard(game)
        const already = game.slots.indexOf(id)
        if (already >= 0) fx.bounce(slot(already))
        else pick(id, game.slots[0] ? 1 : 0, false)
        return
      }
      if (land.dataset.token && id !== land.dataset.token) {
        if (setPair(game, [id, land.dataset.token as Item])) {
          board()
          void mix()
          return
        }
      }
    }
    fx.fly(source(id), drag.last, center(origin), drag.image.clientWidth, 195, 0, 0.8, 10)
  },
)

window.addEventListener('storage', e => {
  if (e.key === key) queueSync()
})
// File origins can share a save without dispatching cross-tab storage events,
// especially after a reload. Only compare strings while the shop is visible.
if (location.protocol === 'file:')
  window.setInterval(() => {
    if (!document.hidden && !lock && storageOk) sync()
  }, 2000)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) sync()
})
window.addEventListener('focus', sync)
window.addEventListener('pageshow', sync)
window.addEventListener(
  'pointerdown',
  () => {
    keyboardNav = false
    sync()
    sound.unlock()
    hideTip()
  },
  true,
)
window.addEventListener('click', e => {
  if (lock || !(e.target instanceof Element)) return
  const button = e.target.closest<HTMLElement>('[data-action]')
  if (button) {
    handleButton(button)
    return
  }
  if (e.target === veil || veil.dataset.panel === 'discovery') close()
})
document.addEventListener('input', e => {
  const input = e.target as HTMLInputElement
  if (input.type === 'search') {
    query = input.value
    gridOffset = 0
    refreshGrid()
    return
  }
  if (input.id === 'music' || input.id === 'effects') {
    const amount = input.valueAsNumber
    game.settings[input.id] = amount
    if (amount) remembered[input.id] = amount
    input.style.setProperty('--pct', amount + '%')
    dialog.querySelector('[data-name="' + input.id + '"]')?.setAttribute('aria-pressed', String(amount > 0))
    sound.update(game.settings)
    save()
  }
})
document.addEventListener('change', e => {
  if ((e.target as HTMLElement).id === 'effects') sound.play('pick')
})
document.addEventListener('contextmenu', e => {
  if (e.target instanceof Element && e.target.closest('#shop')) e.preventDefault()
})

window.addEventListener('keydown', e => {
  if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return
  if (!lock && !e.repeat) sync()
  sound.unlock()
  if (lock || e.repeat) return
  if (e.key === 'Tab') keyboardNav = true
  if (modal()) {
    if (e.key === 'Enter' && e.target instanceof HTMLInputElement && e.target.type === 'search') {
      e.preventDefault()
      const term = e.target.value.trim().toLowerCase()
      if (!term) return
      const entries = Array.from(dialog.querySelectorAll<HTMLButtonElement>('.entry:not(:disabled)'))
      // An exact title wins over longer names such as Cream and Ice cream.
      // Leave ambiguous partial matches on screen so the player can choose.
      const match =
        entries.length === 1
          ? entries[0]
          : entries.find(el => title(el.dataset.id as Item).toLowerCase() === term)
      match?.click()
      return
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
      return
    }
    if (e.key === 'Tab') {
      const options = dialog.querySelectorAll<HTMLElement>('button:not(:disabled),input')
      const first = options[0],
        last = options[options.length - 1]
      if (!first) {
        e.preventDefault()
        return
      }
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    if ((e.key === ' ' || e.key === 'Enter') && document.activeElement === dialog) {
      if (['discovery', 'levelup', 'ending', 'complete', 'mastery'].includes(veil.dataset.panel!)) {
        e.preventDefault()
        close()
      }
    }
    return
  }
  if (e.key === 'Escape') {
    clear()
    return
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault()
    changePage(page + (e.key === 'ArrowRight' ? 1 : -1))
    return
  }
  if (/^[1-8]$/.test(e.key)) {
    e.preventDefault()
    keyboardNav = false
    const cell = $('#tray').children[Number(e.key) - 1] as HTMLElement
    if (cell?.dataset.token) pick(cell.dataset.token as Item)
  } else if (e.key === ' ' || e.key === 'Enter') {
    if (document.activeElement?.tagName === 'BUTTON' && (keyboardNav || e.key === 'Enter')) return
    e.preventDefault()
    void mix()
  } else if (e.key === '/') {
    e.preventDefault()
    openSlot = undefined
    sound.play('pages')
    journal(false, true)
  } else if (e.key.toLowerCase() === 'h') showHint()
  else if (e.key.toLowerCase() === 'b') {
    sound.play('pages')
    journal()
  } else if (e.key === '?') open('help', panels.help())
})
let wheelAt = -500
$('#inventory').addEventListener(
  'wheel',
  e => {
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    if (Math.abs(delta) < 4 || performance.now() - wheelAt < 240 || lock || modal()) return
    changePage(page + Math.sign(delta))
    wheelAt = performance.now()
  },
  { passive: true },
)
shop.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse' || modal() || lock || e.buttons || !(e.target instanceof Element)) return
  const node = e.target.closest<HTMLElement>('[data-tip],#level,#coins,#clear,#settings')
  if (!node) return
  const text =
    node.dataset.tip ||
    (
      {
        level: 'Shop progress',
        coins: 'Decorate shop',
        settings: 'Settings',
        clear: 'Clear table',
      } as Record<string, string>
    )[node.id]
  if (!text) return
  hideTip()
  tipTimer = window.setTimeout(() => {
    if (!node.matches(':hover') || modal() || lock || shop.querySelector('.dragging')) return
    const box = node.getBoundingClientRect()
    tip = document.createElement('span')
    tip.className = 'tip'
    tip.textContent = text
    tip.setAttribute('aria-hidden', 'true')
    document.body.append(tip)
    const w = tip.clientWidth / 2 + 12
    tip.style.left = Math.max(w, Math.min(innerWidth - w, box.x + box.width / 2)) + 'px'
    tip.style.top =
      (box.top > 90 && node.id !== 'level' && node.id !== 'coins' ? box.y - 22 : box.bottom + 25) + 'px'
  }, 650)
})
shop.addEventListener('pointerout', hideTip)
enterGame()
