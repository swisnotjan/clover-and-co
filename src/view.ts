import {
  campaignOrders,
  chapterXP,
  chapters,
  isFull,
  items,
  pairKey,
  recipes,
  title,
  visitors,
} from './catalog.ts'
import type { Item } from './catalog.ts'
import { activeRound, currentXP, displays, orders, preview, ready, remainingVisits, styles } from './game.ts'
import { asset } from './assets.ts'
import type { Game, Prop } from './game.ts'
const propActions: Record<Prop, string> = {
  flowers: 'Ruffle the flowers',
  potions: 'Pop the potion cork',
  basket: 'Shake the fruit basket',
  lamp: 'Change the lantern glow',
  'wish-tree': 'Shake the wish tree',
  'star-cake': 'Make a birthday wish',
}

export const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!
export const art = (path: string) => asset('art/' + path + '.webp')
export const picture = (path: string, cls = '', alt = '') =>
  `<img src="${art(path)}" class="${cls}" alt="${alt}" draggable="false">`
export const ui = (name: string, cls = '') => picture('ui/' + name, cls)
export const token = (id: Item, cls = 'piece') => picture('items/' + id, cls)
export const tick =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="m4 13 5 5L20 6"/></svg>'
export const pieceLabel = (id: Item) =>
  `<span class="label ${title(id).length > 8 ? 'long' : ''}">${title(id)}</span>`
export const perPage = 8
export const numPages = (g: Game) => Math.ceil(g.known.length / perPage)
function html(node: HTMLElement, value: string) {
  if (node.dataset.drawn === value) return
  node.dataset.drawn = value
  node.innerHTML = value
}
export function readyIndex(g: Game, id: Item | null) {
  return orders(g).findIndex((o, i) => id === o.item && ready(g, i))
}
export function paintHud(g: Game) {
  const shop = $('#shop')
  shop.classList.toggle('night', g.chapter >= 5)
  const skin = g.decor === 'meadow' ? '' : '-' + g.decor
  for (const [selector, asset] of [
    ['.cloth', 'mat'],
    ['.awning', 'awning'],
  ]) {
    const node = $(selector)
    if (node.dataset.scheme === g.decor) continue
    node.dataset.scheme = g.decor
    if (!skin) {
      node.style.backgroundImage = ''
      continue
    }
    const preloaded = new Image()
    const scheme = g.decor
    preloaded.src = art(asset + skin)
    const apply = () => {
      if (node.dataset.scheme === scheme) node.style.backgroundImage = 'url("' + preloaded.src + '")'
    }
    if (preloaded.complete && preloaded.naturalWidth) apply()
    else preloaded.onload = apply
  }
  document.documentElement.classList.toggle('reduced', g.settings.reduced)
  const display = displays.find(t => t.id === g.display)!
  html(
    $('#decor'),
    (['left', 'right'] as const)
      .map(
        pos =>
          `<button type="button" class="prop ${pos}" data-action="prop" data-art="${display[pos]}" aria-label="${propActions[display[pos]]}">
            ${picture('props/' + display[pos], 'prop-art')}<span class="glint"></span>
          </button>`,
      )
      .join(''),
  )
  $('#balance').textContent =
    g.coins > 9999 ? Math.floor(g.coins / 1000) + 'k' : g.coins.toLocaleString('en-US')
  const canDecorate = styles.some(
    entry => entry.cost > 0 && g.coins >= entry.cost && !g.owned.includes(entry.id),
  )
  $('#coins').classList.toggle('can-decorate', canDecorate)
  $('#coins').setAttribute('aria-label', g.coins + ' coins · Decorate shop')
  $('#level-count').textContent = String(g.chapter + 1)
  // Players who finished the previous festival have more story orders but no
  // more levels. Keep their progress visible until all the guests are served.
  const visits = g.finished && !!activeRound(g)
  const max = visits ? campaignOrders.length : chapterXP(g.chapter)
  const progress = visits ? max - remainingVisits(g) : currentXP(g)
  const group = g.finished
    ? (activeRound(g)?.name ?? 'Festival')
    : 'Group ' + (g.round + 1) + ' of ' + chapters[g.chapter].rounds.length
  $('#level').dataset.tip = (activeRound(g)?.name ?? 'Shop progress') + (g.finished ? '' : ' · ' + group)
  $('#level').setAttribute(
    'aria-label',
    `Level ${g.chapter + 1}, ${progress} of ${max} ${visits ? 'orders' : 'XP'} · ${group} · Shop progress`,
  )
  html(
    $('#group-pips'),
    !g.finished && chapters[g.chapter].rounds.length > 1
      ? chapters[g.chapter].rounds
          .map((_, i) => `<i class="${i < g.round ? 'complete' : i === g.round ? 'current' : ''}"></i>`)
          .join('')
      : '',
  )
  if (visits) $('#xp').innerHTML = ui('heart') + progress + ' / ' + max
  else $('#xp').textContent = g.finished ? 'MAX' : progress + ' / ' + max + ' XP'
  $('#xp-fill').style.width = (progress === 0 ? 0 : Math.round(9 + 91 * (progress / max))) + '%'
  const mastered = g.found.length === recipes.length
  const cover = $<HTMLImageElement>('#journal .tool-icon img')
  const book = art(mastered ? 'ui/grimoire' : 'ui/book')
  if (cover.src !== book) cover.src = book
  $('#journal').classList.toggle('full-book', g.known.length === items.length)
  $('#journal').classList.toggle('master', mastered)
  $('#book-count').textContent = g.known.length + ' / ' + items.length
  $('#journal').setAttribute('aria-label', `Collection · ${g.known.length} of ${items.length} items`)
}

export function paintOrders(g: Game) {
  const strip = $('#customers')
  orders(g).forEach(({ guest, item, coins, needs }, i) => {
    let customer = strip.children[i] as HTMLButtonElement
    if (!customer) {
      customer = document.createElement('button')
      customer.type = 'button'
      customer.dataset.action = 'order'
      customer.dataset.index = String(i)
      strip.append(customer)
    }
    const served = g.served.includes(i)
    const active = ready(g, i)
    const name = visitors[guest]
    const requested = title(item) + (needs ? ' · Made with ' + title(needs) : '')
    const label = served
      ? name + ' · Order complete'
      : active
        ? `Serve ${requested} to ${name}`
        : `${name} wants ${requested} · ${coins} coins`
    customer.className = 'customer' + (served ? ' thanked' : active ? ' ready' : '')
    customer.setAttribute('aria-label', label)
    customer.dataset.guest = guest
    customer.dataset.request = item
    if (needs && !served) customer.dataset.needs = needs
    else delete customer.dataset.needs
    customer.dataset.tip = served ? name + ' says thanks!' : active ? 'Serve ' + requested : requested
    const pin = needs && !active && !served ? `<span class="ingredient-pin">${token(needs)}</span>` : ''
    const reward = active
      ? `<span class="deliver">${tick} Serve</span>`
      : `<span class="reward">${ui('coin')}${coins}</span>`
    html(
      customer,
      `<span class="guest">${picture('guests/' + guest + (served ? '-joy' : ''), 'guest-art')}</span>
      <span class="bubble"><svg aria-hidden="true" class="bubble-tail" viewBox="0 0 30 32" preserveAspectRatio="none"><path fill="#fff5da" d="M23 1 Q18 18 2 24 Q-1 26 4 27 Q20 29 30 23" stroke="#6f391d" stroke-linecap="round" stroke-width="3"/></svg>${served ? ui('heart') : token(item, 'order-item') + pin + reward}</span>`,
    )
  })
}

export function paintBoard(g: Game) {
  for (const [i, id] of g.slots.entries()) {
    const slot = $('#slot-' + i)
    slot.classList.toggle('empty', !id)
    const text = id ? title(id) + ' · Remove' : 'Empty slot · Choose an ingredient'
    slot.setAttribute('aria-label', text)
    if (id) slot.dataset.token = id
    else delete slot.dataset.token
    slot.dataset.tip = id ? title(id) : 'Add an ingredient'
    html(slot, id ? token(id) : '<span class="empty-glyph"></span>')
  }
  const output = $('#result')
  const seen = preview(g)
  const canServe = readyIndex(g, g.result) >= 0
  if (g.result) output.dataset.token = g.result
  else delete output.dataset.token
  output.classList.toggle('has-result', !!g.result)
  output.setAttribute(
    'aria-label',
    g.result ? title(g.result) + ' · Use as ingredient' : seen ? 'Craft ' + title(seen) : 'Mystery result',
  )
  output.dataset.tip = g.result ? title(g.result) : seen ? title(seen) : 'Mystery result'
  html(
    output,
    (seen ? token(seen) : ui('mystery', 'question')) + ui('shine', 'twinkle') + ui('shine', 'twinkle second'),
  )
  const craft = $('#craft')
  const bad = isFull(g.slots) && g.tried.includes(pairKey(g.slots))
  const action = g.result ? (canServe ? 'Serve' : 'Use') : bad ? 'Retry' : 'Craft'
  $('#craft span').textContent = action
  craft.setAttribute('aria-disabled', String(!g.result && !isFull(g.slots)))
  craft.setAttribute('aria-label', action)
  craft.classList.toggle('ready', canServe)
  craft.classList.toggle('first', !g.crafted && !g.tried.length && isFull(g.slots))
  $('#clear').classList.toggle('muted', !g.result && !g.slots.some(Boolean))
}

export function paintTray(g: Game, page: number, unread: Item[]) {
  const start = Math.min(g.known.length - perPage, page * perPage)
  const list = g.known.slice(start, start + perPage)
  const pages = numPages(g)
  const pinned = g.slots.filter(Boolean)
  const shortcut =
    pages > 2
      ? `<button type="button" class="pantry press" data-action="pantry" data-tip="Choose an ingredient" aria-label="Choose an ingredient · Page ${page + 1} of ${pages}"><svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z"/></svg>${page + 1} / ${pages}</button>`
      : ''
  const shelf = $('#tray')
  const focus = shelf.contains(document.activeElement)
    ? (document.activeElement as HTMLElement)?.dataset.cell
    : undefined
  html(
    shelf,
    list
      .map((item, i) => {
        const selected = g.slots.includes(item)
        let extra = selected ? ' chosen' : ''
        if (pinned.length === 1 && !selected) {
          const pair = pairKey([pinned[0]!, item])
          if (g.found.includes(pair)) extra += ' done-pair'
          else if (g.tried.includes(pair)) extra += ' near-miss'
        }
        if (unread.includes(item)) extra += ' new-item'
        return `<button type="button" class="tile${extra}" data-action="pick" data-token="${item}" data-cell="${i}" aria-label="${title(item)}" aria-pressed="${selected}">${token(item)}${pieceLabel(item)}</button>`
      })
      .join(''),
  )
  if (focus)
    shelf.querySelector<HTMLButtonElement>('[data-cell="' + focus + '"]')?.focus({ preventScroll: true })
  const prev = $<HTMLButtonElement>('#prev'),
    next = $<HTMLButtonElement>('#next')
  prev.disabled = next.disabled = pages === 1
  next.classList.toggle(
    'unread',
    unread.some(id => !list.includes(id)),
  )
  html(
    $('#pages'),
    pages > 1
      ? Array.from(
          { length: pages },
          (_, i) =>
            `<button class="dot" data-action="page" data-page="${i}" aria-current="${page === i}" aria-label="Ingredients page ${i + 1}"></button>`,
        ).join('') + shortcut
      : '',
  )
  $('#pages').classList.toggle('many', pages > 8)
}

export function ambience() {
  $('.motes').innerHTML = Array.from({ length: 17 }, (_, i) => {
    const x = (i * 17.64 + 4) % 100,
      y = (i * 37.19 + 11) % 100
    return `<i style="left:${x}%;top:${y}%;animation-delay:-${i * 1.3}s;animation-duration:${(i % 4) + 6}s"></i>`
  }).join('')
}
