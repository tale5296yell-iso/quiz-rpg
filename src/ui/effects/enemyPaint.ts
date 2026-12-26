// 座標の原点は仲間の札の上端。上が負。弾の到着を画面の赤い縁が出る250msにそろえる。
import { type EnemyStyle, ENEMY_HIT_MS as hitMs } from './enemyVisual.ts'
import { flame } from './spellPaint.ts'
import { enemyWater } from './waterPaint.ts'

type Brush = CanvasRenderingContext2D
type Point = { x: number; y: number }
const { cos, sin, PI } = Math
export const ENEMY_FX_MS = 560
const color: Record<EnemyStyle, string> = {
  punch: '#ffb33d',
  hammer: '#ffb525',
  claw: '#77d7ff',
  ram: '#ffd99b',
  flame: '#ff6109',
  aqua: '#41cdff',
  bolt: '#9785ff',
  wind: '#4ceac7',
  leaf: '#adea46',
  light: '#ffd87a',
}
const clamp = (x: number) => Math.max(0, Math.min(1, x))
// 同じ粒の進路をフレーム間で保つ。
function noise(i: number) {
  const n = sin(78.233 * i + 21.03) * 43758.5453
  return n - Math.floor(n)
}
function glow(c: Brush, x: number, y: number, w: number, h: number, col: string, alpha: number) {
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  c.globalAlpha = clamp(alpha)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, col)
  g.addColorStop(0.4, `${col}77`)
  g.addColorStop(1, `${col}00`)
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}
function line(c: Brush, width: number, col: string, alpha: number) {
  c.lineWidth = width
  c.strokeStyle = col
  c.globalAlpha = clamp(alpha)
  c.stroke()
}
function shine(c: Brush, w: number, col: string, alpha: number) {
  line(c, 4 * w, col, 0.17 * alpha)
  line(c, 1.6 * w, col, 0.57 * alpha)
  line(c, 0.63 * w, '#fffefa', alpha)
}
function ray(
  c: Brush,
  x: number,
  y: number,
  dx: number,
  dy: number,
  w: number,
  col: string,
  alpha: number,
) {
  c.save()
  c.translate(x, y)
  c.rotate(Math.atan2(dy, dx))
  const r = Math.hypot(dx, dy)
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(r * 0.28, -w * 0.5)
  c.lineTo(r, 0)
  c.lineTo(r * 0.28, w * 0.5)
  c.fillStyle = col
  c.globalAlpha = clamp(alpha)
  c.fill()
  c.restore()
}
function wave(c: Brush, r: number, col: string, alpha: number) {
  c.beginPath()
  c.ellipse(0, 0, r, r * 0.38, -0.09, PI, 2 * PI)
  shine(c, 1.4, col, alpha)
}

// 打撃は一瞬の速度線と空気の輪。パンチには弾や炎を付けない。
function contact(c: Brush, style: EnemyStyle, from: Point, time: number) {
  const punch = style === 'punch'
  const end = clamp((time - 130) / 120) ** 2
  const fade = clamp((355 - time) / 95)
  if (!end || !fade) return
  const len = Math.hypot(from.x, from.y)
  c.save()
  c.rotate(Math.atan2(from.y, from.x))
  const front = len * (1 - end)
  const width = punch ? 21 : 33
  for (let i = 0; i < 17; i++) {
    const off = (noise(i) - 0.5) * width * 2
    const tail = (0.17 + 0.46 * noise(41 + i)) * len * end
    const s = front + noise(21 + i) * len * 0.19
    ray(
      c,
      s,
      off,
      tail,
      off * 0.3,
      i % 4 === 0 ? 3.4 : 1.4,
      i % 3 ? '#fff4d5' : '#ffc267',
      fade * end * 0.87,
    )
  }
  if (punch) {
    // 断続した輪を拳の進行方向に直交させる。
    for (let i = 0; i < 2; i++) {
      c.beginPath()
      c.ellipse(
        front + len * (0.16 + 0.17 * i),
        0,
        7 + 2 * i,
        27 + 7 * i,
        0,
        0.4 + i * PI,
        4.45 + i * PI,
      )
      shine(c, 1.8 - i * 0.7, '#ffc868', fade * end)
    }
  } else if (style === 'hammer') {
    c.beginPath()
    c.moveTo(len, 0)
    c.quadraticCurveTo(len * (1 - 0.33 * end), -72 * end, front, -146 * end * (1 - end))
    shine(c, 3.2, '#ffd36f', fade * end)
  }
  c.restore()
}
function claws(c: Brush, from: Point, time: number) {
  for (let i = -1; i <= 1; i++) {
    const u = clamp((time - 140 - i * 13) / 110)
    const v = clamp((time - 280) / 118)
    if (!u || v === 1) continue
    c.beginPath()
    for (let n = 0; n <= 16; n++) {
      const t = v + ((u - v) * n) / 16
      const x = from.x * (1 - t) + i * 16 - 35 * t * (1 - t)
      const y = (from.y - 28) * (1 - t) + t * 12
      c.lineTo(x, y)
    }
    shine(c, 2.5, '#62caff', 1 - v)
  }
}

function lightning(c: Brush, from: Point, t: number, fade: number, time: number) {
  const seed = Math.floor(time / 90) * 97
  const strength = fade * clamp(t * 3)
  c.beginPath()
  for (let i = 0; i <= 18; i++) {
    const u = (t * i) / 18
    const x = from.x * (1 - u) + sin(PI * u) * (noise(i + seed) - 0.5) * 31
    const y = from.y * (1 - u)
    c.lineTo(x, y)
    if (i % 4 === 2) {
      const side = i % 8 === 2 ? 1 : -1
      c.lineTo(x + side * 12, y + 6)
      c.lineTo(x + side * 17, y + 3)
      c.lineTo(x + side * (20 + noise(i) * 16), y + 14)
      c.moveTo(x, y)
    }
  }
  shine(c, 2.1, color.bolt, strength)
  if (t === 1) {
    c.beginPath()
    for (let i = 0; i < 7; i++) {
      const dx = (i - 3) * 17
      c.moveTo(0, 0)
      c.lineTo(dx * 0.55, -10 - noise(i) * 18)
      c.lineTo(dx * 0.43, -12 - noise(i) * 18)
      c.lineTo(dx, -24 - 35 * noise(i + seed))
    }
    shine(c, 1.12, color.bolt, strength)
  }
}

function flameStream(c: Brush, from: Point, t: number, fade: number) {
  const bend = -48
  const col = color.flame
  const at = (q: number) => ({
    x: from.x * (1 - q) + bend * sin(PI * q),
    y: from.y * (1 - q) - 6 * sin(PI * q),
  })
  const tip = at(t)
  for (let i = 0; i < 32; i++) {
    const q = t * (1 - noise(i) * 0.62)
    const pt = at(q)
    const r = noise(i + 31) * 13 * t
    const size = 7 + noise(i + 7) * 10
    glow(c, pt.x + r * cos(i), pt.y + r * sin(i), size, size * 1.23, '#ef3201', fade * 0.61)
  }
  glow(c, tip.x, tip.y, 38, 38, col, fade)
  glow(c, tip.x, tip.y, 17, 21, '#fffbc7', fade)
  for (let i = 0; i < 44; i++) {
    const q = t * noise(i)
    const pt = at(q)
    const d = noise(i + 56) * 30 * q
    const x = pt.x + d * cos(i),
      y = pt.y + d * sin(i)
    ray(c, x, y, 1, -12 * noise(i + 31), 1.65, '#ffd260', fade)
  }
}

function whirl(
  c: Brush,
  from: Point,
  leaf: boolean,
  t: number,
  late: number,
  time: number,
  fade: number,
) {
  const cx = from.x * (1 - t),
    cy = from.y * (1 - t) - 18 * t - 24 * late
  for (let i = 0; i < (leaf ? 5 : 11); i++) {
    const a = time * 0.023 + i * 2
    c.beginPath()
    c.ellipse(cx, cy + 3 * i - 17, (24 + 6 * i) * t, 10 + i, -0.22, a, a + 4.3)
    shine(c, 0.65 + noise(i) * 1.15, leaf ? color.leaf : color.wind, fade * (leaf ? 0.45 : 0.7))
  }
  for (let i = 0; i < 32; i++) {
    const a = time * 0.017 + i * 1.3,
      r = 18 + noise(i) * 55
    const x = cx + r * cos(a),
      y = cy - 39 * noise(i + 8) + sin(a) * 23
    if (!leaf) {
      ray(c, x, y, 12 * sin(a), 4, 1, '#f6fffa', fade)
      continue
    }
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.scale(1, 0.71 + sin(a) * 0.51)
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = clamp(fade)
    c.fillStyle = i % 3 ? '#9adc26' : '#ff98b4'
    c.beginPath()
    c.moveTo(-9, 0)
    c.quadraticCurveTo(-2, -9, 9, 0)
    c.quadraticCurveTo(0, 9, -9, 0)
    c.fill()
    ray(c, -7, 0, 14, 0, 1.25, '#fffed1', fade)
    c.restore()
  }
}
function magic(c: Brush, style: EnemyStyle, from: Point, time: number) {
  const t = clamp((time - 60) / 190),
    late = clamp((time - hitMs) / 210)
  const fade = clamp((time - 24) / 80) * (1 - late)
  if (!fade) return
  const col = color[style]
  glow(c, from.x, from.y, 29, 29, col, fade * 0.86)
  glow(c, from.x, from.y, 9, 9, '#fffac4', fade)
  switch (style) {
    case 'bolt':
      lightning(c, from, t, fade, time)
      break
    case 'flame':
      flameStream(c, from, t, fade)
      break
    case 'wind':
    case 'leaf':
      whirl(c, from, style === 'leaf', t, late, time, fade)
      break
    case 'light':
      for (let i = -1; i <= 1; i++) {
        const x = from.x + 16 * i
        c.beginPath()
        c.moveTo(x, from.y)
        c.lineTo(x * (1 - t) + 30 * i * t, from.y * (1 - t))
        shine(c, i ? 2.1 : 4.3, col, fade)
      }
      for (let i = 0; i < 30; i++) {
        const x = (noise(i) - 0.5) * 94,
          y = -noise(i + 23) * 94
        glow(c, x, y, 6, 1, col, fade)
        glow(c, x, y, 1, 8, '#fff3b4', fade)
      }
  }
}

function impact(c: Brush, style: EnemyStyle, age: number) {
  const col = color[style]
  const u = 1 - (1 - clamp(age / 240)) ** 3
  const flash = clamp(1 - Math.abs(age - 24) / 159)
  const fade = clamp((290 - age) / 180)
  const heavy = style === 'punch' || style === 'hammer' || style === 'ram'
  for (let i = 0; i < 47; i++) {
    const angle = PI * (1 + noise(i))
    const speed = noise(i + 16) * 92 + 18
    const dx = cos(angle) * speed,
      dy = sin(angle) * speed
    const x = dx * (0.2 + u * 0.84),
      y = dy * (0.2 + u * 0.84) + 0.00024 * age * age
    ray(c, x, y, -dx * 0.24, -dy * 0.24, 1.65, i % 3 ? col : '#fffde3', fade)
  }
  if (heavy) {
    for (let i = 0; i < 13; i++) {
      const angle = PI * (1 + i / 12) + noise(i) * 0.072
      const len = (style === 'punch' ? 79 : 54) * (0.45 + noise(i + 1) * 0.57)
      const x = cos(angle) * len,
        y = sin(angle) * len
      ray(c, 0, 0, x, y, 5 + noise(i) * 8, '#ff871d', flash)
      ray(c, 0, 0, x * 0.82, y * 0.82, 3.5, '#fffce2', flash)
    }
  }
  if (style !== 'bolt' && style !== 'claw') wave(c, 32 + u * 62, col, flash)
  glow(c, 0, 0, 59, 35, col, flash)
  glow(c, 0, 0, 25, 22, '#fffbe6', flash)
  glow(c, 0, 0, 77, 3, '#fff6d9', flash)
}

// 左右の尾の火は外に膨らみ、中央の火は顔の右を回り込む。出発をずらし、着弾はそろえる。
export function paintFoxFire(c: Brush, tails: Point[], targets: number[], time: number) {
  if (!targets.length || time < 0 || time >= ENEMY_FX_MS) return
  c.save()
  c.globalCompositeOperation = 'lighter'
  const fade = clamp((hitMs + 90 - time) / 90)
  if (fade) {
    for (const [i, from] of tails.entries()) {
      const start = 34 + 16 * Math.abs(i - 2)
      const strength = fade * clamp((time - start + 28) / 64)
      const t = clamp((time - start) / (hitMs - start))
      const target = targets[Math.floor(((i + 0.5) * targets.length) / tails.length)] ?? 0
      const bend = [-25, -7, 52, 10, 30][i] ?? 0
      const at = (u: number) => ({
        x: from.x + (target - from.x) * u * u + bend * sin(PI * u),
        y: from.y * (1 - u),
      })
      const tip = at(t)
      glow(c, from.x, from.y, 26, 21, '#ff8e15', strength * (1 - t))
      for (let j = 1; j <= 12; j++) {
        const u = t - j * 0.034
        if (u < 0) break
        const pt = at(u)
        const size = 15 - j
        const drift = 7 * sin(j + i * 4 + u * 6)
        glow(c, pt.x + drift, pt.y, size, size * 1.25, '#fa4004', strength * 0.58)
        ray(c, pt.x + drift, pt.y, drift * 0.3, -7 * noise(j + 15 * i), 1.8, '#ffe78c', strength)
      }
      const ahead = at(t + 0.01)
      glow(c, tip.x, tip.y, 28, 27, '#ff9722', strength)
      c.save()
      c.translate(tip.x, tip.y)
      c.rotate(Math.atan2(tip.x - ahead.x, ahead.y - tip.y))
      c.globalCompositeOperation = 'source-over'
      c.globalAlpha = strength
      flame(c, 34 + t * 11, 12, 10 * sin(i + t * 9))
      c.restore()
      glow(c, tip.x, tip.y, 11, 11, '#fff7b8', strength)
    }
  }
  if (time >= hitMs) {
    // 札ごとに一度だけ。残り一人でも五重に光らせない。
    for (const x of targets) {
      c.save()
      c.translate(x, 0)
      c.scale(0.72, 0.72)
      impact(c, 'flame', time - hitMs)
      c.restore()
    }
  }
  c.restore()
}

export function paintEnemyAttack(c: Brush, style: EnemyStyle, from: Point, time: number) {
  if (time < 0 || time >= ENEMY_FX_MS) return
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.globalCompositeOperation = 'lighter'
  switch (style) {
    case 'aqua':
      enemyWater(c, from, time, hitMs, ENEMY_FX_MS - hitMs)
      break
    case 'punch':
    case 'hammer':
    case 'ram':
      contact(c, style, from, time)
      break
    case 'claw':
      claws(c, from, time)
      break
    default:
      magic(c, style, from, time)
  }
  if (style !== 'aqua' && time >= hitMs) impact(c, style, time - hitMs)
  c.restore()
}
