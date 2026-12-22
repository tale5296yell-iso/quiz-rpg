// 技の作画。時間を入力にした描画だけを行い、端末の描画頻度に関係なく同じ形を返す。
// 着弾点を原点とし、敵の高さ約300の舞台で作画。実際の舞台に合わせる処理は BattleMagic。
import type { attackVisual } from './attackVisual.ts'

type Style = ReturnType<typeof attackVisual>
type Brush = CanvasRenderingContext2D
const { sin, cos, PI, min } = Math
const round = 2 * PI
const ease = (v: number) => 1 - (1 - v) ** 3

// 影・発光・芯。属性相性の情報には使わない。
const colors = {
  wind: ['#007c69', '#36efbb', '#eaffef'],
  slash: ['#4435ce', '#779fff', '#ffffff'],
  fire: ['#db2212', '#ff8121', '#fff8a4'],
  howl: ['#bd123d', '#ff4c25', '#ffdd8b'],
  strike: ['#9e3214', '#ffaf27', '#fffccd'],
  water: ['#1640c1', '#21cbff', '#e6ffff'],
  leaf: ['#157148', '#a3e740', '#fffdaf'],
  light: ['#9d3ad7', '#ffacfb', '#ffface'],
  spark: ['#7735e5', '#ffcd18', '#ffffbf'],
} as const
type Ink = readonly [string, string, string]

function glow(c: Brush, x: number, y: number, r: number, col: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, col)
  g.addColorStop(0.32, `${col}98`)
  g.addColorStop(1, `${col}00`)
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}

function blend(c: Brush, from: number, to: number, a: string, b: string, d: string) {
  const g = c.createLinearGradient(0, from, 0, to)
  g.addColorStop(0, a)
  g.addColorStop(0.48, b)
  g.addColorStop(1, d)
  return g
}

function gleam(c: Brush, x: number, y: number, r: number, ink: string) {
  c.beginPath()
  c.moveTo(x, y - r)
  for (const k of [1, -1]) {
    c.quadraticCurveTo(x + k * r * 0.07, y - k * r * 0.1, x + k * r * 0.7, y)
    c.quadraticCurveTo(x + k * r * 0.07, y + k * r * 0.1, x, y + k * r)
  }
  c.fillStyle = ink
  c.fill()
}

// 先が細い弧。外側の色から内側の白へ、光の幅に差を付ける。
function crescent(c: Brush, r: number, w: number, ink: Ink) {
  for (const scale of [1, 0.48, 0.13]) {
    c.beginPath()
    c.moveTo(-r, 0.23 * r)
    c.quadraticCurveTo(0, -0.54 * r - w * scale, r, 0.23 * r)
    c.quadraticCurveTo(0, -0.54 * r + w * scale, -r, 0.23 * r)
    c.fillStyle = scale === 1 ? `${ink[1]}55` : scale === 0.48 ? ink[1] : ink[2]
    c.fill()
  }
}

function plume(c: Brush, ink: Ink, leaf: boolean) {
  c.fillStyle = blend(c, -12, 13, ink[2], ink[1], ink[0])
  c.beginPath()
  c.moveTo(-28, 4)
  c.quadraticCurveTo(-13, -17, 29, -7)
  if (leaf) c.quadraticCurveTo(9, 16, -28, 4)
  else {
    c.lineTo(9, 4)
    c.lineTo(12, -1)
    c.lineTo(-1, 7)
    c.lineTo(1, 3)
    c.quadraticCurveTo(-10, 11, -28, 4)
  }
  c.fill()
  c.beginPath()
  c.moveTo(-33, 8)
  c.quadraticCurveTo(-8, -6, 27, -7)
  c.lineWidth = 1.5
  c.strokeStyle = ink[2]
  c.stroke()
}

function jewel(c: Brush, ink: Ink) {
  for (let i = 0; i < 4; i++) {
    c.rotate(PI / 2)
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(0, -(i % 2 ? 28 : 15))
    c.lineTo(i % 2 ? 15 : 28, 0)
    c.fillStyle = i === 1 ? '#fff8ec' : i === 0 ? ink[0] : i === 2 ? ink[1] : ink[2]
    c.fill()
  }
}

function drop(c: Brush, r: number, ink: Ink) {
  c.beginPath()
  c.arc(0, 0, r, 0, round)
  c.fillStyle = blend(c, -r, r, ink[0], ink[1], ink[2])
  c.fill()
  c.strokeStyle = ink[2]
  c.lineWidth = 1.2
  c.stroke()
  c.beginPath()
  c.arc(-0.32 * r, -0.4 * r, 0.24 * r, 0, round)
  c.fillStyle = 'white'
  c.fill()
}

function flame(c: Brush, h: number, w: number, twist: number, ink: Ink) {
  const curl = twist - 0.7 * w
  c.fillStyle = blend(c, -h, 6, `${ink[0]}b0`, ink[1], `${ink[2]}22`)
  c.beginPath()
  c.moveTo(0, 6)
  c.bezierCurveTo(-w * 2, -h * 0.36, twist + w, -h * 0.45, curl, -h)
  c.bezierCurveTo(twist + w * 1.6, -h * 0.79, -w * 0.2, -h * 0.31, w * 1.15, -h * 0.54)
  c.quadraticCurveTo(w * 1.3, -h * 0.19, 0, 6)
  c.fill()
  c.beginPath()
  c.moveTo(0, 3)
  c.bezierCurveTo(-w, -h * 0.22, twist * 0.48, -h * 0.34, twist * 0.34, -h * 0.63)
  c.quadraticCurveTo(w, -h * 0.16, 0, 3)
  c.fillStyle = blend(c, -h * 0.63, 4, ink[2], '#fffdda', `${ink[1]}44`)
  c.fill()
}

function bolt(c: Brush, r: number, phase: number, ink: Ink) {
  c.beginPath()
  c.moveTo(0, 0)
  for (let k = 1; k <= 8; k++)
    c.lineTo(
      (r * k) / 8,
      k === 8 ? 0 : r * (0.074 * sin(k * 7.8 + phase) + 0.05 * (k % 2 ? 1 : -1)),
    )
  for (const w of [11, 5, 2]) {
    c.lineWidth = w
    c.strokeStyle = w === 11 ? `${ink[0]}85` : w === 5 ? ink[1] : '#fffef7'
    c.stroke()
  }
}

function seed(c: Brush, style: Style, progress: number, ink: Ink) {
  c.rotate(-0.4 + progress * 0.5)
  switch (style) {
    case 'wind':
    case 'leaf':
      plume(c, ink, style === 'leaf')
      break
    case 'fire':
    case 'howl':
      c.rotate(PI)
      c.translate(0, 14)
      flame(c, 49, 13, 10 * sin(progress * 5), ink)
      break
    case 'water':
      drop(c, 14, ink)
      c.translate(-14, 15)
      drop(c, 6, ink)
      break
    case 'slash':
      c.rotate(-0.4 + progress)
      crescent(c, 40, 16, ink)
      break
    case 'spark':
      c.rotate(-1.1)
      c.translate(-25, 0)
      bolt(c, 50, progress * 6, ink)
      break
    case 'light':
    case 'strike':
      c.rotate(progress * 2)
      jewel(c, ink)
      break
  }
}

// 軌道を塗らず、技の小さな姿と遅れて消える数粒だけを描く。
export function fly(c: Brush, style: Style, x: number, y: number, progress: number) {
  const ink = colors[style]
  const at = (t: number) => {
    const p = t * t
    return { x: x * (1 - p), y: y * (1 - t) - min(y * 0.45, 68) * sin(t * PI) }
  }
  const pos = at(progress)
  c.save()
  c.globalAlpha = min(1, progress * 6)
  c.translate(pos.x, pos.y)
  c.rotate(Math.atan2(-x, y) * progress)
  c.scale(0.58 + progress * 0.65, 0.58 + progress * 0.65)
  c.globalCompositeOperation = 'lighter'
  glow(c, 0, 0, 42, ink[0])
  glow(c, 0, 0, 26, ink[1])
  c.globalCompositeOperation = 'source-over'
  seed(c, style, progress, ink)
  c.restore()
  for (let i = 1; i <= 7; i++) {
    const p = progress - i * 0.045
    if (p < 0) break
    const a = at(p)
    gleam(c, a.x + 12 * sin(i * 15), a.y + 9 * cos(i * 5), 7 - i * 0.78, i % 2 ? ink[2] : ink[1])
  }
}

function petals(c: Brush, style: 'wind' | 'leaf' | 'water', u: number, ink: Ink) {
  const water = style === 'water'
  if (water) {
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side * (0.44 + 0.69 * u), 0.32 + u * 0.76)
      c.rotate(0.86 - u * 1.32 + 0.28 * side)
      c.beginPath()
      c.moveTo(-105, -20)
      c.bezierCurveTo(-30, 112, 116, -51, 26, -42)
      c.bezierCurveTo(73, -127, 153, 12, 47, 49)
      c.quadraticCurveTo(-57, 93, -105, -20)
      c.fillStyle = blend(c, -74, 60, ink[2], `${ink[1]}a0`, `${ink[0]}44`)
      c.fill()
      c.beginPath()
      c.moveTo(-77, 12)
      c.bezierCurveTo(-5, 78, 111, -30, 46, -53)
      c.lineWidth = 4
      c.strokeStyle = ink[2]
      c.stroke()
      c.restore()
    }
  } else
    for (let k = -1; k <= 1; k++) {
      c.save()
      c.translate(0, k * 31 - 16 * u)
      c.rotate(style === 'leaf' ? k * 0.88 : -0.35 + k * 0.12)
      c.scale(1, 0.28 + 0.045 * k)
      c.rotate(k * 2 + u * 5)
      const r = 58 + 78 * u + 10 * k
      const w = 17
      for (let j = 0; j < 3; j++) {
        c.beginPath()
        c.arc(0, 0, r, -3.6 + j * 0.5, 1.4)
        c.lineWidth = w * (j === 0 ? 1 : j === 1 ? 0.47 : 0.12)
        c.strokeStyle = j === 0 ? `${ink[0]}62` : j === 1 ? ink[1] : ink[2]
        c.stroke()
      }
      c.restore()
    }
  c.globalCompositeOperation = 'source-over'
  for (let k = 0; k < (style === 'wind' ? 7 : 15); k++) {
    const a = k * 2.4 + u * 2.6
    const r = 26 + u * (78 + 45 * sin(k * 9))
    c.save()
    c.translate(cos(a) * r, sin(a) * r * 0.71 - u * 17)
    c.rotate(a + u * 3)
    const sz = 0.38 + (k % 4) * 0.12
    c.scale(sz, sz)
    if (water) drop(c, 5 + (k % 9), ink)
    else
      plume(
        c,
        style === 'leaf' && k % 3 === 0 ? ['#d53466', '#ff97bc', '#fffdeb'] : ink,
        style === 'leaf',
      )
    c.restore()
  }
}

function blaze(c: Brush, howl: boolean, u: number, life: number, ink: Ink) {
  c.globalCompositeOperation = 'source-over'
  for (let j = -4; j <= 4; j++) {
    c.save()
    const offset = Math.abs(j)
    const rise = Math.max(0, u - offset * 0.09)
    const h = (54 + 110 * rise + 31 * cos(j * 2.4 + u * 5)) * (howl ? 0.68 : 1)
    c.translate(j * (9 + u * 14), 62 - u * 30 + 16 * sin(j * 4))
    c.rotate(j * 0.108 + 0.1 * sin(2 * j + u * 6))
    flame(c, h, (15 + 10 * life) * (j % 2 ? 0.68 : 1), 23 * sin(u * 8 + j), ink)
    c.globalCompositeOperation = 'lighter'
    for (let k = 0; k < 3; k++) {
      const lift = (0.42 + 0.24 * k) * h + 42 * u
      const x = 19 * sin(j * 11 + k * 4 + u * 7)
      glow(c, x, -lift, 5 + 4 * life, ink[1])
      gleam(c, x, -lift, 4 + 3 * life, ink[2])
    }
    c.restore()
  }
  c.globalCompositeOperation = 'lighter'
  if (howl) {
    for (let j = 0; j < 3; j++) {
      c.save()
      c.translate(0, 13 - u * 45 - 17 * j)
      c.rotate(-0.26 + 0.1 * u)
      c.scale(1, 1.7)
      crescent(c, 24 + 99 * u + j * 13, 11 * life + 6 - 2 * j, ink)
      c.restore()
    }
  } else {
    c.rotate(-0.36)
    crescent(c, 61 + 77 * u, 20, ink)
  }
}

function bloom(c: Brush, style: Style, u: number, life: number, ink: Ink) {
  switch (style) {
    case 'fire':
    case 'howl':
      blaze(c, style === 'howl', u, life, ink)
      break
    case 'wind':
    case 'water':
    case 'leaf':
      petals(c, style, u, ink)
      break
    case 'slash':
      for (let i = -1; i < 3; i++) {
        if (i === 2 && u < 0.26) break
        c.save()
        c.rotate(i === 2 ? 0.65 : -0.83)
        c.translate(0, 22 * i - 28 * u)
        crescent(c, 62 + 102 * u, i === 2 ? 36 : 24, i === 2 ? colors.light : ink)
        c.restore()
      }
      break
    case 'spark':
      for (let k = 0; k < 9; k++) {
        c.rotate(round / 9)
        bolt(c, 32 + u * (k % 2 ? 126 : 87), k + 11 * u, ink)
      }
      break
    case 'light':
      c.rotate(0.21)
      for (let i = -2; i <= 2; i++) {
        c.save()
        const x = i * (19 + 27 * u)
        const y = (i % 2 ? -43 : 64) * u
        c.translate(x, y)
        const h = 65 + 149 * u
        c.fillStyle = blend(c, -h, 46, `${ink[1]}00`, `${ink[1]}99`, `${ink[2]}00`)
        c.fillRect(-11, -h, 22, h + 46)
        c.fillRect(-1.5, -h, 3, h + 46)
        c.rotate(-0.21)
        jewel(c, ink)
        c.restore()
      }
      break
    case 'strike':
      c.rotate(u * 0.52)
      for (let i = 0; i < 12; i++) {
        c.rotate(PI / 6)
        c.beginPath()
        c.moveTo(0, -13)
        c.lineTo(-10, -53)
        c.lineTo(0, -(i % 2 ? 102 : 160) * u)
        c.lineTo(10, -53)
        c.fillStyle = blend(c, -130, 0, `${ink[1]}00`, ink[1], ink[2])
        c.fill()
        c.save()
        c.translate(0, -40 - 81 * u)
        c.globalCompositeOperation = 'source-over'
        c.rotate(i + u * 3)
        c.scale(0.5, life * 0.58)
        jewel(c, ink)
        c.restore()
      }
      break
  }
}

// 閃光、技ごとの主動作、余韻。粒は同じ時刻なら同じ位置に来るよう角度を分散。
export function burst(c: Brush, style: Style, t: number, final: boolean) {
  const ink = colors[style]
  const u = ease(min(1, t * 1.1)),
    life = 1 - t
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.globalAlpha = min(1, life * 1.65)
  c.save()
  glow(c, 0, 0, 102 * life + 12, ink[0])
  glow(c, 0, 0, 66 * life + 8, ink[1])
  c.beginPath()
  c.ellipse(0, 0, 30 + u * 110, 22 + u * 72, -0.17, 0, round)
  c.lineWidth = life * 3 + 0.5
  c.strokeStyle = `${ink[1]}a0`
  c.stroke()
  bloom(c, style, u, life, ink)
  c.restore()
  for (let k = 0; k < (final ? 34 : 21); k++) {
    const a = k * 2.4,
      d = 22 + u * (64 + 88 * (0.5 + 0.5 * sin(k * 53)))
    const x = cos(a) * d,
      y = sin(a) * d * 0.8 + 42 * t * t - 29 * u
    if (k % 3 === 0) gleam(c, x, y, (7 + (k % 8)) * life, ink[2])
    else {
      c.save()
      c.translate(x, y)
      c.rotate(a)
      c.beginPath()
      c.moveTo(-2, -1.6)
      c.lineTo((11 + (k % 5) * 5) * life, 0)
      c.lineTo(-2, 1.6)
      c.fillStyle = k % 2 ? ink[1] : ink[2]
      c.fill()
      c.restore()
    }
  }
  c.restore()
}
