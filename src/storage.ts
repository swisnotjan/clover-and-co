import type { Game } from './game.ts'
import { restore, startSeason } from './game.ts'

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
    /* Local storage may be disabled. */
  }
  return startSeason(matchMedia('(prefers-reduced-motion: reduce)').matches)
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
