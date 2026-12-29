import type { Item } from './catalog.ts'
import type { Point } from './fx.ts'

export interface Drag {
  owner: HTMLElement
  token: Item
  image: HTMLImageElement
  ghost: HTMLImageElement | null
  id: number
  start: Point
  last: Point
}
type Receiver = HTMLElement | null
export function bindDrag(
  shop: HTMLElement,
  enabled: () => boolean,
  onStart: () => void,
  drop: (drag: Drag, landing: Receiver) => void,
) {
  let drag: Drag | null = null
  let cancelClick = false
  const clearMarks = () => {
    for (const el of shop.querySelectorAll('.marked,.over,.dragging'))
      el.classList.remove('marked', 'over', 'dragging')
  }
  function stop() {
    if (!drag) return
    if (shop.hasPointerCapture(drag.id)) shop.releasePointerCapture(drag.id)
    drag.ghost?.remove()
    drag = null
    clearMarks()
  }
  function landing(x: number, y: number): Receiver {
    return (
      document
        .elementFromPoint(x, y)
        ?.closest<HTMLElement>('[data-slot],#result,#mat,.customer,.tile,#inventory,#clear') ?? null
    )
  }
  function move(e: PointerEvent) {
    const d = drag
    if (!d || d.id !== e.pointerId) return
    if (!enabled()) {
      stop()
      return
    }
    const { clientX: x, clientY: y } = e
    if (!d.ghost) {
      if (Math.hypot(x - d.start.x, y - d.start.y) < 7) return
      shop.setPointerCapture(d.id)
      onStart()
      cancelClick = true
      d.ghost = d.image.cloneNode() as HTMLImageElement
      d.ghost.className = 'drag-ghost'
      d.ghost.setAttribute('aria-hidden', 'true')
      const w = Math.min(116, Math.max(58, d.image.getBoundingClientRect().width * 1.14))
      d.ghost.style.width = d.ghost.style.height = w + 'px'
      const shadow = document.querySelector('#fx')!
      shadow.append(d.ghost)
    }
    const lift = e.pointerType === 'touch' ? 32 : 4
    d.last = { x, y }
    d.ghost.style.transform = `translate3d(${x}px,${y - lift}px,0) translate(-50%,-50%) rotate(-7deg)`
    clearMarks()
    d.owner.classList.add('dragging')
    const destination = landing(x, y)
    if (destination?.id === 'mat') destination.classList.add('over')
    else if (destination && destination !== d.owner) destination.classList.add('marked')
    e.preventDefault()
  }
  shop.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || !enabled()) return
    stop()
    cancelClick = false
    const owner = (e.target as Element).closest<HTMLElement>('[data-token]')
    const image = owner?.querySelector<HTMLImageElement>('.piece')
    if (!owner || !image) return
    const pt = { x: e.clientX, y: e.clientY }
    drag = {
      owner,
      token: owner.dataset.token as Item,
      image,
      ghost: null,
      id: e.pointerId,
      start: pt,
      last: pt,
    }
  })
  // Keep a fast drag from turning into a native fling. On touch Chromium
  // a pending fling can swallow the next tap even with touch-action: none.
  shop.addEventListener(
    'touchmove',
    event => {
      if (drag?.ghost && event.cancelable) event.preventDefault()
    },
    { passive: false },
  )
  window.addEventListener('pointermove', move, { passive: false })
  window.addEventListener('pointerup', e => {
    if (!drag || drag.id !== e.pointerId) return
    move(e)
    const d = drag
    const dest = landing(e.clientX, e.clientY)
    stop()
    if (d?.ghost && enabled()) {
      drop(d, dest)
      // Some mobile engines emit a compatibility click after releasing capture.
      window.setTimeout(() => {
        cancelClick = false
      }, 360)
    }
  })
  shop.addEventListener(
    'click',
    e => {
      if (cancelClick && e.detail) {
        e.preventDefault()
        e.stopImmediatePropagation()
        cancelClick = false
      }
    },
    true,
  )
  window.addEventListener('pointercancel', stop)
  window.addEventListener('blur', stop)
  window.addEventListener('resize', stop)
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') stop()
  })
  return stop
}
