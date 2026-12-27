// 大波。左右のうねりをひれから起こし、波頭が先に崩れ、引き波の上に飛沫を残す。
import { drop, sheet } from './waterPaint.ts'

type Brush = CanvasRenderingContext2D
type Point = { x: number; y: number }
const { sin, cos, PI, min, max } = Math
const sat = (v: number) => min(1, max(0, v))
const ease = (v: number) => 1 - (1 - sat(v)) ** 3
const rand = (i: number) => {
  const v = sin(i * 78.233 + 1.45) * 43758.5453
  return v - Math.floor(v)
}

function mist(c: Brush, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, `${color.slice(0, 7)}00`)
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}

// 波の背に沿う流線。根元を残して先が前に巻き、崩れ始める時刻も場所によってずらす。
function breaker(c: Brush, t: number, seed: number) {
  const curl = ease((t - 0.105) / 0.42)
  const fall = sat((t - 0.315) / 0.235) ** 2
  const length = 83 + 83 * curl + 23 * fall
  const height = 121 * (1 - 0.52 * fall)
  const flow = (u: number, v: number) => {
    const a = u * 2.28
    const churn = sin(13 * u + 6 * v - t * 23 + seed) + 0.38 * cos(28 * u + 11 * v - t * 38)
    const lip = u ** 4
    const ripple =
      sin(16 * v + seed + 16 * t) + 0.46 * sin(43 * v - t * 27) + 0.24 * cos(89 * v + seed)
    const x =
      length * (1 - cos(a * 0.66)) +
      32 * sin(PI * u) * u ** 2 +
      v * (161 * (1 - u) ** 3 + 33 * sin(PI * u) - 31 * lip) +
      2 * churn +
      lip * ripple * 7
    const y =
      -height * sin(a) * (1 - 0.35 * v) +
      lip * (fall * 39 + curl * 15 - 13 * v) +
      churn * 3 +
      lip * ripple * 9
    return { x, y }
  }
  const band = (
    v: number,
    w: number,
    lo: number,
    hi: number,
    color: string | CanvasGradient,
    steps = 10,
  ) => {
    c.beginPath()
    for (let i = 0; i <= steps; i++) {
      const p = flow(lo + ((hi - lo) * i) / steps, v)
      c.lineTo(p.x, p.y)
    }
    for (let i = steps; i >= 0; i--) {
      const p = flow(lo + ((hi - lo) * i) / steps, v + w * (0.12 + 0.88 * sin((PI * i) / steps)))
      c.lineTo(p.x, p.y)
    }
    c.fillStyle = color
    c.fill()
  }
  const water = c.createLinearGradient(0, -height, 0, 5)
  water.addColorStop(0, '#baffffca')
  water.addColorStop(0.26, '#1ecdd8c7')
  water.addColorStop(0.59, '#08649dc5')
  water.addColorStop(0.82, '#08487eb9')
  water.addColorStop(1, '#0eaad447')
  c.beginPath()
  for (let i = 0; i <= 42; i++) {
    const p = flow(i / 42, 0)
    c.lineTo(p.x, p.y)
  }
  for (let i = 1; i <= 46; i++) {
    const p = flow(1, i / 46)
    c.lineTo(p.x, p.y)
  }
  for (let i = 42; i >= 0; i--) {
    const p = flow(i / 42, 1)
    c.lineTo(p.x, p.y)
  }
  c.fillStyle = water
  c.fill()
  c.save()
  c.clip()
  mist(c, 75, -height * 0.74, 66, '#26ffe69e')
  mist(c, 82, -height * 0.28, 64, '#022f67cc')
  for (let i = 0; i < 58; i++) {
    const n = seed + i
    const v = rand(n) * 0.99
    const start = ((rand(n + 73) + t * (1.1 + rand(3 * n))) % 1) * 1.64 - 0.62
    const end = min(1, start + 0.1 + rand(7 * n) * 0.51)
    if (end <= 0 || start >= 1) continue
    band(
      v,
      0.011 + 0.14 * rand(13 * n) ** 3,
      max(0, start),
      end,
      i % 4 === 0 ? '#02205d77' : i % 3 === 0 ? '#edffff9e' : '#65f5ff72',
    )
  }
  for (let i = 0; i < 77; i++) {
    const u = (rand(i + seed) + t * 1.53) % 1
    const { x, y } = flow(u, rand(i * 9 + seed))
    c.fillStyle = i % 3 ? '#bcffffab' : '#efffffe6'
    c.beginPath()
    c.ellipse(x, y, 0.32 + rand(i + 12) * 0.92, 0.41 + rand(i * 17) * 1.72, u * 1.92, 0, 2 * PI)
    c.fill()
  }
  c.restore()
  for (let i = 0; i < 7; i++) {
    const { x, y } = flow(0.39 + i * 0.093, 0)
    mist(c, x, y, 17 + 6 * sin(17 * t + i), '#c9ffff8b')
  }
  // 波頭を吹きちぎる細かい飛沫。波の移動後も空中を進む。
  for (let i = 0; i < 66; i++) {
    const n = seed + i
    const p = (rand(n) + t * 3.6) % 1
    const top = flow(0.36 + rand(7 * n) * 0.45, 0)
    const vx = 110 * (rand(n * 13) - 0.28),
      vy = 43 + rand(n * 11) * 105
    const x = top.x + vx * p,
      y = top.y + p * (173 * p - vy)
    const r = (0.39 + rand(n * 23) ** 4 * 1.83) * sat(4 - 4 * p)
    drop(c, x, y, r, Math.atan2(346 * p - vy, vx), 1.37, 0.94)
  }
  // 波が巻く方向へ、太さの違う泡の筋を走らせる。
  for (let i = 0; i < 34; i++) {
    const n = seed + i
    const v = rand(n * 5) ** 2
    const u = 0.44 + rand(n) * 0.38 + 0.07 * sin(31 * t + i)
    band(v, 0.018 + 0.129 * rand(n * 11), u, 1, i % 3 ? '#dcffffad' : '#7ff8ffee')
  }
  for (let i = 0; i < 211; i++) {
    const n = i + seed
    const a = (rand(n) + t * 2.44) % 1
    const v = rand(n * 7)
    const u = 0.41 + 0.59 * min(1, a * 1.6)
    const { x, y } = flow(u, v * (0.24 + 0.76 * a))
    const f = max(0, a - 0.58)
    const dx = x + f * 94 + rand(n * 11) * 8
    const dy = y - 5 - 24 * rand(n * 17) ** 3 + f * (431 * f - 122)
    const r = (0.42 + 3.25 * rand(n * 3) ** 3) * sat(a * 6) * sat((1 - a) * 6)
    c.fillStyle = i % 4 ? '#efffffed' : '#a5f6ffdf'
    c.beginPath()
    c.arc(dx, dy, r, 0, 2 * PI)
    c.fill()
  }
}

// 手前の水面。流れがぶつかった場所に泡が寄り、細く切れて手前へ流れる。
function wash(c: Brush, t: number, span: number) {
  const at = (x: number) =>
    6 * sin(x * 0.052 - t * 32) + 4 * sin(x * 0.144 + t * 24) + 1.8 * cos(x * 0.39 - t * 15)
  const g = c.createLinearGradient(0, -47, 0, 17)
  g.addColorStop(0, '#0c81ba00')
  g.addColorStop(0.38, '#0c88c78f')
  g.addColorStop(0.75, '#64e7f5d3')
  g.addColorStop(1, '#c1ffff00')
  c.beginPath()
  for (let i = -70; i <= 70; i++) {
    const x = (span * i) / 70
    c.lineTo(x, at(x) - 47 + 35 * (i / 70) ** 8)
  }
  for (let i = 70; i >= -70; i--) {
    const x = (span * i) / 70
    c.lineTo(x, at(x) + 16 - 28 * (i / 70) ** 8)
  }
  c.fillStyle = g
  c.fill()
  for (let i = 0; i < 91; i++) {
    const u = (rand(i) + t * 2.7) % 1
    const x = (rand(i + 322) - 0.5) * span * 1.93 + sin(14 * t + i) * 12
    const y = at(x) + u * 36 - 29
    c.beginPath()
    const w = rand(i * 3) * 11 + 1
    c.moveTo(x - w, y)
    c.quadraticCurveTo(x, y + at(x + w) * 0.49, x + w, y - 3)
    c.lineWidth = 0.45 + rand(i * 13) ** 3 * 3.9
    c.strokeStyle = i % 5 ? '#dfffffb8' : '#137fbb70'
    c.stroke()
    for (let j = 0; j < 3; j++) {
      const n = i * 17 + j
      c.fillStyle = j === 2 ? '#bfffffd9' : '#ffffffeb'
      c.beginPath()
      c.arc(
        x + 19 * (rand(n) - 0.5),
        y - 29 * rand(n + 77) ** 3,
        0.46 + 1.9 * rand(n + 67) ** 3,
        0,
        PI * 2,
      )
      c.fill()
    }
  }
}

// 噴き上がる水の膜と、そこから離れて重力で戻る水滴。
function impact(c: Brush, age: number, seed: number) {
  const v = ease(age * 3)
  c.save()
  c.globalAlpha *= sat(1.3 - age * 2)
  mist(c, 0, -30 * v, 85, '#5beaffb5')
  mist(c, 0, -11, 54, '#ebffffdf')
  c.restore()
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    for (let j = 0; j < 2; j++) {
      const n = seed + j * 7 + side * 19
      sheet(
        c,
        n,
        age * (1.16 + 0.44 * rand(n)),
        12 + rand(n * 9) * 29 + j * 56,
        97 + 65 * rand(n * 2) - j * 16,
        18 + 16 * rand(n * 5),
        2,
        -2,
      )
    }
    c.restore()
  }
  for (let i = 0; i < 125; i++) {
    const n = seed + i
    const p = age - 0.16 * rand(n * 19)
    if (p <= 0) continue
    const vx = 435 * (rand(n) - 0.5)
    const vy = 145 + 553 * rand(n * 7)
    const x = p * vx + (rand(n * 3) - 0.5) * 52
    const y = p * (752 * p - vy)
    if (y > 3) continue
    const vel = 1504 * p - vy
    const r = 0.44 + rand(9 * n) ** 4 * 3.15
    drop(
      c,
      x,
      y,
      r,
      Math.atan2(vel, vx),
      1 + min(2, Math.abs(vel) / 285),
      sat(p * 20) * sat(5 - 5 * age),
    )
  }
}

export function paintEigonSweep(
  c: Brush,
  t: number,
  from: Point,
  targets: readonly Point[],
  width: number,
  height: number,
) {
  if (t <= 0 || t >= 1 || !targets.length || width <= 0 || height <= 0) return
  const scale = min(1.5, width / 350, height / 226)
  const run = sat((t - 0.11) / 0.39) ** 2
  const age = sat(2 * t - 1)
  const x = from.x + (width / 2 - from.x) * run
  const y = from.y + (height - 2 - from.y) * run
  const span = width * (0.499 + run * 0.107) * ease(t / 0.26)
  c.save()
  c.lineCap = c.lineJoin = 'round'
  if (t < 0.74) {
    c.save()
    c.translate(x, y)
    c.globalAlpha *= sat(t * 12) * sat((0.74 - t) * 6)
    for (const side of [1, -1]) {
      const left = side === 1
      const rise = ease((t - (left ? 0 : 0.037)) / 0.29)
      const collapse = 1 - ease(age * 5.4)
      if (!rise || !collapse) continue
      c.save()
      c.scale((side * span) / 178, scale * (left ? 1 : 0.76) * rise * collapse)
      c.translate(-178, 0)
      breaker(c, t + (left ? 0 : 0.025), left ? 59 : 199)
      c.restore()
    }
    c.scale(scale, scale)
    wash(c, t, span / scale)
    c.restore()
  }
  if (t >= 0.5) {
    targets.forEach((target, i) => {
      c.save()
      c.translate(target.x, target.y)
      c.scale(scale, scale)
      impact(c, age, i * 113 + 17)
      c.restore()
    })
  }
  c.restore()
}
