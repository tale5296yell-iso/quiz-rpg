// 大暴れ。左の前足の四本の爪から振り下ろし、札の列で地面を割る。
type Brush = CanvasRenderingContext2D
type Point = { x: number; y: number }

const { sin, cos, PI } = Math
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const ease = (v: number) => 1 - (1 - v) ** 3

function halo(c: Brush, x: number, y: number, r: number, color: string) {
  const light = c.createRadialGradient(x, y, 0, x, y, r)
  light.addColorStop(0, color)
  light.addColorStop(1, `${color.slice(0, 7)}00`)
  c.fillStyle = light
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}

// 首回りの葉と同じ秋色。風にあおられて裏返る。
function leaf(c: Brush, i: number, t: number) {
  c.save()
  c.rotate(i * 2.4 + t * (i % 2 ? -8 : 9))
  c.scale(1, sin(t * 13 + i))
  c.beginPath()
  c.moveTo(-11, 0)
  c.quadraticCurveTo(-6, -6, -1, -4)
  c.lineTo(-2, -6)
  c.quadraticCurveTo(4, -5, 10, 0)
  c.quadraticCurveTo(4, 6, 0, 5)
  c.lineTo(1, 3)
  c.quadraticCurveTo(-5, 6, -11, 0)
  c.fillStyle = i % 3 ? '#a6ad46' : '#dc8326'
  c.strokeStyle = '#59371b'
  c.lineWidth = 1
  c.stroke()
  c.fill()
  c.beginPath()
  c.moveTo(10, 0)
  c.quadraticCurveTo(4, 6, 0, 5)
  c.lineTo(1, 3)
  c.quadraticCurveTo(-5, 6, -11, 0)
  c.fillStyle = i % 3 ? '#657230' : '#ffcf58'
  c.fill()
  c.restore()
}

function gather(c: Brush, t: number, s: number) {
  const charge = clamp(t / 0.29)
  c.save()
  c.globalAlpha *= clamp(t * 10) * clamp((0.43 - t) * 9)
  halo(c, 0, 0, 88 * s, '#4a240c93')
  halo(c, 0, 0, 44 * s, '#ffac3880')
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + t * 6
    const d = (91 - charge * 55 + sin(i * 13) * 17) * s
    c.save()
    c.translate(d * cos(a), d * sin(a) * 0.8)
    const size = s * (0.6 + sin(i) * 0.24)
    c.scale(size, size)
    leaf(c, i, t)
    c.restore()
  }
  for (let i = 0; i < 4; i++) {
    const p = clamp((t - i * 0.037) * 6)
    const r = p * (7 + 11 * sin(p * PI)) * s
    c.save()
    c.translate(-7 * s, (i - 2) * 9 * s)
    c.rotate(-0.61 + p * 0.36)
    halo(c, 0, 0, r * 1.65, '#ff9e16')
    c.fillStyle = '#fffdda'
    c.beginPath()
    c.moveTo(-r, 0)
    c.quadraticCurveTo(0, 0, 0, -r * 0.66)
    c.quadraticCurveTo(0, 0, r, 0)
    c.quadraticCurveTo(0, 0, 0, r * 0.66)
    c.quadraticCurveTo(0, 0, -r, 0)
    c.fill()
    c.restore()
  }
  c.restore()
}

// 爪の根元は細く、手前に来るほど間隔が広がる。命中後は根元から消える。
function claws(c: Brush, t: number, dx: number, dy: number, s: number) {
  const fade = clamp((t - 0.5) / 0.16)
  c.save()
  c.globalAlpha *= (1 - fade) * clamp((t - 0.27) * 15)
  for (let i = 0; i < 4; i++) {
    const p = clamp((t - 0.27 - i * 0.012) / (0.23 - i * 0.012))
    const head = p * p
    const tail = head * fade
    const bend = (54 - 9 * i) * s
    const end = dx + (1.5 - i) * 43 * s
    const lift = (i - 2) * 9 * s
    const x = (u: number) => end * u * u - 2 * bend * u * (1 - u)
    const y = (u: number) => lift + (dy - lift) * (1.45 - 0.45 * u) * u
    const mx = 2 * x((head + tail) / 2) - (x(head) + x(tail)) / 2
    const my = 2 * y((head + tail) / 2) - (y(head) + y(tail)) / 2
    const r = s * p * (i === 0 || i === 3 ? 18 : 23) * (1 - fade)
    function blade(offset: number, size: number, color: string | CanvasGradient) {
      c.beginPath()
      c.moveTo(x(tail), y(tail))
      c.quadraticCurveTo(mx + offset - size, my + size, x(head), y(head))
      c.quadraticCurveTo(mx + offset + size, my - size, x(tail), y(tail))
      c.fillStyle = color
      c.fill()
    }
    const fire = c.createLinearGradient(x(tail), y(tail), x(head), y(head))
    fire.addColorStop(0, '#ff8e2110')
    fire.addColorStop(0.61, '#ff9424af')
    fire.addColorStop(0.89, '#fff2aabb')
    fire.addColorStop(1, '#fff5b500')
    c.save()
    c.globalCompositeOperation = 'lighter'
    blade(0, r * 1.8, fire)
    c.restore()
    blade(0, r * 1.12, '#90391493')
    blade(0, r, '#eb6b1a')
    blade(-r * 0.13, r * 0.73, '#ffc140')
    blade(-r * 0.24, r * 0.44, '#fffdda')
    blade(r * 1.65, r * 0.06, '#fff6adad')
    halo(c, x(head), y(head), r * 1.34, '#ffb41cec')
    // 爪が空気を切ったあと、細い光が接線の方向に流れて消える。
    for (let j = 0; j < 16; j++) {
      const k = i * 19 + j
      const a = p - (0.5 + 0.44 * sin(k * 734)) * 0.95
      if (a <= 0 || a >= 0.54) continue
      const u = (p - a) ** 2
      const f = sin((a * PI) / 0.54)
      const xx = x(u) + a * (end * u + 73 * sin(k * 97)) * s
      const yy = y(u) + a * (112 + 48 * sin(k * 13)) * s
      c.beginPath()
      c.moveTo(xx, yy)
      c.lineTo(xx + f * (end * u - 28) * 0.095, yy + f * 8 * s)
      c.lineWidth = s * (1 + 0.6 * cos(k)) * f
      c.strokeStyle = j % 3 ? '#fff2a7e9' : '#ff9226ed'
      c.stroke()
    }
  }
  c.restore()
}

// 割れた石。天面に光を残し、側面と底面で色を変える。
function rock(c: Brush, i: number) {
  const edge = 0.3 * sin(i * 32)
  c.beginPath()
  c.moveTo(-1, 0.12)
  c.lineTo(-0.68, -0.6)
  c.lineTo(edge, -0.86)
  c.lineTo(0.85, -0.33)
  c.lineTo(1, 0.26)
  c.lineTo(0.28, 0.89)
  c.lineTo(-0.68, 0.58)
  c.closePath()
  c.lineWidth = 0.2
  c.strokeStyle = '#42241b'
  c.stroke()
  c.fillStyle = '#653928'
  c.fill()
  c.beginPath()
  c.moveTo(-1, 0.12)
  c.lineTo(-0.68, -0.6)
  c.lineTo(edge, -0.86)
  c.lineTo(0.85, -0.33)
  c.lineTo(0.17, 0.1)
  c.fillStyle = i % 2 ? '#d89951' : '#f0be7e'
  c.fill()
  c.beginPath()
  c.moveTo(0.17, 0.1)
  c.lineTo(0.28, 0.89)
  c.lineTo(-0.68, 0.58)
  c.lineTo(-1, 0.12)
  c.lineTo(0.17, 0.1)
  c.fillStyle = '#a56439'
  c.fill()
  c.beginPath()
  c.moveTo(-0.68, -0.55)
  c.lineTo(edge, -0.81)
  c.lineTo(0.7, -0.38)
  c.strokeStyle = '#ffe4a6'
  c.lineWidth = 0.12
  c.stroke()
}

// 土煙は奥から転がり、上縁だけに光が当たる。
function debris(c: Brush, age: number, seed: number) {
  const surge = ease(clamp(age * 2.6))
  c.save()
  c.globalAlpha *= surge * (1 - age ** 2) * 0.87
  for (let i = 0; i < 21; i++) {
    const v = seed + i * 2.4
    const x = cos(v) * (10 + surge * 46 + 19 * age)
    const y = -surge * (9 + sin(v * 4) * 14) - age * 23
    const r = (19 + cos(v * 5) * 11) * (surge + age * 0.61)
    const dust = c.createRadialGradient(x, y + r * 0.4, 0, x, y, r)
    dust.addColorStop(0, i % 2 ? '#a7673396' : '#75432699')
    dust.addColorStop(0.46, '#c5844999')
    dust.addColorStop(0.73, '#ffd59452')
    dust.addColorStop(1, '#ffdfa400')
    c.fillStyle = dust
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  c.restore()
  // 砂粒は最初に速く飛び、重い石よりも早く失速する。
  for (let i = 0; i < 91; i++) {
    const k = seed + i * 2.41
    const v = age - 0.05 * (1 + sin(k * 3))
    if (v < 0 || v > 0.75) continue
    const x = cos(k) * (4 + (195 * v) / (1 + v))
    const y = v * (270 * v - 178 - 116 * sin(k * 19))
    const r = (0.9 + 0.72 * sin(k * 5)) * (1 - v)
    c.fillStyle = i % 3 ? '#ffc87bbe' : '#492618b4'
    c.fillRect(x, y, r * 1.4, r)
  }
  for (let i = 0; i < 29; i++) {
    const k = seed + i * 17.46
    const u = age - (i % 4) * 0.016
    if (u <= 0) continue
    const x = cos(k) * (9 + u * (130 + sin(k * 5) * 70))
    const isLeaf = i % 9 === 8
    const y = isLeaf ? -sin(u * PI) * (82 + sin(k) * 39) : u * (560 * u - 341 - sin(k * 2) * 158)
    if (y > 16) continue
    c.save()
    c.translate(x, y)
    c.globalAlpha *= clamp((1 - age) * 5) * clamp(u * 22)
    if (isLeaf) leaf(c, i, u)
    else {
      c.rotate(k + u * (i % 2 ? -9 : 8))
      const r = i % 4 === 0 ? 6.7 + 4.2 * sin(k) : 2.1 + 1.5 * cos(k * 3)
      c.scale(r, r * (0.78 + sin(k * 4) * 0.24))
      rock(c, i)
    }
    c.restore()
  }
}

function impact(c: Brush, age: number, seed: number) {
  const burst = ease(clamp(age * 2.7))
  c.save()
  c.globalAlpha *= 1 - burst
  halo(c, 0, 0, 84, '#ffa025')
  c.scale(1, 0.24)
  halo(c, 0, 0, 153, '#fff8ab')
  c.restore()
  if (burst < 1) {
    for (let i = 0; i < 17; i++) {
      const a = (PI * (i + 1)) / 18
      const r = (49 + sin(seed + i * 73) * 36) * (0.64 + burst)
      c.save()
      c.rotate(a - PI / 2)
      c.globalAlpha *= 1 - burst
      c.beginPath()
      c.moveTo(-8, 0)
      c.lineTo(0, -r)
      c.lineTo(8, 0)
      c.fillStyle = i % 2 ? '#ffb327' : '#ffe58b'
      c.fill()
      c.beginPath()
      c.moveTo(-3, 0)
      c.lineTo(0, -r * 0.86)
      c.lineTo(3, 0)
      c.fillStyle = '#fffce0'
      c.fill()
      c.restore()
    }
  }
  debris(c, age, seed)
}

export function paintKumagonSweep(
  c: Brush,
  t: number,
  from: Point,
  targets: readonly Point[],
  width: number,
  height: number,
): void {
  if (!targets.length || t <= 0 || t >= 1 || width <= 0 || height <= 0) return
  const s = Math.min(1.55, width / 350, height / 230)
  const x = targets.reduce((sum, p) => sum + p.x, 0) / targets.length
  const y = targets.reduce((sum, p) => sum + p.y, 0) / targets.length
  c.save()
  c.lineJoin = 'round'
  if (t < 0.66) {
    c.save()
    c.translate(from.x, from.y)
    if (t < 0.43) gather(c, t, s)
    if (t > 0.27) claws(c, t, x - from.x, y - from.y, s)
    c.restore()
  }
  if (t >= 0.5) {
    const age = t * 2 - 1
    // 横に広がる土のうねりが、札ごとに上がるしぶきをつなぐ。
    const wave = clamp(age * 1.95)
    if (wave < 1) {
      const r = width * (0.09 + 0.54 * ease(wave))
      const h = s * (17 + 60 * ease(wave))
      c.save()
      c.translate(x, y)
      c.globalAlpha *= 1 - wave
      c.beginPath()
      c.ellipse(0, 0, r, h, 0, PI, 2 * PI)
      c.ellipse(0, 0, r * 0.85, h * 0.92, 0, 2 * PI, PI, true)
      const rim = c.createLinearGradient(0, -h, 0, 0)
      rim.addColorStop(0, '#fff8b3ee')
      rim.addColorStop(0.32, '#ffb84d7e')
      rim.addColorStop(1, '#e2601300')
      c.fillStyle = rim
      c.fill()
      c.strokeStyle = '#fff6b36e'
      c.lineWidth = 2 * s
      c.stroke()
      c.restore()
    }
    for (const [i, target] of targets.entries()) {
      c.save()
      c.translate(target.x, target.y)
      c.scale(s, s)
      impact(c, age, i * 12.91)
      c.restore()
    }
  }
  c.restore()
}
