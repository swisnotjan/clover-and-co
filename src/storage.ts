import type { Game } from './game.ts'
import { restore, startGame } from './game.ts'

export const key = 'clover-and-co/shop/v2'
const legacyKey = 'clover-and-co/shop/v1'
const fallbackKey = key + '/backup'
let lastRead: string | null = null

// A storage event can arrive late when a background tab is woken up.
// Compare with the last snapshot this tab actually loaded before writing.
export function changedShop(): Game | null {
  try {
    const raw = localStorage.getItem(key)
    if (raw === lastRead || raw === null) return null
    const newer = restore(JSON.parse(raw))
    if (newer) lastRead = raw
    return newer
  } catch {
    return null
  }
}
export function restoreShop() {
  try {
    for (const slot of [key, fallbackKey, legacyKey, legacyKey + '/backup']) {
      const raw = localStorage.getItem(slot)
      if (slot === key) lastRead = raw
      if (!raw) continue
      try {
        const g = restore(JSON.parse(raw))
        if (g) return g
      } catch {
        /* Try the previous snapshot. */
      }
    }
  } catch {
    /* Local storage may be disabled. Games can still be exported. */
  }
  return startGame(matchMedia('(prefers-reduced-motion: reduce)').matches)
}
export function saveShop(g: Game, reset = false) {
  try {
    const previous = localStorage.getItem(key)
    const snapshot = JSON.stringify(g)
    if (previous !== lastRead && previous) return false
    if (reset) localStorage.removeItem(fallbackKey)
    if (snapshot !== previous) {
      if (previous && !reset) {
        try {
          if (restore(JSON.parse(previous))) localStorage.setItem(fallbackKey, previous)
        } catch {}
      }
      localStorage.setItem(key, snapshot)
      lastRead = snapshot
    }
    return true
  } catch {
    return false
  }
}
export function download(g: Game) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([JSON.stringify(g, null, 2)], { type: 'application/json' }))
  link.href = url
  link.download = 'Clover-and-Co-level-' + (g.chapter + 1) + '.json'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
export function pickSave(onRead: (g: Game | null) => void) {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json,application/json'
  input.onchange = async () => {
    const file = input.files?.[0]
    if (!file) return
    if (file.size > 512000) return onRead(null)
    try {
      onRead(restore(JSON.parse(await file.text())))
    } catch {
      onRead(null)
    }
  }
  input.click()
}
