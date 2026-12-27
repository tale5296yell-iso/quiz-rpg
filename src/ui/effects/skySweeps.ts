import {
  clamp,
  ease,
  glow,
  noise,
  type SweepFrame,
  type SweepPainter,
  spark,
  stroke,
} from './sweepBrush.ts'
import { drop, sheet } from './waterPaint.ts'

type Brush = SweepFrame['c']
type Point = SweepFrame['from']
const { PI, cos, sin, min, atan2 } = Math
const tau = PI * 2

// 風と潮の筋。一端だけ太くせず、うねりの途中に光を残す。
function ribbon(c: Brush, point: (u: number) => Point, r: number, tint: string, shine: string) {
  if (r <= 0) return
  c.beginPath()
  for (let i = 0; i <= 24; i++) {
    const { x, y } = point(i / 24)
    c.lineTo(x, y)
  }
  stroke(c, shine, min(r * 0.34, 1.6))
  for (let i = 24; i >= 0; i--) {
    const u = i / 24
    const { x, y } = point(u)
    c.lineTo(x, y + r * sin(PI * u))
  }
  c.fillStyle = tint
  c.fill()
}

// タマテガメ。奥から海水を集め、渦の眼が沈むほど外縁がせり上がる。
function tamategame({ c, t, from, width, height, targets, s }: SweepFrame) {
  const down = clamp((t - 0.14) / 0.36) ** 2
  const age = clamp(2 * t - 1)
  const size = ease(t * 3.2)
  const rx = width * size * (0.39 + 0.19 * down)
  const ry = rx * 0.31
  if (t > 0 && t < 0.765) {
    c.save()
    c.translate(
      from.x + (width * 0.5 - from.x) * down,
      from.y + (height - ry * 0.65 - from.y) * down + age * ry,
    )
    c.globalAlpha *= clamp(t * 12) * clamp((0.765 - t) * 5)
    c.save()
    c.scale(1, 0.31)
    const tide = c.createRadialGradient(0, rx * 0.14, 0, 0, 0, rx)
    tide.addColorStop(0, '#031637ee')
    tide.addColorStop(0.2, '#052855ed')
    tide.addColorStop(0.44, '#025ba6ef')
    tide.addColorStop(0.76, '#0fbec7cd')
    tide.addColorStop(1, '#8af6ff00')
    c.fillStyle = tide
    c.fillRect(-rx, -rx, 2 * rx, 2 * rx)
    c.restore()
    const tidePoint = (radius: number, a: number) => {
      const swell = sin(7 * a - 47 * t) + 0.32 * sin(18 * a - 35 * t) + 0.25 * sin(37 * a - 103 * t)
      return {
        x: rx * radius * cos(a),
        y: ry * (radius * sin(a) + 0.33 * (1 - radius) - radius * swell * 0.14),
      }
    }
    for (let i = 0; i < 63; i++) {
      const start = noise(i) * tau + t * (i % 2 ? 22 : 16)
      const radius = 0.19 + 0.93 * noise(i + 39)
      const edge = radius > 0.69
      ribbon(
        c,
        (u) => tidePoint(radius * (1 - u * 0.46), start + u * (0.79 + 2.32 * noise(i + 130))),
        s * size * (2 + noise(i * 17) * 9),
        i % 4 === 0 ? '#002e7988' : edge ? '#abffff86' : '#33acd4a6',
        edge ? '#eaffff' : '#76faff70',
      )
    }
    for (let i = 0; i < 235; i++) {
      const p = (noise(i) + t * 1.93) % 1
      const a = noise(5 * i) * tau + 19 * t
      const { x, y } = tidePoint((1.18 - 0.6 * p) * (0.8 + 0.31 * noise(i * 9)), a)
      const h = 4 * p * (1 - p) * noise(i * 3) ** 2 * ry * 0.83
      drop(
        c,
        x,
        y - h,
        (0.75 + noise(i * 11) ** 3 * 2.75) * s,
        atan2(0.31 * cos(a), -sin(a)),
        1.5,
        clamp(7 * p) * clamp(5 - 5 * p),
      )
    }
    c.restore()
  }
  if (!age) return
  for (const [idx, target] of targets.entries()) {
    c.save()
    c.translate(target.x, target.y)
    c.scale(s, s)
    glow(c, 0, -5, 72, '#c6ffff', clamp(1 - age * 2))
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      const k = 37 + idx * 31 + side
      sheet(c, k, age * 1.19, 60, side > 0 ? 84 : 130, 32, -21, 1)
      c.restore()
    }
    for (let i = 0; i < 99; i++) {
      const j = i + idx * 171
      const p = age - 0.17 * noise(j + 8)
      if (p <= 0) continue
      const v = 180 + noise(j * 19) * 446
      const dx = noise(j + 12) * 318 - 188
      drop(
        c,
        dx * p + 32 * sin(j),
        p * (735 * p - v),
        0.51 + noise(j * 4) ** 4 * 2.8,
        atan2(1470 * p - v, dx),
        1 + Math.abs(v - 1470 * p) * 0.002,
        clamp(5 - 5 * age),
      )
    }
    c.restore()
  }
}

// 羽根と葉は途中で裏返す。羽軸の両側は反射が違い、風に押されて先がしなる。
function vane(
  c: Brush,
  x: number,
  y: number,
  a: number,
  roll: number,
  r: number,
  feather: boolean,
  i: number,
) {
  if (r <= 0) return
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(r, r * roll * (feather ? 0.21 : 0.43))
  c.beginPath()
  c.moveTo(-1, 0)
  c.quadraticCurveTo(-0.55, -1.82, 1, -0.16)
  c.quadraticCurveTo(0.15, 1.45, -1, 0)
  c.fillStyle = feather ? '#ffdb8c' : i % 3 ? '#587530' : '#ba5720'
  c.fill()
  stroke(c, feather ? '#fff3cf' : '#ffd85e', 0.07)
  c.beginPath()
  c.moveTo(-1, 0)
  c.quadraticCurveTo(-0.55, -1.82, 1, -0.16)
  c.quadraticCurveTo(-0.28, -0.37, -1, 0)
  c.fillStyle = feather ? '#fffbea' : i % 3 ? '#bed34c' : '#ffba39'
  c.fill()
  c.beginPath()
  c.moveTo(-1.28, 0.28)
  c.quadraticCurveTo(-0.47, -0.38, 1, -0.16)
  stroke(c, '#fff2bd', 0.078)
  c.restore()
}

// アマツバサ。左右の翼で空気を押し、交差した風が札の列で雲を割る。
function amatsubasa({ c, t, targets, s, at, width, height }: SweepFrame) {
  const age = clamp(t * 2 - 1)
  for (const side of [-1, 1]) {
    const wing = at(side < 0 ? 0.18 : 0.78, 0.25)
    const power = sin(PI * clamp(t * 3.4))
    glow(c, wing.x, wing.y, s * 68, '#fff0a1', power * 0.68)
    const flight = clamp((t - 0.12) / 0.38)
    if (flight > 0 && age < 0.43) {
      c.save()
      c.globalAlpha *= clamp(flight * 6) * clamp(2.1 - age * 5)
      for (let i = 0; i < 17; i++) {
        const tip = flight ** 1.56
        const tail = tip * ease(age * 2.35)
        const k = i + side * 40
        const aimed =
          targets[side < 0 ? i % targets.length : targets.length - 1 - (i % targets.length)]
        const end = (aimed?.x ?? width / 2) + (noise(k) - 0.5) * s * 37
        const path = (v: number) => {
          const u = tail + (tip - tail) * v
          return {
            x:
              wing.x +
              (end - wing.x) * u +
              side *
                s *
                (51 * sin(PI * u * 1.65) * (1 - u * u) + (noise(k * 5) - 0.5) * 93 * (1 - u)),
            y:
              wing.y +
              (height - wing.y) * u ** 1.52 +
              s * (1 - u) * (40 * sin(u * PI) - 66 * noise(2 * k)),
          }
        }
        ribbon(
          c,
          path,
          (tip - tail) * s * (6 + 16 * noise(k * 3)),
          i % 4 ? '#fffbe43a' : '#ffbd4b73',
          i % 3 ? '#fffff9cf' : '#ffe484',
        )
        const p = path((noise(k + 100) + t * 3) % 1)
        spark(c, p.x, p.y, s * 7 * noise(i * 9), '#fff8d8', t * 7)
      }
      c.restore()
    }
    // 風圧で横へちぎれる雲。濃い陰と夕日の縁を分ける。
    for (let j = 0; j < 19; j++) {
      const i = j + side * 31
      const p = ease(age * 1.72)
      const x = width * (0.5 + side * (noise(i) * 0.47 + 0.44 * p))
      const y = height - s * (9 + noise(5 * i) * 29 + age * 115)
      const r = (19 + noise(i * 8) * 40) * s
      const a = clamp((t - 0.14) * 5) * clamp(1 - 1.37 * age)
      glow(c, x, y, r, '#7f86bc', 0.34 * a)
      glow(c, x, y - 0.3 * r, r * 0.89, '#fff9e3', 0.56 * a)
    }
  }
  if (!age) return
  for (const [idx, target] of targets.entries()) {
    const { x, y } = target
    glow(c, x, y, 86 * s, '#fff4b0', clamp(1 - age * 3))
    for (let j = 0; j < 16; j++) {
      const k = idx * 61 + j
      const a = (noise(k) - 0.5) * 2.7
      const reach = age * (356 + noise(9 * k) * 139 - 245 * age) * s
      const xx = x + sin(a) * reach,
        yy = y - cos(a) * reach
      const r = sin(PI * age) * s * (9 + 14 * noise(k * 3))
      if (j % 3 === 0) vane(c, xx, yy, a + age * 5, sin(k + age * 9), r, true, k)
      else spark(c, xx, yy, r * 0.64, '#fff4bb', a)
    }
  }
}

// 半透明の結晶。先端の斜面、青い影、白い稜線を別の面として描く。
function crystal(c: Brush, x: number, y: number, angle: number, r: number, h: number) {
  if (h < 0.4 || r < 0.15) return
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(r, h)
  const g = c.createLinearGradient(0, 0, 0, -1)
  g.addColorStop(0, '#213884d3')
  g.addColorStop(0.46, '#2e98f3e3')
  g.addColorStop(0.89, '#a7fafff2')
  g.addColorStop(1, '#f8ffff')
  c.beginPath()
  c.moveTo(-0.66, 0)
  c.lineTo(-1, -0.61)
  c.lineTo(-0.07, -1)
  c.lineTo(1, -0.73)
  c.lineTo(0.64, 0)
  c.closePath()
  c.fillStyle = g
  c.fill()
  c.beginPath()
  c.moveTo(-0.07, -1)
  c.lineTo(1, -0.73)
  c.lineTo(-0.15, -0.5)
  c.lineTo(-1, -0.61)
  c.fillStyle = '#e5ffffbc'
  c.fill()
  c.beginPath()
  c.moveTo(-0.15, -0.5)
  c.lineTo(1, -0.73)
  c.lineTo(0.64, 0)
  c.lineTo(0.11, 0)
  c.fillStyle = '#2744b979'
  c.fill()
  c.beginPath()
  c.moveTo(-0.66, 0)
  c.lineTo(-1, -0.61)
  c.lineTo(-0.07, -1)
  c.lineTo(-0.15, -0.5)
  c.lineTo(0.11, 0)
  stroke(c, '#f1ffff', 0.07)
  c.restore()
}

// ヒョウガリュウ。額で集束した光を上空で氷に変え、刺さった地点から結晶が伸びる。
function shizukazuno({ c, t, from, targets, s, height }: SweepFrame) {
  const age = clamp(2 * t - 1)
  const power = sin(PI * clamp(t / 0.38))
  glow(c, from.x, from.y, s * 78, '#5bedff', power)
  spark(c, from.x, from.y, s * 48 * power, '#f8ffff', t * 4)
  if (t < 0.3) {
    for (let i = 0; i < 60; i++) {
      const p = clamp((t - noise(i) * 0.12) / 0.18)
      const d = s * (1 - p) * (52 + 60 * noise(i * 7))
      const a = t * 9 + i * 2.4
      spark(c, from.x + cos(a) * d, from.y + sin(a) * d, 8 * s * sin(p * PI), '#dafaff', a)
    }
  }
  for (const [idx, target] of targets.entries()) {
    const { x, y } = target
    if (t < 0.5) {
      for (let j = 0; j < 12; j++) {
        const k = idx * 23 + j
        const delay = 0.13 + 0.12 * noise(k)
        const u = clamp((t - delay) / (0.5 - delay))
        if (!u) continue
        const size = ease(u * 3) * s * (j === 0 ? 1.42 : noise(4 * k) * 0.85 + 0.18)
        const spread = j === 0 ? 0 : noise(k + 16) - 0.5
        const rise = min(height * 0.55, 106 * s)
        const xx =
          from.x + u * (x - from.x + spread * 86 * s) + sin(PI * u) * s * (30 + spread * 157)
        const yy = from.y + (y - from.y) * u * u - rise * sin(PI * u) * (1 + spread * 0.7)
        const angle =
          atan2(
            2 * u * (y - from.y) - rise * PI * cos(PI * u) * (1 + spread * 0.7),
            x - from.x + spread * 86 * s + PI * cos(PI * u) * s * (30 + spread * 157),
          ) +
          PI / 2
        const h = size * (18 + 28 * u)
        glow(c, xx, yy, 24 * size, '#82ceff', 0.52)
        crystal(c, xx - h * sin(angle) * u, yy + h * cos(angle) * u, angle, 6 * size, h)
        spark(c, xx, yy, 5 * size, '#ffffff', j + t * 7)
      }
      continue
    }
    const melt = clamp((0.87 - age) * 2.8)
    const grow = ease(age * 4.8)
    glow(c, x, y, 99 * s, '#94dfff', melt * 0.95)
    c.save()
    c.globalAlpha *= melt
    for (let j = -3; j <= 3; j++) {
      const n = noise(idx * 15 + j)
      const h = s * grow * (65 + n * 73 - 4 * j * j)
      const a = j * 0.285 + (n - 0.5) * 0.19
      const start = x + 6 * j * s
      crystal(c, start, y + 4, a, s * (10 + n * 8) * grow, h)
      spark(
        c,
        start + h * sin(a),
        y + 4 - h * cos(a),
        s * (4 + 12 * sin(age * 10 + j) ** 6),
        '#fcffff',
        j + age * 3,
      )
    }
    c.restore()
    glow(c, x, y, 67 * s, '#f1ffff', clamp(1 - age * 3))
    for (let j = 0; j < 52; j++) {
      const k = j + idx * 67
      const p = age - 0.24 * noise(k * 9)
      if (p <= 0) continue
      const r = s * clamp((1 - age) * 5) * (0.4 + noise(k * 2))
      const xx = x + p * (noise(k) - 0.5) * 310 * s
      const yy = y + p * (463 * p - 262 - 274 * noise(k * 7)) * s
      if (j % 3 === 0) crystal(c, xx, yy, k + p * 11, r * 3, r * 10)
      else spark(c, xx, yy, 5 * r, '#efffff', p * 8 + j)
    }
  }
}

// モリホウ。両翼から金色の葉を集め、渦を細く絞ってから札ごとにほどく。
function shizumori({ c, t, at, targets, width, height, s }: SweepFrame) {
  const age = clamp(2 * t - 1)
  const charge = clamp(t * 4)
  const fall = clamp((t - 0.2) / 0.3) ** 1.5
  const center = at(0.5, 0.54)
  const base = center.y + fall * (height - center.y)
  const fade = clamp(1 - 2.1 * age)
  const coil = (p: number, a: number) => {
    const r = width * (0.08 + 0.36 * p ** 1.3) * ease(charge) * (1 + age)
    return {
      x: center.x + r * cos(a) + 13 * s * sin(p * 7 + t * 17),
      y: base - s * 126 * p * fall + sin(a) * r * 0.24 + age * 147 * s,
    }
  }
  if (fade) {
    c.save()
    c.globalAlpha *= fade * ease(charge)
    for (let i = 0; i < 14; i++) {
      const a = 19 * t + i * 2.4
      const v = noise(i) * 0.7
      ribbon(
        c,
        (u) => coil(v + 0.3 * u, a - u * 4.31),
        s * (4 + 14 * noise(17 * i)),
        i % 3 ? '#97c6404f' : '#ffad275c',
        i % 3 ? '#d6ee6a9e' : '#fff098dc',
      )
    }
    for (let i = 0; i < 98; i++) {
      const n = noise(i + 31)
      const a = t * (16 + 9 * n) + i * 2.4
      const side = i % 2 ? -1 : 1
      const wing = at(0.5 + side * (0.24 + 0.2 * n), 0.14 + 0.45 * noise(i * 5))
      const p = ease((t - noise(i * 4) * 0.14) * 4)
      const swirl = coil(noise(9 * i), a)
      const x = wing.x + (swirl.x - wing.x) * p
      const y = wing.y + (swirl.y - wing.y) * p
      const r = s * (4 + 9 * n) * (1 + 0.42 * sin(a))
      if (i % 4 === 0) {
        glow(c, x, y, r * 1.83, '#fed537', 0.6)
        spark(c, x, y, r * 0.74, '#fff286', a)
      } else
        vane(c, x, y, atan2(cos(a) * 0.24, -sin(a)) + 0.4 * sin(a), cos(4 * a + n), r, false, i)
    }
    c.restore()
  }
  if (!age) return
  for (const [idx, { x, y }] of targets.entries()) {
    glow(c, x, y, s * 70, '#fbe737', clamp(1 - age * 2.6))
    for (let j = 0; j < 38; j++) {
      const k = j + idx * 71
      const p = age - 0.12 * noise(k)
      if (p < 0) continue
      const a = k * 2.4 + p * 11
      const xx = x + s * (cos(a) * 61 * ease(p * 2) + p * 140 * (noise(k * 19) - 0.5))
      const yy = y - s * p * (175 + 305 * noise(k * 7) - 472 * p)
      const r = (3 + 12 * noise(k + 19)) * clamp(6 - 6 * age) * s * ease(p * 8)
      if (j % 2) spark(c, xx, yy, r * 0.57, '#fff5ae', a)
      else vane(c, xx, yy, 0.52 * a, cos(2 * a), r, false, k)
    }
  }
}
export const skySweeps = { tamategame, amatsubasa, shizukazuno, shizumori } satisfies Record<
  string,
  SweepPainter
>
