import {
  byResult,
  campaignOrders,
  categories,
  category,
  chapters,
  items,
  kind,
  pairKey,
  recipes,
  title,
  visitors,
} from './catalog.ts'
import type { Category, Item, Order, Pair, Recipe } from './catalog.ts'
import {
  activeRound,
  decorations,
  displays,
  nextSecret,
  orders,
  remainingVisits,
  newUse,
  servedCount,
  totalXP,
  unlockNote,
} from './game.ts'
import type { Game } from './game.ts'
import { art, picture, tick, token, ui } from './view.ts'

export const action = (name: string, label: string, cls = 'primary', extra = '') =>
  `<button type="button" class="press action ${cls}" data-action="${name}" ${extra}>${label}</button>`
const close = action(
  'close',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4.25" stroke-linecap="round"><path d="M5 5l14 14m0-14L5 19"/></svg>',
  'x',
  'aria-label="Close"',
)
const back = (where: string) => action(where, ui('arrow'), 'back', 'aria-label="Back"')
const frame = (heading: string, body: string, cls = '', previous = '') =>
  `<div class="sheet ${cls}"><div class="sheet-wrap"><div class="scroll">${body}</div></div>
  <h2 class="wood-title" id="dialog-title">${heading}</h2>${close}${previous ? back(previous) : ''}</div>`
const ribbon = (s: string) => `<h2 class="ribbon" id="dialog-title"><span>${s}</span></h2>`
const chip = (item: Item, hidden = false) =>
  `<span class="chip">${hidden ? ui('mystery') : token(item)}<small>${hidden ? '?' : title(item)}</small></span>`
const smallPair = (pair: Pair) =>
  `<span class="pair">${token(pair[0])}${ui('plus', 'mini-plus')}${token(pair[1])}</span>`
const bookIcon =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/></svg>'
const lock =
  '<svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M6 10V7a6 6 0 0 1 12 0v3h.8c1.4 0 2.2 1 2.2 2.2v8.4c0 1.4-.8 2.4-2.2 2.4H5.2A2.2 2.2 0 0 1 3 20.6v-8.4C3 11 4 10 5.2 10H6zm3 0h6V7a3 3 0 0 0-6 0z"/></svg>'

export function discovery(item: Item, pair: Pair) {
  return `<button class="reveal-card" data-action="close" aria-label="Collect ${title(item)}">
    <span class="big-rays"></span>${ribbon('New discovery!')}
    <span class="hero-icon">${token(item)}${ui('shine', 'burst-a')}${ui('shine', 'burst-b')}</span>
    <strong class="item-title">${title(item)}</strong>
    ${smallPair(pair)}
  </button>`
}

export type Filter = 'All' | Category
export function collection(g: Game, filter: Filter, picking = false) {
  const complete = g.known.length === items.length
  const master = g.found.length === recipes.length
  const partner = picking && g.slots.filter(Boolean).length === 1 ? (g.slots[0] ?? g.slots[1]) : null
  return frame(
    picking ? 'Choose an item' : 'Collection',
    `
    <div class="journal-header ${picking ? 'selecting' : ''}">
    ${
      picking
        ? partner
          ? `<div class="pick-pair">${token(partner)}${ui('plus')}${ui('mystery')}</div>`
          : ''
        : `
      <div class="stats mini">
        ${
          complete
            ? `<button type="button" class="recipe-link press" data-action="album" aria-label="Full collection">${ui('medal')} ${g.known.length}/${items.length}</button>`
            : `<span>${ui('book')}${g.known.length}/${items.length}</span>`
        }
        <button type="button" class="recipe-link press" data-action="secret" aria-label="${master ? 'Master alchemist' : 'Find a hidden recipe'}">
          ${ui(master ? 'medal' : 'shine')} ${g.found.length}/${recipes.length} recipes ${ui('arrow', 'go')}
        </button>
      </div>`
    }
      <label class="search">${bookIcon}<input type="search" autocapitalize="off" autocomplete="off" placeholder="Find an item" maxlength="24" aria-label="Find an item"></label>
    </div>
    <nav class="tabs" aria-label="Item type">${(['All', ...categories] as Filter[])
      .map(
        c =>
          `<button class="tab press" data-action="filter" data-filter="${c}" aria-pressed="${filter === c}">${c}</button>`,
      )
      .join('')}</nav>
    <div id="book-grid" class="book-grid"></div>
  `,
    'journal-panel wide',
  )
}

export function collectionGrid(g: Game, filter: Filter, query: string, picking = false) {
  const search = query.trim().toLowerCase()
  const partner = picking && g.slots.filter(Boolean).length === 1 ? (g.slots[0] ?? g.slots[1]) : null
  const matching = (id: Item) =>
    (filter === 'All' || category(id) === filter || kind(id) === filter) &&
    title(id).toLowerCase().includes(search)
  const list = (picking ? items.filter(id => g.known.includes(id)) : items)
    .filter(matching)
    .sort((a, b) => Number(g.known.includes(b)) - Number(g.known.includes(a)))
  return (
    list
      .map(id => {
        const known = g.known.includes(id),
          locked = unlockNote(g, id)
        const pinned = partner === id
        const match = partner && !pinned ? pairKey([id, partner]) : ''
        const label = !known
          ? 'unknown'
          : g.found.includes(match)
            ? 'done-pair'
            : g.tried.includes(match)
              ? 'near-miss'
              : ''
        return `<button class="entry press ${label}" data-action="${picking ? 'select-ingredient' : 'inspect'}" ${pinned ? 'disabled' : ''} data-id="${id}" aria-label="${title(id)}${known ? '' : ' · Undiscovered'}">
      ${token(id)}<span>${known || search ? title(id) : locked || '?'}</span>
      ${locked ? lock : ''}
    </button>`
      })
      .join('') || '<p class="empty-note">No matching items</p>'
  )
}

export function detail(g: Game, id: Item) {
  const known = g.known.includes(id),
    locked = unlockNote(g, id)
  const all = byResult.get(id)!
  const learned = all.filter(r => g.found.includes(pairKey(r.pair)))
  const intact = category(id) === 'Basics'
  const untried = known && nextSecret(g, id)
  const uses = recipes.filter(r => r.pair.includes(id))
  const combos = uses.filter(r => g.found.includes(pairKey(r.pair)))
  const available = known && newUse(g, id)
  const defaultAction = known
    ? action('use-item', 'Use item', 'primary', `data-id="${id}"`)
    : locked
      ? `<p class="note">${lock} ${locked.startsWith('Lv.') ? 'Unlocks at level ' + locked.slice(4) : 'Arrives with ' + locked.toLowerCase()}</p>`
      : action('item-hint', ui('bulb') + ' Get a hint', 'primary', `data-id="${id}"`)
  return frame(
    known ? title(id) : 'Mystery item',
    `
    <div class="detail-body">
      <div class="item-medallion ${known ? '' : 'unknown'}">${token(id)}</div>
      <div class="detail-category">${kind(id)}${!known && !locked ? ' · ' + title(id) : ''}</div>
      ${intact && known ? '<p class="note">A basic ingredient. Always on your shelf.</p>' : ''}
      ${
        known && !intact
          ? `<div class="recipe-list">${learned
              .map(
                r =>
                  `<button class="known-recipe press" aria-label="${title(r.pair[0])} and ${title(r.pair[1])} make ${title(id)}" data-action="load-recipe" data-key="${pairKey(r.pair)}">
          ${smallPair(r.pair)}${ui('arrow', 'small-arrow')}${token(id)}
        </button>`,
              )
              .join('')}</div>
        <div class="recipe-count">${learned.length} / ${all.length} ${all.length === 1 ? 'recipe' : 'recipes'}
          ${untried ? `<button class="recipe-link press" data-action="secret" data-id="${id}">${ui('bulb')}${learned.length ? 'Find another' : 'Learn recipe'}</button>` : g.keepsakes.includes(id) ? `<button class="recipe-link press" data-action="item-hint" data-id="${id}">${ui('bulb')}Learn recipe</button>` : ''}
        </div>`
          : ''
      }
      ${defaultAction}
      ${known && uses.length ? `<div class="uses recipe-count"><b>Uses · ${combos.length}/${uses.length}</b>${available ? action('use-hint', ui('bulb') + 'Find a use', 'recipe-link', `data-id="${id}"`) : ''}</div>` : ''}
      ${
        combos.length
          ? `<div class="related">${combos
              .map(r => {
                const other = r.pair.find(p => p !== id)!
                return `<button class="related-pair press" data-action="load-recipe" data-key="${pairKey(r.pair)}" aria-label="Combine with ${title(other)} to make ${title(r.result)}">${token(other)}${ui('arrow')}${token(r.result)}</button>`
              })
              .join('')}</div>`
          : ''
      }
    </div>`,
    'item-panel',
    'journal-back',
  )
}

export function orderInfo(g: Game, o: Order) {
  return frame(
    visitors[o.guest],
    `<div class="request-row">
      ${picture('guests/' + o.guest, 'guest-portrait')}
      <p class="speech">${o.note}</p>
    </div>
    <div class="request-item">${token(o.item)}<div><h3>${title(o.item)}</h3>
      <div class="stats mini"><span>${ui('coin')}+${o.coins}</span>${o.xp ? `<span>${ui('level')}+${o.xp} XP</span>` : ''}</div>
    </div></div>
    ${action('item-hint', ui('bulb') + (g.finished && g.known.includes(o.item) ? ' Recipe' : ' Get a hint'), 'primary', `data-id="${o.item}"`)}
  `,
    'order-panel',
  )
}

export function hintInfo(g: Game, target: Item, r: Recipe, revealed: boolean, extra = false) {
  const finishedStep = g.finished && orders(g).some(o => o.item === target)
  const full = revealed || g.found.includes(pairKey(r.pair))
  const key = pairKey(r.pair)
  const clue = r.clue
  const text = full ? 'Place pair' : 'Show pair'
  return frame(
    extra ? 'Hidden recipe' : finishedStep ? 'Fresh order' : 'A little hint',
    `
    <div class="hint-target">${token(target)}<span>${title(target)}</span></div>
    ${r.result !== target ? `<p class="step-note">First, make ${title(r.result)}.</p>` : ''}
    <p class="note clue">${clue}</p>
    <div class="hint-pair">
      ${chip(r.pair[0])}${ui('plus', 'formula-symbol')}${chip(r.pair[1], !full)}
      ${ui('arrow', 'formula-symbol')}${chip(r.result)}
    </div>
    ${action(full ? 'load-recipe' : 'reveal-hint', text, 'primary', `data-id="${target}" data-key="${key}" data-extra="${Number(extra)}"`)}
  `,
    'hint-panel',
  )
}

export function settings(g: Game, storageOk: boolean) {
  const slider = (id: 'music' | 'effects', label: string) => `<div class="setting-row">
    <button class="sound-toggle" data-action="mute" data-name="${id}" aria-pressed="${g.settings[id] !== 0}">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" class="sound-icon"><path d="M2 9h4l7-6v18l-7-6H2z"/><path class="waves" d="M16 8q4 4 0 8m3-11q7 7 0 14" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" fill="none"/><path class="slash" d="M16 9l6 6m0-6-6 6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>${label}
    </button>
    <input id="${id}" type="range" min="0" max="100" step="1" value="${g.settings[id]}" style="--pct:${g.settings[id]}%" aria-label="${label} volume">
    </div>`
  return frame(
    'Settings',
    `
    <p class="audio-warning note">For audio, try Chrome, Edge or Firefox.</p>
    <div class="settings-list">
     ${slider('music', 'Music')}${slider('effects', 'Sounds')}
     <div class="setting-row"><span>Reduce motion</span><button class="toggle" role="switch" aria-checked="${g.settings.reduced}" aria-label="Reduce motion" data-action="motion"><i></i></button></div>
     <div class="setting-row"><span>Light</span><div class="toggle-group">
       ${(['auto', 'day', 'night'] as const).map(v => `<button data-action="lighting" data-value="${v}" aria-pressed="${g.settings.day === v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}
     </div></div>
    </div>
    <div class="buttons">${action('help', 'How to play', 'cream-button')}${action('boutique', 'Decorate', 'cream-button')}</div>
    <div class="save-status">${storageOk ? 'Saved on this device' : 'Storage unavailable · Export your save'}</div>
    <div class="text-actions">${action('export', 'Export', 'link')}${action('import', 'Import', 'link')}${action('reset', 'Start over', 'link warn')}</div>
  `,
    'settings-panel',
  )
}

export function help() {
  return frame(
    'How to play',
    `<div class="help-list">
    <div>${smallPair(['sprout', 'water'])}<p>Drag two items to the mat or tap them. Hit <b>Craft</b> to mix.</p></div>
    <div>${token('herb')}<p>New finds stay on your shelf. Use them as often as you like.</p></div>
    <div>${picture('guests/bear')}<p>Tap an order to see what’s needed. Tap <b>Serve</b> for coins and XP. Serve all three to welcome the next group.</p></div>
    <div>${ui('book')}<p>Tap an empty circle to find an ingredient. Your collection keeps every recipe you learn.</p></div>
    <div>${ui('coin')}<p>Tap your coins to decorate. Try tapping the pieces on either end of the counter, too!</p></div>
    <small>1–8 · Pick &nbsp; Space · Craft &nbsp; ← → · Shelf &nbsp; Esc · Clear</small>
    </div>${action('close', 'Got it')}`,
    'help-panel',
    'settings',
  )
}

export function boutique(g: Game) {
  const price = (chosen: boolean, owned: boolean, cost: number) =>
    chosen ? `${tick} In use` : owned ? 'Use' : ui('coin') + cost
  return frame(
    'Decorate',
    `
    <div class="stats store-balance"><span>${ui('coin')} ${g.coins.toLocaleString('en-US')}</span></div>
    <h3>Shop colors</h3>
    <div class="decor-list">${decorations
      .map(
        d =>
          `<button data-action="buy" data-style="${d.id}" class="choice press ${g.decor === d.id ? 'worn' : ''}">
        <span class="sample" style="--canopy:url(&quot;${art(d.id === 'meadow' ? 'awning' : 'awning-' + d.id)}&quot;);--swatch:${d.swatch}">${ui(d.icon)}</span>
        <span>${d.name}</span><b>${price(g.decor === d.id, g.owned.includes(d.id), d.cost)}</b>
      </button>`,
      )
      .join('')}</div>
    <h3>Counter pieces</h3>
    <div class="decor-list displays">${displays
      .map(
        d => `<button data-action="buy" data-style="${d.id}" class="choice press ${g.display === d.id ? 'worn' : ''}">
      <span class="props-sample">${picture('props/' + d.left)}${picture('props/' + d.right)}</span>
      <span>${d.name}</span><b>${d.id === 'festival' && !g.finished ? lock + ' Finale' : price(g.display === d.id, g.owned.includes(d.id), d.cost)}</b></button>`,
      )
      .join('')}</div>
  `,
    'wide boutique',
  )
}

export function progress(g: Game) {
  return frame(
    'Shop progress',
    `
    <div class="stats progress-stats"><span>${ui('level')}${totalXP(g)} XP</span>
      <span>${ui('heart')}${servedCount(g)} ${servedCount(g) === 1 ? 'order' : 'orders'}</span></div>
    ${
      activeRound(g)
        ? `<div class="visit-list"><b>${activeRound(g)!.name}</b>
      <span>${g.finished ? 'Festival visits' : 'Group ' + (g.round + 1) + ' / ' + chapters[g.chapter].rounds.length}</span>
      <div>${orders(g)
        .map((o, i) => (g.served.includes(i) ? tick : token(o.item)))
        .join('')}</div></div>`
        : ''
    }
    <div class="chapters">${chapters
      .map((c, i) => {
        const done = i < g.chapter || g.finished
        const missed = c.rounds.filter(r => g.returning.includes(r.orders[0].item))
        const counts = done
          ? c.orders.length -
            missed.length * 3 +
            (g.finished && missed.some(r => r === activeRound(g)) ? g.served.length : 0)
          : i === g.chapter
            ? g.round * 3 + g.served.length - missed.length * 3
            : 0
        return `<div class="chapter ${done ? 'done' : i === g.chapter ? 'here' : 'locked'}">
      <b>${i + 1}</b><span>${c.name}</span>
      <div>${done && !missed.length ? tick : i > g.chapter ? lock : ui('heart')} ${counts}/${c.orders.length}</div></div>`
      })
      .join('')}</div>
    ${remainingVisits(g) ? `<p class="note">${remainingVisits(g)} new orders ${g.finished ? 'at the counter' : 'after the festival'}</p>` : ''}
    ${g.finished ? action('ending', 'Festival postcard') : action('close', 'Back to shop')}`,
    'progress-panel',
  )
}

export function levelUp(g: Game) {
  const intro = chapters[g.chapter]
  const icons = activeRound(g)!.stock
  return `<div class="sheet levelup-panel">${ribbon('Level ' + (g.chapter + 1) + '!')}<div class="sheet-wrap"><div class="scroll">
    <h3>${intro.name}</h3>
    <div class="level-icons">${icons.map(id => chip(id)).join('')}</div>
    <p class="note">${intro.intro}</p>
    <div class="group-tally">${intro.rounds.map(() => `<span>${ui('heart').repeat(3)}</span>`).join('')} ${intro.orders.length} orders</div>
    ${action('close', 'Continue')}
  </div></div></div>`
}
export function ending(g: Game) {
  return `<div class="sheet finale-panel">${ribbon('Starlight Festival')}<div class="sheet-wrap"><div class="scroll">
    <div class="postcard"><img src="${art('finale')}" alt="Bram, Finn, Poppy and Pip sharing the star cake under the wish tree"></div>
    <h3>You made their wishes come true!</h3>
    <p class="note">${g.returning.length ? 'The festival is here! ' + remainingVisits(g) + ' new orders await you.' : 'All ' + campaignOrders.length + ' orders delivered. The shop is yours to keep.'}</p>
    <div class="reward-gift">${picture('props/wish-tree')}Festival display unlocked${picture('props/star-cake')}</div>
    <div class="stats progress-stats"><span>${ui('book')}${g.known.length} / ${items.length}</span><span>${ui('shine')}${g.found.length} / ${recipes.length}</span></div>
    ${action('close', 'Keep playing')}
  </div></div></div>`
}

export function completeAlbum() {
  return frame(
    'Full collection!',
    `<div class="album">${ui('medal')}<h3>All ${items.length} items found</h3>
    <p class="note">A golden clover for your collection.</p>${action('close', 'Wonderful!')}</div>`,
  )
}

export function mastery() {
  return frame(
    'Master alchemist',
    `<div class="album master">
    <div>${ui('shine')}${ui('grimoire')}${ui('shine')}</div>
    <h3>Every recipe discovered!</h3>
    <p class="note">Your ${recipes.length} recipes deserve a gilded cover.<br>Take a look at your new book!</p>
    ${action('close', 'Back to the shop')}</div>`,
  )
}

export function ask(restart: boolean) {
  return frame(
    restart ? 'Start over?' : 'Load save?',
    `<div class="confirm">${ui(restart ? 'broom' : 'book')}
    <p class="note">${restart ? 'This will erase your orders, collection and coins on this device.' : 'This will replace your current shop with the selected save.'}</p>
    <div class="buttons">${action('close', 'Cancel', 'cream-button')}${action(restart ? 'reset-confirm' : 'import-confirm', restart ? 'Start over' : 'Load save', 'red-button')}</div></div>`,
  )
}
