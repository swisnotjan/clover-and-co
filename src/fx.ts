export type Point = { x: number; y: number }
export const center = (node: Element): Point => {
  const box = node.getBoundingClientRect()
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
export const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))
type Particle = {
  x: number
  y: number
  dx: number
  dy: number
  radius: number
  spin: number
  angle: number
  gravity: number
  start: number
  life: number
  color: string
  kind: 'star' | 'dot' | 'confetti' | 'heart'
}
const sparkle = new Path2D('M0 -1 Q.1 -.14 .83 0 Q.1 .14 0 1 Q-.1 .14 -.83 0 Q-.1 -.14 0 -1')
const heart = new Path2D('M0 .83 C-2 -.7 -.42 -1.2 0 -.49 C.42 -1.2 2 -.7 0 .83')
const gold = ['#fffef1', '#ffed82', '#ffc53b', '#fff7a6', '#fff']
const colors = ['#ffc63d', '#ff7b78', '#94e3bb', '#70cacd', '#be8df4', '#fff0ad']

export class Effects {
  private surface = document.querySelector<HTMLCanvasElement>('#particles')!
  private ctx = this.surface.getContext('2d')!
  private frame = 0
  private last = 0
  private particles: Particle[] = []
  private factor = 1
  reduced = false
  constructor() {
    window.addEventListener('resize', () => this.resize())
    this.resize()
  }
  private resize() {
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    this.surface.width = Math.ceil(innerWidth * ratio)
    this.surface.height = Math.ceil(innerHeight * ratio)
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    this.factor = Math.min(1.35, Math.max(0.68, Math.min(innerWidth / 1050, innerHeight / 700)))
  }
  private run() {
    if (!this.frame) {
      this.last = performance.now()
      this.frame = requestAnimationFrame(this.draw)
    }
  }
  private draw = (t: number) => {
    const ctx = this.ctx
    const dt = Math.max(0, Math.min(0.04, (t - this.last) / 1000))
    this.last = t
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    this.particles = this.particles.filter(p => t - p.start < p.life)
    for (const p of this.particles) {
      if (t < p.start) continue
      const f = (t - p.start) / p.life
      p.x += p.dx * dt
      p.y += p.dy * dt
      p.dy += p.gravity * dt
      p.angle += p.spin * dt
      const size = p.radius * (p.kind === 'confetti' ? 1 : Math.sqrt(1 - f) * Math.min(1, 0.5 + f * 7))
      ctx.save()
      ctx.globalAlpha = Math.min(1, (1 - f) * 2.5)
      ctx.fillStyle = p.color
      ctx.translate(p.x, p.y)
      ctx.rotate(p.angle)
      ctx.scale(size, size)
      if (p.kind === 'star' || p.kind === 'heart') {
        ctx.shadowBlur = 6
        ctx.shadowColor = p.color
        ctx.fill(p.kind === 'star' ? sparkle : heart)
      } else if (p.kind === 'dot') {
        ctx.beginPath()
        ctx.arc(0, 0, 1, 0, 2 * Math.PI)
        ctx.fill()
      } else ctx.fillRect(-0.55 * Math.cos(f * 18), -1, 1.1 * Math.cos(f * 18), 2)
      ctx.restore()
    }
    this.frame = this.particles.length ? requestAnimationFrame(this.draw) : 0
  }
  burst(p: Point, count = 32, scale = 1, love = false) {
    if (this.reduced) return
    const k = scale * this.factor
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4
      const velocity = (85 + Math.random() * 240) * k
      const large = i % 2 === 0
      this.particles.push({
        x: p.x + Math.cos(a) * 25 * k,
        y: p.y + Math.sin(a) * 25 * k,
        dx: Math.cos(a) * velocity * (love ? 0.46 : 1),
        dy: love ? (-160 - Math.random() * 135) * k : Math.sin(a) * velocity - 96 * k,
        gravity: (love ? 15 : 420) * k,
        radius: (large ? 6 + Math.random() * 9 : 2 + Math.random() * 2.5) * k,
        angle: 0,
        spin: (Math.random() - 0.5) * 5,
        life: 500 + Math.random() * 690,
        start: performance.now() + Math.random() * 110,
        color: love && large ? '#ff7180' : gold[i % gold.length],
        kind: large ? (love ? 'heart' : 'star') : 'dot',
      })
    }
    this.run()
  }
  confetti(count = 100) {
    if (this.reduced) return
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * innerWidth,
        y: -30,
        dx: (Math.random() - 0.5) * 140,
        dy: 80 + Math.random() * 100,
        spin: (Math.random() - 0.5) * 10,
        angle: Math.random() * 6,
        gravity: 90 + Math.random() * 90,
        start: performance.now() + Math.random() * 1100,
        life: 3500,
        radius: (4 + Math.random() * 7) * this.factor,
        color: colors[i % colors.length],
        kind: 'confetti',
      })
    }
    this.run()
  }
  bounce(node: Element, scale = 1.16) {
    if (this.reduced) return
    node.animate(
      [
        { scale: '.84' },
        { scale: String(scale), offset: 0.42 },
        { scale: '.97', offset: 0.76 },
        { scale: '1' },
      ],
      { duration: 380, easing: 'ease-out' },
    )
  }
  shake(node: Element) {
    if (this.reduced) return
    node.animate(
      [0, -6, 5, -4, 3, 0].map(x => ({ translate: `${x}px 0` })),
      { duration: 280, easing: 'ease-out' },
    )
  }
  fly(src: string, a: Point, b: Point, width: number, ms = 380, delay = 0, endScale = 0.65, bend = 60) {
    if (this.reduced) return
    const icon = document.createElement('img')
    icon.src = src
    icon.className = 'flying'
    Object.assign(icon.style, {
      height: width + 'px',
      width: width + 'px',
      left: a.x - width / 2 + 'px',
      top: a.y - width / 2 + 'px',
    })
    document.querySelector('#fx')!.append(icon)
    const dx = b.x - a.x,
      dy = b.y - a.y
    const keys = Array.from({ length: 15 }, (_, i) => {
      const t = i / 14,
        arc = Math.sin(t * Math.PI)
      return {
        opacity: i === 14 ? 0 : 1,
        transform: `translate(${dx * t}px,${dy * t - bend * arc * this.factor}px) scale(${1 + 0.18 * arc - (1 - endScale) * t}) rotate(${arc * 15}deg)`,
      }
    })
    const animation = icon.animate(keys, {
      duration: ms,
      delay,
      easing: 'cubic-bezier(.36,.03,.69,.97)',
      fill: 'both',
    })
    animation.onfinish = animation.oncancel = () => icon.remove()
  }
}
