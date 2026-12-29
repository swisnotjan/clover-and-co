import { asset } from './assets.ts'
import type { Preferences } from './game.ts'

// Only playback of recorded Sound assets. Short cues are bundled to work from file://.
import pick from '../public/sounds/pick.mp3'
import put from '../public/sounds/put.mp3'
import mix from '../public/sounds/mix.mp3'
import discover from '../public/sounds/discover.mp3'
import nope from '../public/sounds/nope.mp3'
import coins from '../public/sounds/coins.mp3'
import pages from '../public/sounds/pages.mp3'
import click from '../public/sounds/click.mp3'
import rank from '../public/sounds/rank.mp3'
import bell from '../public/sounds/bell.mp3'
import victory from '../public/sounds/victory.mp3'
import swish from '../public/sounds/swish.mp3'
import bubbles from '../public/sounds/bubbles.mp3'
import leaves from '../public/sounds/leaves.mp3'
import fruit from '../public/sounds/fruit.mp3'
import kindle from '../public/sounds/kindle.mp3'
import charms from '../public/sounds/charms.mp3'
import puff from '../public/sounds/puff.mp3'
import visitor from '../public/sounds/visitor.mp3'
const cues = {
  pick,
  put,
  mix,
  discover,
  nope,
  coins,
  pages,
  click,
  rank,
  bell,
  victory,
  swish,
  bubbles,
  leaves,
  fruit,
  kindle,
  charms,
  puff,
  visitor,
}
export type Cue = keyof typeof cues
const mixLevel: Record<Cue, number> = {
  pick: 0.53,
  put: 0.48,
  mix: 0.79,
  discover: 0.61,
  nope: 0.46,
  coins: 0.82,
  pages: 0.89,
  click: 0.54,
  rank: 0.62,
  bell: 0.55,
  victory: 0.7,
  swish: 0.78,
  bubbles: 0.52,
  leaves: 0.92,
  fruit: 0.73,
  kindle: 0.77,
  charms: 0.63,
  puff: 0.58,
  visitor: 0.43,
}
const themes = ['morning', 'orchard', 'starlight']

export class Soundtrack {
  private ctx?: AudioContext
  private buffers = new Map<Cue, Promise<AudioBuffer | null>>()
  private active = new Set<AudioBufferSourceNode>()
  private voices = new Map<Cue, { source: AudioBufferSourceNode; gain: GainNode }>()
  private fallback = new Map<Cue, HTMLAudioElement>()
  private fadeFrame = 0
  private targetVolume = -1
  private music = new Audio()
  private started = false
  private mutedUntil = 0
  private index = 0
  private prefs: Preferences
  private bus?: GainNode
  private playing = false
  private unsupported = false

  constructor(settings: Preferences, night = false) {
    this.prefs = settings
    this.index = night ? 2 : 0
    this.music.preload = 'none'
    this.music.src = this.song()
    this.music.addEventListener('ended', () => {
      this.index = (this.index + 1) % themes.length
      this.music.src = this.song()
      this.playing = false
      this.sync()
    })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.stopCues()
        void this.ctx?.suspend().catch(() => {})
      } else if (this.started) void this.ctx?.resume().catch(() => {})
      this.sync()
    })
    window.addEventListener('pagehide', () => {
      this.music.pause()
      this.playing = false
      this.stopCues()
    })
    window.addEventListener('pageshow', () => this.sync())
  }
  private song() {
    return asset('sounds/' + themes[this.index] + '.mp3')
  }
  private stopCues() {
    for (const src of this.active) src.stop()
    this.active.clear()
    this.voices.clear()
    for (const el of this.fallback.values()) el.pause()
    this.fallback.clear()
  }
  unlock() {
    if (!this.started) {
      this.started = true
      try {
        const AudioEngine =
          window.AudioContext ??
          (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!AudioEngine) {
          this.sync()
          return
        }
        this.ctx = new AudioEngine({ latencyHint: 'interactive' })
        this.bus = this.ctx.createGain()
        this.bus.connect(this.ctx.destination)
        for (const [key, bytes] of Object.entries(cues)) {
          const data = new Uint8Array(bytes).buffer
          this.buffers.set(
            key as Cue,
            this.ctx.decodeAudioData(data).catch(() => null),
          )
        }
      } catch {
        /* HTMLAudio fallback for browsers without AudioContext */
      }
    }
    if (this.ctx?.state === 'suspended') void this.ctx.resume().catch(() => {})
    this.sync()
  }
  update(settings: Preferences) {
    this.prefs = settings
    this.sync()
  }
  // Lower the recorded music gently for a reveal, then let it return more slowly.
  private volume(target: number) {
    if (target === this.targetVolume) return
    this.targetVolume = target
    cancelAnimationFrame(this.fadeFrame)
    if (!this.playing || target === 0 || document.hidden) {
      this.music.volume = target
      return
    }
    const from = this.music.volume
    const duration = target < from ? 125 : 430
    const start = performance.now()
    const step = (time: number) => {
      const t = Math.max(0, Math.min(1, (time - start) / duration))
      this.music.volume = from + (target - from) * t * t * (3 - 2 * t)
      if (t < 1) this.fadeFrame = requestAnimationFrame(step)
    }
    this.fadeFrame = requestAnimationFrame(step)
  }
  private sync() {
    const { music, effects } = this.prefs
    if (this.bus) this.bus.gain.value = effects / 100
    for (const [cue, el] of this.fallback) el.volume = (mixLevel[cue] * effects) / 100
    const level = performance.now() < this.mutedUntil ? 0.14 : 0.48
    this.volume((music / 100) * level)
    if (!this.started || !music || document.hidden) {
      this.music.pause()
      this.playing = false
    } else if (!this.playing && !this.unsupported) {
      this.playing = true
      void this.music.play().catch((error: DOMException) => {
        this.playing = false
        if (error.name === 'NotSupportedError') {
          this.unsupported = true
          document.documentElement.classList.add('audio-unavailable')
        }
      })
    }
  }
  play(cue: Cue) {
    if (!this.started || !this.prefs.effects || document.hidden) return
    if (cue === 'victory' || cue === 'rank' || cue === 'discover') {
      const ms = cue === 'victory' ? 5600 : cue === 'rank' ? 2200 : 1250
      this.mutedUntil = Math.max(this.mutedUntil, performance.now() + ms)
      this.sync()
      window.setTimeout(() => this.sync(), ms + 40)
    }
    const playFile = () => {
      if (this.unsupported || document.hidden || !this.prefs.effects) return
      this.fallback.get(cue)?.pause()
      const el = new Audio(asset('sounds/' + cue + '.mp3'))
      el.volume = (mixLevel[cue] * this.prefs.effects) / 100
      this.fallback.set(cue, el)
      const release = () => {
        if (this.fallback.get(cue) === el) this.fallback.delete(cue)
      }
      el.onended = release
      void el.play().catch(release)
    }
    const promise = this.buffers.get(cue)
    if (!promise) {
      playFile()
      return
    }
    void promise.then(buffer => {
      if (!this.ctx || !buffer || !this.bus) return playFile()
      if (document.hidden || !this.prefs.effects) return
      const previous = this.voices.get(cue)
      if (previous) {
        const now = this.ctx.currentTime
        previous.gain.gain.setValueAtTime(previous.gain.gain.value, now)
        previous.gain.gain.linearRampToValueAtTime(0, now + 0.07)
        previous.source.stop(now + 0.08)
      }
      const source = this.ctx.createBufferSource()
      const gain = this.ctx.createGain()
      source.buffer = buffer
      gain.gain.value = mixLevel[cue]
      source.connect(gain)
      gain.connect(this.bus)
      this.active.add(source)
      this.voices.set(cue, { source, gain })
      source.onended = () => {
        if (this.voices.get(cue)?.source === source) this.voices.delete(cue)
        this.active.delete(source)
        source.disconnect()
        gain.disconnect()
      }
      source.start()
    })
  }
}
