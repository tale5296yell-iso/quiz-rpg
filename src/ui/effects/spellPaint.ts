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

// 着弾の余韻は次の技にかかる。透明度は親の値に掛け、技をまたいで残さない。
function pool(c: Brush, x: number, y: number, w: number, h: number, col: string, alpha: number) {
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  c.globalAlpha *= alpha
  glow(c, 0, 0, 1, col)
  c.restore()
}

function flash(c: Brush, y: number, col: string, size: number) {
  pool(c, 0, y, 50 * size, 33 * size, col, 0.85)
  pool(c, 0, y, 17 * size, 11 * size, '#fffdeb', 0.9)
  pool(c, 0, y, 102 * size, 2 * size, col, 0.83)
  pool(c, 0, y, 2 * size, 31 * size, '#ffffff', 0.74)
}

// 線の両側に同じ道筋の光を重ね、細い芯を残す。画面全体のぼかしは使わない。
function trace(c: Brush, w: number, col: string) {
  c.lineWidth = w * 3
  c.strokeStyle = `${col}32`
  c.stroke()
  c.lineWidth = w
  c.strokeStyle = `${col}c8`
  c.stroke()
  c.lineWidth = w * 0.34
  c.strokeStyle = '#ffffffde'
  c.stroke()
}

function ring(
  c: Brush,
  y: number,
  w: number,
  h: number,
  angle: number,
  start: number,
  length: number,
  weight: number,
  col: string,
) {
  c.beginPath()
  c.ellipse(0, y, w, h, angle, start, start + length)
  trace(c, weight, col)
}

// 時刻に依存しない散らし方。同じ粒が速さや方向を保ったまま飛ぶ。
const vary = (i: number) => 0.5 + 0.5 * sin(i * 73.41 + 1.7)

function sparks(c: Brush, count: number, t: number, style: Style, col: string) {
  const fire = style === 'fire' || style === 'howl'
  const cut = style === 'slash'
  for (let i = 0; i < count; i++) {
    const age = t - 0.15 * vary(i + 32)
    if (age <= 0) continue
    const angle = fire
      ? -PI / 2 + sin(17 * i) * 0.89
      : cut
        ? -0.55 + (i % 3 ? 0 : PI) + 0.42 * sin(i * 7)
        : i * 2.4
    const d = ease(min(1, age * 1.73)) * (60 + 128 * vary(i * 4))
    const x = cos(angle) * d + (fire ? 65 * sin(i * 2) : 0)
    const y = sin(angle) * d + age * age * 76 + (fire ? 43 : cut ? 3 : 19)
    if (y > 89 || y < -132) continue
    const length = (3 + vary(i * 3) * 21) * (1 - age)
    const w = 0.45 + 1.13 * vary(i)
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x - cos(angle) * length - w * sin(angle), y - sin(angle) * length + w * cos(angle))
    c.lineTo(x - cos(angle) * length + w * sin(angle), y - sin(angle) * length - w * cos(angle))
    c.fillStyle = i % 3 ? col : '#fffbe9'
    c.fill()
  }
}

// 揺れる炎の舌。ひとつの放射グラデーションを引き伸ばし、根元から先へ細くして重ねる。
function blaze(c: Brush, howl: boolean, t: number, u: number) {
  const heat = howl ? '#ff210d' : '#ff630a'
  pool(c, 0, 74, 150, 19, heat, 0.9)
  pool(c, 0, 25, 138, 81, heat, 0.6)
  const fire = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  fire.addColorStop(0, howl ? '#ffae39' : '#ffdb48')
  fire.addColorStop(0.33, `${heat}cd`)
  fire.addColorStop(0.65, howl ? '#e10a1a6b' : '#f420076b')
  fire.addColorStop(1, `${heat}00`)
  const rise = min(1, 0.18 + t * 5)
  c.fillStyle = fire
  for (let i = -8; i <= 8; i++) {
    const x = (i * 13 + 11 * sin(i * i * 7 + t * 6)) * rise
    const phase = t * 12 + i * i * 5.9 + i * 1.46
    const height = rise * (103 - 5 * Math.abs(i) + 34 * sin(phase) + 21 * cos(3.6 * i))
    for (let j = 0; j < 6; j++) {
      const q = j / 5
      const twist = 19 * sin(phase + q * 8) * q
      c.save()
      c.translate(x + twist, 47 - height * q - 22 * t + 11 * sin(i * i * 31.6 + t * 8))
      c.rotate(0.29 * cos(phase + q * 5))
      c.scale((23 - 13 * q) * (0.7 + 0.42 * vary(i)), 21 + height * 0.13 - 13 * q)
      c.globalAlpha *= (0.57 + 0.44 * vary(i * 9)) * (1 - 0.44 * q)
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
  }
  pool(c, 0, 45, 113, 2, '#ffe05a', 0.68)
  if (howl)
    for (let j = 0; j < 3; j++) {
      const radius = (171 - j * 19) * u
      ring(c, 13, radius, radius * 0.42, -0.18, 0, 3.95, 4 - j, heat)
    }
}

function storm(c: Brush, t: number, u: number) {
  pool(c, 0, 9, 137, 112, '#4925d4', 0.66)
  pool(c, 0, 63, 123, 11, '#7c73fa', 0.7)
  // 太い放電から伸びる細い枝は、同じ揺れに追従させる。
  function fork(x: number, y: number, dx: number, dy: number, seed: number, width: number) {
    const steps = width > 1 ? 34 : 11
    const bend = (i: number) =>
      sin((i / steps) * PI) *
      (0.041 * sin(seed + i * i * 6.7) +
        0.084 * sin(seed * 1.4 + i * 0.44) +
        0.05 * sin(3 * seed + i * 1.51))
    c.beginPath()
    c.moveTo(x, y)
    for (let i = 1; i <= steps; i++) {
      const q = i / steps
      const offset = bend(i)
      c.lineTo(x + dx * q + dy * offset, y + dy * q - dx * offset)
    }
    trace(c, width, '#6c82ff')
    if (width > 2)
      for (const j of [5, 11, 16, 23, 27]) {
        const q = j / steps
        const offset = bend(j)
        const side = sin(j * 2.1) > 0 ? 1 : -1
        fork(
          x + dx * q + dy * offset,
          y + dy * q - dx * offset,
          dx * 0.27 + dy * 0.36 * side,
          dy * 0.27 - dx * 0.36 * side,
          seed + j,
          1.07,
        )
      }
  }
  for (const i of [-1, 0, 1]) {
    const x = i * 120 + 13 * sin(t * 21 + i)
    const y = -132 + 36 * Math.abs(i)
    fork(x, y, -x, 145 - 36 * Math.abs(i), i * 9 + t * 8, i === 0 ? 5.5 : 2.5)
  }
  for (let i = 0; i < 6; i++) {
    const a = 0.24 + i * 0.53
    fork(0, 12, 122 * u * cos(a), 65 * u * sin(a), i * 17 + t * 7, 0.99)
  }
  flash(c, 12, '#95b5ff', 1)
}

function splash(c: Brush, t: number, u: number) {
  pool(c, 0, 35, 147, 57, '#007ce8', 0.8)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    for (let i = 0; i < 15; i++) {
      const wave = 23 * sin(i * 42 + t * 5)
      const crest = 44 + 92 * vary(i + side)
      c.beginPath()
      c.moveTo(0, 37 + wave * 0.56)
      c.bezierCurveTo(
        38 * u,
        35 + wave,
        (122 + 19 * sin(i)) * u,
        92 + wave,
        (134 + wave) * u,
        54 - crest * u + wave,
      )
      trace(c, i % 5 === 0 ? 2.7 : 0.93, i % 3 ? '#0365ec' : '#54defd')
    }
    for (let i = 0; i < 48; i++) {
      const x = (53 + 130 * vary(i * 5)) * u
      const y = 53 - 131 * vary(i * 17 + side) * u + 112 * t * t
      if (y > 76) continue
      c.save()
      c.translate(x, y)
      c.rotate(0.9 - t * 2)
      c.scale(0.46, 0.93)
      drop(c, 1 + 3.8 * vary(i * 7), colors.water)
      c.restore()
    }
    c.restore()
  }
  for (let j = 0; j < 4; j++)
    ring(c, 55, (68 + 21 * j) * u, (10 + 5 * j) * u, 0, j, 3.1, 1.2, '#4bcfff')
  flash(c, 34, '#1acaff', 0.87)
}

function swirl(c: Brush, leaf: boolean, t: number, u: number) {
  const tone = leaf ? '#98ec33' : '#36dac8'
  pool(c, 0, 64, 134, 14, tone, 0.52)
  pool(c, 0, 3, 126, 88, leaf ? '#3b830c' : '#068fa1', 0.41)
  for (let i = 0; i < 16; i++) {
    const y = 52 * sin(i * 3.8) + 19 - 57 * t
    const radius = (127 - y * 0.41) * u
    ring(
      c,
      y,
      radius,
      radius * 0.25,
      -0.26 + (leaf ? 0.45 * sin(i * 2.7) : 0),
      i * 5.78 + t * 11,
      1 + vary(i) * 3,
      i % 5 === 0 ? 2.3 : 0.62,
      leaf && i % 3 === 0 ? '#fe81bd' : tone,
    )
  }
  if (leaf) c.globalCompositeOperation = 'source-over'
  for (let i = 0; i < 36; i++) {
    const a = i * 2.4 + t * 8
    const x = (70 + 88 * vary(i)) * u * cos(a)
    const y = 57 - vary(i * 7) * 83 - t * 108 + 25 * sin(a)
    if (leaf) {
      c.save()
      c.translate(x, y)
      c.rotate(i * 4.3 + t * 7)
      const size = 0.22 + 0.21 * vary(i + 3)
      c.scale(size, size * (0.22 + Math.abs(sin(i + t * 10))))
      plume(c, i % 4 === 0 ? ['#b9316a', '#ff85b3', '#fff2ce'] : colors.leaf, true)
      c.restore()
    } else {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 12 * sin(a), y - 2 * cos(a))
      c.lineWidth = 0.91
      c.strokeStyle = '#adfff6'
      c.stroke()
    }
  }
  c.globalCompositeOperation = 'lighter'
  flash(c, 9, tone, 0.76)
}

function slash(c: Brush, t: number) {
  pool(c, 0, 65, 126, 13, '#4475f2', 0.58)
  c.save()
  c.rotate(-0.54)
  pool(c, 0, 7, 141, 38, '#245cf1', 0.77)
  for (let i = -1; i <= 1; i++) {
    const head = ease(min(1, Math.max(0, (t - 0.017 * (i + 1)) * 4)))
    const tail = Math.max(0, (t - 0.24) * 1.3)
    const r = (head - tail) * (143 - Math.abs(i) * 15)
    c.save()
    c.translate((head + tail - 1) * 145, 14 * i + 19)
    c.rotate(0.034 * i)
    crescent(c, r, 15, colors.slash)
    c.translate(0, 3)
    crescent(c, r * 0.94, 3, ['#1275f2', '#54dfff', '#bcffff'])
    c.restore()
  }
  c.restore()
  flash(c, 0, '#68cfff', 0.98)
}

function strike(c: Brush, t: number, u: number) {
  pool(c, 0, 29, 138, 79, '#ff7421', 0.5)
  pool(c, 0, 61, 148, 13, '#ff9e21', 0.7)
  for (let i = 0; i < 3; i++)
    ring(c, 47, (163 - 11 * i) * u, (43 - 6 * i) * u, -0.08, i, 5, 2.4 - i * 0.7, '#f7932a')
  for (let i = 0; i < 28; i++) {
    const distance = u * (45 + 103 * vary(i))
    const x = cos(i * 2.4) * distance
    const y = sin(i * 2.4) * distance * 0.66 + 66 * t * t + 24
    if (y > 85) continue
    pool(c, x, y, 33, 22, '#b07637', 0.32)
    c.save()
    c.globalCompositeOperation = 'source-over'
    c.translate(x, y)
    c.rotate(i + t * 17)
    const size = 2 + 8 * vary(i * 7) ** 2
    c.scale(size, size)
    c.beginPath()
    c.moveTo(-1, 0.1)
    c.lineTo(-0.61, -0.89)
    c.lineTo(0.32, -0.83)
    c.lineTo(1, 0.29)
    c.lineTo(-0.43, 0.83)
    c.closePath()
    c.fillStyle = blend(c, -1, 0.35, '#ffcc6b', '#a16333', '#482524')
    c.fill()
    c.restore()
  }
  flash(c, 25, '#ffc352', 1.32)
}

function shafts(c: Brush, t: number, u: number) {
  pool(c, 0, 60, 137, 21, '#ffcf70', 0.78)
  for (let i = -1; i <= 1; i++) {
    const x = 68 * i * u - 20
    const y = 65 - 13 * Math.abs(i)
    pool(c, x, y, 31, 14, '#ffdb8a', 0.91)
    c.save()
    c.translate(x, y)
    c.rotate(0.31)
    const width = 23 - 9 * t
    c.fillStyle = blend(c, -213, 0, '#ef9bf200', '#cd89ed67', '#fff4a149')
    c.fillRect(-width, -213, width * 2, 213)
    c.beginPath()
    c.moveTo(0, -218)
    c.lineTo(0, 0)
    trace(c, 6, '#e089ff')
    c.restore()
  }
  for (let i = 0; i < 3; i++)
    ring(c, 53, (114 - i * 12) * u, (26 - i * 3) * u, 0, 0, round, 1.6, '#ffdc84')
  for (let i = 0; i < 35; i++)
    gleam(c, 131 * sin(i * 7.2), 63 - 135 * vary(i) - 66 * t, 1 + 7 * vary(i * 3) ** 3, '#fff7b3')
}

// 発光は着弾付近だけに絞る。標準・高速とも同じ割合で広がり、次の着弾までに薄れる。
export function burst(c: Brush, style: Style, t: number, final: boolean) {
  if (t < 0 || t >= 1) return
  const u = 0.1 + 0.9 * ease(min(1, t * 1.4))
  const ink = colors[style]
  c.save()
  c.globalAlpha *= min(1, (1 - t) * 1.65)
  pool(c, 0, 5, 212, 146, '#0c102e', style === 'spark' ? 0.75 : 0.48)
  c.globalCompositeOperation = 'lighter'
  c.lineJoin = 'round'
  c.lineCap = 'round'
  switch (style) {
    case 'howl':
    case 'fire':
      blaze(c, style === 'howl', t, u)
      break
    case 'wind':
    case 'leaf':
      swirl(c, style === 'leaf', t, u)
      break
    case 'slash':
      slash(c, t)
      break
    case 'strike':
      strike(c, t, u)
      break
    case 'water':
      splash(c, t, u)
      break
    case 'light':
      shafts(c, t, u)
      break
    case 'spark':
      storm(c, t, u)
      break
  }
  if (
    style === 'strike' ||
    style === 'fire' ||
    style === 'howl' ||
    style === 'slash' ||
    style === 'spark'
  )
    sparks(c, final ? 75 : 51, t, style, style === 'slash' ? '#81dcff' : ink[1])
  c.restore()
}
