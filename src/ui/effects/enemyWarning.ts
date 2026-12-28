// ぬしの攻撃予告。粒と光の筋は試作の592px幅を基準に、立ち絵や仲間の札は実際の位置を使う。
import { enemyVisual } from './enemyVisual.ts'
import { clamp, type SweepFrame } from './sweepBrush.ts'

type Warning = 'enemyCharge' | 'sweepWarning'
type Brush = SweepFrame['c']
type Point = SweepFrame['from']
const { sin, cos, PI, max, min } = Math

export function warningOrigin(baseId: string, warning: Warning, hasPortrait = true): Point {
  if (!hasPortrait) return { x: 0.5, y: 0.5 }
  const all = warning === 'sweepWarning'
  if (baseId === 'shishiou') return all ? { x: 0.46, y: 0.41 } : { x: 0.79, y: 0.6 }
  if (baseId === 'maou') return { x: all ? 0.598 : 0.86, y: 0.405 }
  return enemyVisual(baseId)
}

function smooth(v: number) {
  const u = clamp(v)
  return u * u * (3 - 2 * u)
}

// 同じ予告は同じ軌道。描画中に毎回粒の初期値を作り直さない。
function seed(i: number) {
  const n = sin(892 * i + 31) * 2435
  return n - Math.floor(n)
}
const embers = Array.from({ length: 105 }, (_, i) => ({
  start: 0.56 * seed(i + 23),
  span: 0.31 + 0.27 * seed(i + 113),
  angle: seed(i) * 2 * PI,
  distance: 95 + 200 * seed(i + 2),
  radius: 1 + 2.2 * seed(i + 5),
  twist: 0.66 + 0.6 * seed(i + 4),
}))

function glow(c: Brush, x: number, y: number, w: number, h: number, color: string, alpha: number) {
  if (alpha <= 0) return
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  c.globalAlpha = clamp(alpha)
  const d = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  d.addColorStop(0, color)
  d.addColorStop(0.29, `${color}aa`)
  d.addColorStop(0.58, `${color}46`)
  d.addColorStop(1, `${color}00`)
  c.fillStyle = d
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}

function star(c: Brush, x: number, y: number, w: number, a: number) {
  if (a < 0.001) return
  glow(c, x, y, w, w, '#ff7921', a)
  glow(c, x, y, w * 0.42, w * 0.37, '#ffe6ae', a)
  c.save()
  c.translate(x, y)
  c.rotate(-0.23)
  c.globalAlpha = a
  c.fillStyle = '#fffad3'
  for (let j = 0; j < 2; j++) {
    c.rotate(PI / 2)
    c.beginPath()
    c.moveTo(-w, 0)
    c.lineTo(0, -w * 0.065)
    c.lineTo(w, 0)
    c.lineTo(0, w * 0.065)
    c.fill()
  }
  c.restore()
}

// 曲線の法線を一度だけ求め、太さの異なる光の層で共有する。両端は細く消える。
function ribbon(c: Brush, path: (u: number) => Point, steps = 30) {
  const points = Array.from({ length: steps + 1 }, (_, i) => path(i / steps))
  const edges = points.map(({ x, y }, i) => {
    const prev = points[i - 1] ?? { x, y }
    const next = points[i + 1] ?? { x, y }
    const angle = Math.atan2(next.y - prev.y, next.x - prev.x) + PI / 2
    const weight = sin((PI * i) / steps)
    return { x, y, dx: cos(angle) * weight, dy: sin(angle) * weight }
  })
  return (width: number, col: string, alpha: number) => {
    c.globalAlpha = clamp(alpha)
    c.fillStyle = col
    c.beginPath()
    for (const p of edges) c.lineTo(p.x + p.dx * width, p.y + p.dy * width)
    for (let i = steps; i >= 0; i--) {
      const p = edges[i]
      if (p) c.lineTo(p.x - p.dx * width, p.y - p.dy * width)
    }
    c.fill()
  }
}

export function warningFrame(progress: number, warning: Warning) {
  const all = warning === 'sweepWarning'
  // 試作の最後の扇が消える時点までを、予告の長さに合わせる。
  const t = progress * 1.36
  const u = clamp(t)
  const gather = smooth(t / 0.25) * (1 - smooth((t - 0.79) / 0.24))
  const core = smooth(t / 0.67) * (1 - smooth((t - 0.89) / 0.21))
  const fan = all ? smooth((t - 0.46) / 0.29) * (1 - smooth((t - 1.1) / 0.26)) : 0
  const hue = all ? '#ff8122' : '#ff1820'
  const color = all ? '#ffbb40' : '#ff4a24'
  return { t, u, gather, core, fan, hue, color }
}

export function paintEnemyWarning(
  {
    c,
    from,
    width,
    height,
    targets,
    t: progress,
  }: Pick<SweepFrame, 'c' | 'from' | 'width' | 'height' | 'targets' | 't'>,
  warning: Warning,
) {
  const all = warning === 'sweepWarning'
  const { t, u, gather, core, fan, hue, color } = warningFrame(progress, warning)
  const scale = min(width / 592, height / 500)
  if (scale <= 0 || progress <= 0 || progress >= 1) return
  c.save()
  c.scale(scale, scale)
  c.globalCompositeOperation = 'lighter'
  const x = from.x / scale
  const y = from.y / scale
  const floor = height / scale
  const middle = width / scale / 2
  if (!all) glow(c, middle, floor - 32, 242, 27, hue, gather * 0.32)
  glow(c, x, y, 145, 121, hue, core * 0.44)
  if (gather > 0) {
    for (const [i, e] of embers.entries()) {
      const age = (u - e.start) / e.span
      if (age <= 0 || age >= 1) continue
      const power = sin(PI * age) * gather
      const path = (f: number) => {
        const d = e.distance * (1 - f ** 1.6)
        const q = e.angle + e.twist * f
        return { x: x + d * cos(q), y: y + d * sin(q) * 0.76 }
      }
      const p = path(age)
      const r = e.radius
      glow(c, p.x, p.y, r * 3, r * 3, hue, power * 0.53)
      ribbon(c, (f) => path(max(0, age - (1 - f) * 0.1)), 6)(r * 0.45, color, power * 0.9)
      if (i % 11 === 1) star(c, p.x, p.y, 10, power)
      else glow(c, p.x, p.y, r, r, '#fff4a4', power)
    }
    for (let i = 0; i < 9; i++) {
      const v = (t - 0.04 * i) / 0.53
      if (v <= 0 || v >= 1) continue
      const line = ribbon(c, (f) => {
        const w = max(0, v - (1 - f) * 0.42)
        const q = 2.4 * i + w * 2.08
        const l = (1 - w ** 1.28) * (148 + seed(i) * 146)
        return { x: x + cos(q) * l, y: y + sin(q) * l * 0.72 }
      })
      const a = sin(v * PI) * gather
      line(9, hue, a * 0.085)
      line(4, hue, a * 0.26)
      line(1.35, color, a * 0.88)
      line(0.48, '#fff5cd', a * 0.7)
    }
  }
  if (core > 0) {
    const size = (all ? 19 : 30) * (0.84 + 0.16 * sin(30 * t))
    glow(c, x, y, size * 2, size * 2, hue, core * 0.97)
    glow(c, x, y, size, size, color, core * 0.86)
    glow(c, x, y, size * 0.5, size * 0.5, '#fff3a6', core)
    for (let i = 0; i < 4; i++) {
      const q = i * 1.56 + 6 * u
      const z = (1.16 + 0.19 * sin(i + 9 * t)) * size + 80 * (1 - u) ** 3
      const line = ribbon(c, (f) => ({
        x: x + z * cos(q + f * 1.42),
        y: y + z * 0.88 * sin(q + f * 1.42),
      }))
      line(3, hue, core * 0.61)
      line(0.86, '#ffd698', core * 0.91)
    }
    star(c, x, y, size * 2.2, Math.exp(-((u - 0.76) ** 2) / 0.003) * 0.96)
  }
  if (fan > 0) {
    for (let k = 0; k < 3; k++) {
      const v = clamp((t - 0.33 - 0.047 * k) / 0.45)
      const line = ribbon(c, (f) => ({
        x: middle + (f - 0.5) * middle * 1.81 * v,
        y: floor - 77 + k * 17 + 48 * (1 - (2 * f - 1) ** 2) - 66 * (1 - v),
      }))
      line(9, hue, fan * 0.11)
      line(2.3, color, fan * (k === 0 ? 0.73 : 0.4))
      line(0.75, '#fff9bf', fan * 0.9)
    }
    for (const [i, target] of targets.entries()) {
      const cx = target.x / scale
      glow(c, cx, floor - 2, 85, 23, '#ff800a', fan * 0.88)
      glow(c, cx, floor - 1, 61, 3, '#fff77a', fan * 0.9)
      for (let k = 0; k < 16; k++) {
        const j = k + i * 19
        const w = (seed(j) + u * 1.6) % 1
        glow(c, cx + 116 * (seed(j + 31) - 0.5), floor - 36 * w, 2, 3, '#ffcb62', fan * sin(w * PI))
      }
    }
  }
  c.restore()
}
