import type { Display, Prop } from './game.ts'
import type { Cue, Soundtrack } from './audio.ts'
import type { Effects, Point } from './fx.ts'
import { $, art } from './view.ts'

type Critter = 'bee' | 'dragon' | 'mouse' | 'firefly' | 'fairy' | 'chick'
type Origin = Point & { dir: number; size: number; high: boolean }
type Spot = { dx: number; dy: number; scale?: number; angle?: number; alpha?: number }
type Route = (t: number) => Spot
const responses: Record<Prop, { voice: Cue; friend: Critter; label: string }> = {
  flowers: { voice: 'leaves', friend: 'bee', label: 'A bee visits the daisies' },
  potions: { voice: 'bubbles', friend: 'dragon', label: 'A baby dragon peeks out' },
  lamp: { voice: 'kindle', friend: 'firefly', label: 'A firefly comes to the light' },
  basket: { voice: 'fruit', friend: 'mouse', label: 'A mouse found a strawberry' },
  'wish-tree': { voice: 'charms', friend: 'fairy', label: 'A blossom fairy appears' },
  'star-cake': { voice: 'puff', friend: 'chick', label: 'A chick in a party hat!' },
}
const crossover: Record<Display, { friend: Critter; trail: string; label: string }> = {
  garden: { friend: 'fairy', trail: 'effects/blossom', label: 'A fairy scatters petals over the garden' },
  market: { friend: 'bee', trail: 'effects/daisy', label: 'A bee in the orchard!' },
  fireside: { friend: 'mouse', trail: 'items/berry', label: 'A berry thief by the hearth!' },
  wizard: { friend: 'dragon', trail: 'items/spellfire', label: 'A dragon lights up the shop' },
  festival: { friend: 'chick', trail: 'items/star', label: 'A shooting star at the festival!' },
}
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi))
const sin = (v: number) => Math.sin(Math.PI * v)
const turn = (t: number) => 0.5 - 0.5 * Math.cos(t * Math.PI)
const envelope = (t: number) => clamp(Math.min(t * 6, (1 - t) * 5), 0, 1)

function anchor(button: HTMLElement): Origin {
  // Resolve the visible silhouette (the painted pieces are partly off-screen).
  const box = button.getBoundingClientRect()
  const image = button.querySelector('img')!
  const dir = button.classList.contains('left') ? 1 : -1
  const aspect = image.naturalWidth / image.naturalHeight || 0.9
  const w = Math.min(box.width, box.height * aspect)
  const h = Math.min(box.height, box.width / aspect)
  const left = box.x + (box.width - w) / 2
  const high = box.bottom < innerHeight * 0.22
  const size = clamp(Math.min(w, h), 46, Math.min(innerWidth * 0.19, innerHeight * 0.24))
  const prop = button.dataset.art
  const spot = prop === 'potions' ? 0.36 : prop === 'lamp' ? 0.57 : 0.5
  const y =
    box.bottom - h * (prop === 'potions' ? 0.88 : prop === 'lamp' ? 0.46 : prop === 'star-cake' ? 0.79 : 0.65)
  return { x: clamp(left + w * spot, size * 0.22, innerWidth - size * 0.22), y, dir, size, high }
}

// The counter has its own layer. It cannot catch a drop, overlay a dialog,
// change the save, or postpone a craft while an animation is running.
export class Counter {
  private stage = $('#counter-fx')
  private last: HTMLElement | null = null
  private lastTap = 0
  private alternations = 0
  private timer = 0
  private sound: Soundtrack
  private fx: Effects

  constructor(sound: Soundtrack, fx: Effects) {
    this.sound = sound
    this.fx = fx
    window.addEventListener('resize', () => this.clear())
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.clear()
    })
  }

  clear() {
    this.last = null
    this.alternations = 0
    window.clearTimeout(this.timer)
    for (const prop of document.querySelectorAll('.prop')) {
      prop.classList.remove('beckon', 'touched')
      prop.getAnimations().forEach(a => a.cancel())
    }
    for (const a of this.stage.getAnimations({ subtree: true })) a.cancel()
    this.stage.replaceChildren()
  }

  private paint(
    icon: string,
    size: number,
    at: Point,
    route: Route,
    duration: number,
    delay = 0,
    friend?: Critter,
    dir = 1,
  ) {
    const piece = document.createElement('span')
    piece.className = friend ? 'counter-actor' : 'counter-fleck'
    if (friend) piece.dataset.friend = friend
    const scale = clamp(size, 7, innerWidth * 0.14)
    Object.assign(piece.style, {
      width: scale + 'px',
      height: scale + 'px',
      left: at.x - scale / 2 + 'px',
      top: at.y - scale / 2 + 'px',
      backgroundImage: 'url("' + art(icon) + '")',
    })
    // Limit both paints and the number of compositor layers during rapid taps.
    if (this.stage.childElementCount >= 50) {
      const first = this.stage.firstElementChild!
      first.getAnimations().forEach(a => a.cancel())
      first.remove()
    }
    this.stage.append(piece)
    if (this.fx.reduced) {
      const p = route(0.45)
      piece.style.transform = 'translate(' + p.dx + 'px,' + p.dy + 'px) scaleX(' + dir + ')'
      window.setTimeout(() => piece.remove(), friend ? 1400 : 510)
      return
    }
    const keys = Array.from({ length: friend ? 49 : 19 }, (_, i) => {
      const t = i / (friend ? 48 : 18)
      const { dx, dy, angle = 0, scale = 1, alpha = envelope(t) } = route(t)
      return {
        opacity: alpha,
        transform: `translate3d(${dx}px,${dy}px,0) rotate(${angle}deg) scale(${dir * scale},${scale})`,
      }
    })
    const motion = piece.animate(keys, { duration, delay, fill: 'both' })
    motion.onfinish = motion.oncancel = () => piece.remove()
  }

  private scatter(p: Origin, choices: string[], count: number, bubbles = false) {
    const { dir, size, high } = p
    const rise = high ? 0.64 : 1
    for (let i = 0; i < (this.fx.reduced ? 1 : count); i++) {
      const radius = 0.07 + Math.random() * 0.11
      const dx = dir * size * ((i / (count - 1) - 0.4) * 1.6 + Math.random() * 0.14)
      const height = size * (0.35 + Math.random() * 0.62) * rise
      const spin = Math.random() > 0.5 ? 1 : -1
      const path = (t: number) =>
        bubbles
          ? {
              dx: dx * t * 0.65 + size * 0.06 * sin(t * 3) * spin,
              dy: -height * 1.35 * t,
              scale: 0.45 + 1.1 * t,
              alpha: clamp(Math.min(6 * t, (1 - t) * 12), 0, 1),
            }
          : {
              dx: dx * t + size * 0.07 * sin(t * 4) * spin,
              dy: -height * 4 * t * (1 - t) + size * t * (high ? 0.65 : 0.47),
              scale: 0.62 + 0.57 * sin(t),
              angle: spin * t * 295,
            }
      this.paint(choices[i % choices.length], size * radius, p, path, 660 + Math.random() * 490, i * 29)
    }
  }

  private leap(p: Origin, icon: string, spin = false) {
    const { size, dir, high } = p
    this.paint(
      icon,
      size * 0.35,
      p,
      t => ({
        dx: dir * size * (0.15 * sin(t) + 0.22 * t),
        dy: -size * (high ? 0.54 : 0.84) * 4 * t * (1 - t),
        angle: dir * (spin ? 360 * t : 36 * sin(t * 2)),
        scale: 0.64 + 0.55 * sin(t),
      }),
      620,
    )
  }

  private visit(p: Origin, friend: Critter) {
    const { dir, size, high } = p
    const hop = friend === 'mouse' || friend === 'chick'
    const s = clamp(size * (hop ? 0.52 : 0.47), 37, 92)
    this.paint(
      'effects/' + friend,
      s,
      p,
      t => {
        const phase = t * 2
        const flap = sin(t * 6)
        const e = envelope(t)
        const dx = dir * (size * (hop ? 0.48 : 0.73) * sin(t) + s * 0.2)
        const dy =
          (high ? 1 : -1) * size * (hop ? 0.22 + 0.3 * Math.abs(sin(phase * 2)) : 0.62 + 0.28 * flap) * e
        return { dx, dy, angle: dir * (hop ? flap * 9 : -flap * 12), scale: 0.32 + 0.72 * e }
      },
      hop ? 1880 : 2250,
      90,
      friend,
      dir,
    )
  }

  private surprise(button: HTMLElement, other: HTMLElement, display: Display) {
    const a = anchor(button),
      b = anchor(other)
    const { friend, trail, label } = crossover[display]
    this.sound.play(display === 'fireside' || display === 'festival' ? 'visitor' : 'charms')
    $('#live').textContent = label
    if (this.fx.reduced) {
      this.visit(a, friend)
      this.visit(b, friend)
      return
    }
    const size = clamp(a.size * 0.41, 34, 81)
    const offset = a.high ? Math.min(innerHeight * 0.065, 60) : 0
    // A wide arc follows the awning. The actor is behind the dialog layer,
    // with an independent painted four-frame flap or hop cycle.
    const route = (t: number) => {
      const u = turn(t)
      const y = (b.y - a.y) * u
      const hop = friend === 'mouse' || friend === 'chick'
      const arch = sin(t)
      const climb = a.high ? offset : -Math.max(0, a.y - innerHeight * 0.135)
      return {
        dx: (b.x - a.x) * u,
        dy: y + climb * arch - (hop ? Math.abs(sin(6 * t)) : sin(5 * t)) * size * 0.33,
        angle: a.dir * (hop ? sin(t * 12) * 10 : -Math.cos(t * Math.PI) * 13),
        scale: 0.32 + 0.8 * envelope(t),
      }
    }
    for (let i = 1; i <= 13; i++) {
      const portion = i / 15
      const knot = route(portion)
      const anchor = { x: a.x + knot.dx, y: a.y + knot.dy }
      this.paint(
        i % 2 ? trail : 'ui/shine',
        size * (i % 2 ? 0.36 : 0.23),
        anchor,
        t => ({ dx: sin(2 * t) * 9, dy: 32 * t, angle: 125 * t, scale: 1.15 - t }),
        800,
        2200 * portion + 80,
      )
    }
    this.paint('effects/' + friend, size, a, route, 2200, 25, friend, a.dir)
  }

  press(button: HTMLElement, display: Display) {
    const prop = button.dataset.art as Prop
    const response = responses[prop]
    const other =
      button === button.parentElement!.firstElementChild
        ? (button.nextElementSibling as HTMLElement)
        : (button.previousElementSibling as HTMLElement)
    const now = performance.now()
    const previous = this.last
    const recent = now - this.lastTap < 3600
    this.alternations = recent && previous === other ? this.alternations + 1 : 0
    this.last = button
    this.lastTap = now
    const taps = Number(button.dataset.taps ?? 0) + 1
    button.dataset.taps = String(taps)
    const phase = taps % 3
    const p = anchor(button)
    const { dir } = p
    this.sound.play(response.voice)
    window.clearTimeout(this.timer)
    button.classList.remove('beckon')
    if (!this.fx.reduced) {
      const sway = prop === 'flowers' || prop === 'wish-tree'
      const squash = prop === 'star-cake' || prop === 'potions'
      button.getAnimations().forEach(a => a.cancel())
      button.animate(
        [
          { transform: 'none' },
          {
            transform: `rotate(${(sway ? -7 : -3) * dir}deg) scale(1.05,${squash ? 0.8 : 0.94})`,
            offset: 0.16,
          },
          { transform: `rotate(${(sway ? 6 : 3) * dir}deg) scale(.96,${squash ? 1.12 : 1.04})`, offset: 0.4 },
          { transform: `rotate(${-2 * dir}deg) scale(1.02,.98)`, offset: 0.7 },
          { transform: 'none' },
        ],
        { duration: sway ? 580 : 425, easing: 'ease-out' },
      )
      other.classList.add('beckon')
    } else {
      button.classList.add('touched')
      window.setTimeout(() => button.classList.remove('touched'), 450)
    }
    this.timer = window.setTimeout(() => other.classList.remove('beckon'), 3400)
    switch (prop) {
      case 'flowers':
        this.scatter(p, ['effects/white', 'effects/leaf', 'effects/white', 'effects/daisy'], 8)
        break
      case 'potions':
        button.style.setProperty('--brew', (phase === 1 ? 85 : phase === 2 ? 192 : 0) + 'deg')
        this.leap(p, 'effects/cork')
        this.scatter(p, ['effects/bubble', 'effects/aqua'], 9, true)
        break
      case 'basket':
        this.leap(p, taps % 2 ? 'items/apple' : 'items/berry', true)
        this.scatter(p, ['effects/leaf', 'effects/white'], 4)
        break
      case 'lamp':
        button.classList.toggle('cool')
        this.scatter(
          p,
          button.classList.contains('cool') ? ['effects/aqua', 'ui/shine'] : ['items/star', 'ui/shine'],
          6,
          true,
        )
        this.fx.burst(p, 9, 0.54)
        break
      case 'wish-tree':
        this.leap(p, 'items/tag')
        this.scatter(p, ['effects/pink', 'effects/blossom', 'items/star', 'effects/pink'], 10)
        break
      case 'star-cake':
        this.leap(p, phase === 2 ? 'items/berry' : 'items/star', true)
        this.scatter(p, ['ui/shine', 'ui/heart', 'items/star'], 7)
        this.fx.burst(p, 10, 0.5, true)
    }
    if (this.alternations >= 2) {
      this.alternations = 0
      this.last = null
      other.classList.remove('beckon')
      this.surprise(button, other, display)
    } else if (!phase) {
      this.visit(p, response.friend)
      $('#live').textContent = response.label
      this.sound.play(response.friend === 'chick' || response.friend === 'mouse' ? 'visitor' : 'charms')
    }
  }
}
