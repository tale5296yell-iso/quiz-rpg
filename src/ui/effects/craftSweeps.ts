// 道具から放つ四つの全体技。画布の最下部に札があり、t = 0.5 で当たる。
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

type Brush = SweepFrame['c']
type Path = (u: number) => SweepFrame['from']
const { cos, sin, PI, min } = Math
const turn = 2 * PI

function dot(c: Brush, x: number, y: number, r: number, color: string) {
  c.beginPath()
  c.arc(x, y, r, 0, turn)
  c.fillStyle = color
  c.fill()
}

// 曲線の各点から頭まで、光の幅を絞って重ねる。
function trail(c: Brush, path: Path, head: number, span: number, r: number, tint: string) {
  const a = path(clamp(head - span)),
    b = path(head)
  const light = c.createLinearGradient(a.x, a.y, b.x, b.y)
  light.addColorStop(0, `${tint}00`)
  light.addColorStop(0.75, `${tint}d9`)
  light.addColorStop(1, '#fffde6')
  c.beginPath()
  c.moveTo(a.x, a.y)
  for (let i = 1; i <= 12; i++) {
    const p = path(clamp(head - span * (1 - i / 12)))
    c.lineTo(p.x, p.y)
  }
  c.save()
  c.globalAlpha *= 0.26
  stroke(c, light, r * 2.1)
  c.restore()
  stroke(c, light, r * 0.73)
  stroke(c, light, r * 0.21)
}

function flare(c: Brush, age: number, s: number, color: string) {
  const flash = 1 - ease(age * 3.5)
  if (!flash) return
  glow(c, 0, 0, 77 * s, color, flash)
  c.save()
  c.scale(1, 0.39)
  glow(c, 0, 0, 110 * s, '#fffde3', flash)
  spark(c, 0, 0, 126 * s * flash, '#ffffd0')
  c.restore()
}

// タクミンの槌と同じ歯車の縁・角が取れた胴・丸い鋲。振る間は柄の先が遅れてついてくる。
function brassHammer(c: Brush) {
  c.fillStyle = '#4c2915'
  c.fillRect(-46, -4, 47, 10)
  c.fillStyle = '#d9893c'
  c.fillRect(-46, -3, 47, 4)
  c.fillStyle = '#ffe1a1'
  c.fillRect(-46, -3, 47, 1)
  const brass = c.createLinearGradient(-15, 0, 15, 0)
  for (const [p, col] of [
    [0, '#74411d'],
    [0.21, '#da8d30'],
    [0.38, '#fff7bd'],
    [0.54, '#ffc65a'],
    [0.8, '#b65e19'],
    [1, '#64321d'],
  ] as const)
    brass.addColorStop(p, col)
  const metal = (x: number, y: number, w: number, h: number) => {
    c.beginPath()
    c.roundRect(x, y, w, h, 1.4)
    stroke(c, '#673012', 2)
    c.fillStyle = brass
    c.fill()
  }
  metal(-12, -17, 24, 35)
  metal(-15, -10, 30, 20)
  for (const y of [-23, 14]) {
    metal(-19, y, 38, 9)
    for (let j = -2; j <= 2; j++) metal(7 * j - 2.5, y - 0.7, 5, 10.3)
  }
  dot(c, 0, 0, 6.8, '#803912')
  dot(c, 0, -0.5, 5.4, '#ffc14d')
  dot(c, -1.6, -2, 2.8, '#fffbc2')
}
function takumin({ c, from, targets, s, t }: SweepFrame) {
  const warm = clamp(t * 6) * clamp((0.39 - t) * 6)
  if (warm) {
    glow(c, from.x, from.y, 69 * s, '#ff8a0a', warm)
    spark(c, from.x, from.y, 31 * s * warm, '#fffee0', t * 7)
    for (let j = 0; j < 30; j++) {
      const p = (t * 4 + noise(j)) % 1
      const a = j * 2.4 + t * 7
      dot(c, from.x + cos(a) * 58 * s * p, from.y + sin(a) * 58 * s * p, (1 - p) * 2 * s, '#ffda76')
    }
  }
  targets.forEach(({ x, y }, idx) => {
    const seed = idx * 127
    // 先に槌の残像を二つ振り下ろし、最後の一打を全員にそろえる。
    const path: Path = (u) => ({
      x: from.x + (x - from.x) * ease(u) + sin(PI * u) * s * (idx % 2 ? 28 : -37),
      y: from.y + (y - from.y - 23 * s) * u ** 2 - 18 * s * sin(PI * u),
    })
    for (let j = 2; j >= 0; j--) {
      const end = 0.5 - j * 0.082
      const p = (t - end) / 0.267 + 1
      if (p <= 0 || p > 1.47) continue
      const u = min(1, p)
      const point = path(u)
      const f = clamp((p - 1) / 0.47)
      c.save()
      c.globalAlpha *= clamp(4 * p) * (1 - f) ** 2 * (j ? 0.56 : 1)
      trail(c, path, u, 0.38, 29 * s * u, '#ff9b25')
      c.translate(point.x, point.y - 39 * s * sin(f * PI))
      glow(c, 0, 0, 49 * s, '#ffb337')
      c.rotate((idx % 2 ? 1 : -1) * (1 - u) * 3.8 + f * 0.35)
      const zoom = s * (j ? 0.66 : 1) * (0.54 + 0.53 * u)
      c.scale(zoom, zoom)
      brassHammer(c)
      c.restore()
      if (f > 0) {
        c.save()
        c.translate(x, y)
        c.globalAlpha *= 1 - f
        c.beginPath()
        c.ellipse(0, 0, s * 63 * ease(f), s * 27 * ease(f), 0, PI, turn)
        stroke(c, '#fff294', 3 * s * (1 - f))
        c.restore()
      }
    }
    if (t < 0.5) return
    c.save()
    c.translate(x, y)
    const age = 2 * t - 1
    flare(c, age, s, '#ffad1d')
    for (let j = 0; j < 68; j++) {
      const k = j + seed
      const p = age - 0.1 * noise(k + 15)
      if (p < 0) continue
      const vx = 319 * (noise(k) - 0.5),
        vy = 163 + 358 * noise(k * 7)
      const xx = s * vx * p,
        yy = s * p * (609 * p - vy)
      if (yy > 0) continue
      c.beginPath()
      c.moveTo(xx, yy)
      c.lineTo(xx - vx * s * 0.038, yy - (1218 * p - vy) * s * 0.038)
      stroke(c, j % 3 ? '#ff8e19' : '#ffdb6b', (0.6 + noise(k * 9)) * s)
      dot(c, xx, yy, 1.3 * s, '#fff9ce')
      if (j % 8 === 0) spark(c, xx, yy, s * (4 + 4 * sin(35 * t + j)), '#ffe58e')
    }
    c.restore()
  })
}

// テンモン。角の星から空に星座が走り、奥から手前へ流星の層が降る。
function tenmon({ c, from, s, t, targets, width, height }: SweepFrame) {
  const night = clamp(t * 5) * clamp((0.85 - t) * 3.5)
  c.fillStyle = `rgba(7,11,62,${0.42 * night})`
  c.fillRect(0, 0, width, height)
  glow(c, from.x, from.y, 62 * s, '#94bdff', night)
  spark(c, from.x, from.y, night * 28 * s, '#ffefac', t * 5)
  c.save()
  c.globalAlpha *= night
  for (let i = 0; i < 69; i++) {
    const r = 0.3 + 1.6 * sin(t * 12 + i) ** 6
    dot(c, width * noise(i * 3), height * noise(i + 52), r * s, '#fffed9')
  }
  for (const side of [-1, 1]) {
    let last = from
    for (let j = 0; j < 5; j++) {
      const u = clamp(t * 25 - j)
      const x = last.x + side * u * width * 0.099
      const y = last.y + u * (j % 2 ? -21 : 37) * s
      c.beginPath()
      c.moveTo(last.x, last.y)
      c.lineTo(x, y)
      stroke(c, '#ffda8eab', 1.2 * s)
      spark(c, x, y, u * s * (8 + 3 * sin(j + 23 * t)), '#fff5a9')
      last = { x, y }
    }
  }
  c.restore()
  const meteor = (x: number, y: number, r: number, p: number, blue: boolean) => {
    if (p <= 0 || p > 1) return
    const path: Path = (u) => ({ x: x + (1 - u) * width * 0.38, y: y * u - 16 * s * (1 - u) })
    const q = p ** 1.7
    const a = path(q)
    const tint = blue ? '#69b6ff' : '#ffbf4b'
    trail(c, path, q, 0.63, r, tint)
    glow(c, a.x, a.y, 3.6 * r, tint, 0.89)
    spark(c, a.x, a.y, r * 1.45, '#fffcd1', -0.43)
    dot(c, a.x, a.y, r * 0.49, '#ffffff')
  }
  for (let i = 0; i < 42; i++) {
    const p = (t - 0.11 - noise(i) * 0.46) / (0.17 + 0.13 * noise(i + 73))
    meteor(
      width * (1.26 * noise(i * 3) - 0.23),
      height,
      (1.5 + 4 * noise(i * 7)) * s,
      p,
      i % 3 !== 1,
    )
  }
  targets.forEach(({ x, y }, idx) => {
    meteor(x, y, 17 * s, (t - 0.22) / 0.28, idx % 2 === 1)
    const age = t * 2 - 1
    if (age < 0) return
    c.save()
    c.translate(x, y)
    flare(c, age, s, '#74cfff')
    c.globalAlpha *= 1 - age ** 2
    for (let j = 0; j < 42; j++) {
      const k = j + idx * 81
      const xx = (noise(k) - 0.5) * s * 209 * ease(age)
      const yy = -s * (36 + 144 * noise(9 * k)) * sin(PI * age ** 0.7)
      const r = s * (1 + 8 * noise(k * 3) ** 3) * (0.3 + 0.7 * sin(j + 19 * t) ** 4)
      spark(c, xx, yy, r, j % 2 ? '#b5f5ff' : '#ffe28a', t * 4 + k)
    }
    c.restore()
  })
}

// 紙の反りに合わせて罫線と縁飾りも動かす。裏返ると透けたインクが見える。
function page(c: Brush, phase: number) {
  const bend = 6 * sin(phase)
  c.scale(cos(phase * 0.71), 1)
  const edge = (y: number) => {
    c.bezierCurveTo(-6, y + bend, 5, y - bend * 1.55, 11, y - 1)
  }
  c.beginPath()
  c.moveTo(-11, -15)
  edge(-15)
  c.lineTo(11, 14)
  c.bezierCurveTo(5, 15 - bend * 1.55, -6, 15 + bend, -11, 15)
  c.closePath()
  const grad = c.createLinearGradient(-11, 0, 11, 0)
  grad.addColorStop(0, '#ffefbb')
  grad.addColorStop(0.27, '#fffef1')
  grad.addColorStop(0.75, '#dbb37a')
  grad.addColorStop(1, '#fff8d6')
  c.fillStyle = grad
  c.fill()
  stroke(c, '#865123', 0.95)
  c.save()
  c.clip()
  c.globalAlpha *= cos(phase * 0.71) < 0 ? 0.32 : 0.94
  for (let j = 0; j < 7; j++) {
    c.save()
    c.scale(j === 6 ? 0.48 : 0.77, 1)
    c.translate(j === 6 ? -6 : 0, 0)
    c.beginPath()
    c.moveTo(-11, j * 3.8 - 11)
    edge(j * 3.8 - 11)
    stroke(c, j === 0 ? '#983b20' : '#74502f', j === 0 ? 1.7 : 0.8)
    c.restore()
  }
  c.restore()
}
function shokan({ c, from, s, t, targets, width, height }: SweepFrame) {
  const wind = clamp(t * 8) * clamp((0.77 - t) * 4)
  glow(c, from.x, from.y, 67 * s, '#ffce4c', wind)
  spark(c, from.x, from.y, 30 * s * wind, '#fffbe3', t * 2)
  const cx = width * 0.5
  const radius = width * 0.43
  // 本から立ち上がり、二重のつむじ風の内側から三方に散る。
  for (let i = 0; i < 10; i++) {
    const k = i * 2.4
    const p = (t - 0.013 * i) * 2.15
    if (p <= 0 || p > 1.4) continue
    c.save()
    c.globalAlpha *= wind * (1 - clamp((p - 1) * 2.5)) * 0.77
    const path: Path = (u) => ({
      x: from.x + (cx - from.x) * ease(u) + sin(k + u * 9) * radius * sin(u * PI),
      y:
        from.y +
        (height - from.y) * u ** 2 -
        83 * s * sin(u * PI) +
        cos(k + u * 9) * 19 * s * sin(u * PI),
    })
    trail(c, path, min(p, 1), 0.44, s * (i % 2 ? 4 : 2), i % 3 ? '#ffd571' : '#8beedb')
    c.restore()
  }
  targets.forEach(({ x, y }, idx) => {
    for (let j = 0; j < 15; j++) {
      const k = idx * 137 + j
      const start = noise(k) * 0.23
      const p = (t - start) / (0.5 - start + (j % 4 ? 0.13 * noise(k * 3) : 0))
      if (p < 0 || p >= 1.6) continue
      const u = min(1, p)
      const turnAngle = 9 * u + 3.63 * k
      const fan = sin(PI * u)
      const xx =
        from.x + (x - from.x) * u + radius * cos(turnAngle) * fan * (0.3 + 0.65 * noise(k + 31))
      const yy =
        from.y + (y - from.y) * u ** 2 - (50 + 46 * noise(k * 19) - 25 * sin(turnAngle)) * s * fan
      const depth = 0.72 + 0.3 * sin(turnAngle)
      const fall = clamp((p - 1) / 0.6)
      const zoom = s * depth * (0.64 + noise(k) * 0.73) * ease(u * 3) * (1 - fall ** 2)
      c.save()
      c.globalAlpha *= clamp(u * 10) * (1 - fall ** 2)
      c.translate(xx + s * 52 * fall * cos(k), yy - s * 87 * sin(PI * fall))
      c.rotate(turnAngle + fall * 5)
      c.scale(zoom, zoom)
      page(c, k + u * 13 + fall * 3)
      c.restore()
    }
    const age = 2 * t - 1
    if (age < 0) return
    c.save()
    c.translate(x, y)
    flare(c, age, s, '#ffd263')
    c.globalAlpha *= 1 - age
    for (let i = 0; i < 39; i++) {
      const k = i + idx * 55
      const a = k * 2.4 + 6 * age
      const r = s * ease(age) * (34 + 48 * noise(k))
      const px = r * sin(a)
      const py = -s * age * (56 + 88 * noise(k * 11)) + r * cos(a) * 0.24
      if (i % 4 === 0) spark(c, px, py, (6 + 6 * sin(k + 21 * t)) * s, '#fff4ab', a)
      else dot(c, px, py, s * (0.6 + 1.4 * noise(k * 17)), i % 2 ? '#76ffdb' : '#ffcc5a')
    }
    c.restore()
  })
}

// ニコペリの袋から、縞のボール、積み木、木のこまが勢いよく飛び出す。
function toy(c: Brush, k: number) {
  if (k % 3 === 0) {
    c.beginPath()
    c.arc(0, 0, 12, 0, turn)
    c.fillStyle = '#fa5030'
    c.fill()
    stroke(c, '#772c1a', 1.2)
    c.clip()
    for (let j = -1; j <= 1; j++) {
      c.beginPath()
      c.moveTo(-14, j * 9 - 4)
      c.quadraticCurveTo(-1, j * 9 + 7, 14, j * 9 - 4)
      stroke(c, '#ffed90', 3.8)
    }
    const shade = c.createRadialGradient(-4, -6, 2, 0, 0, 12)
    shade.addColorStop(0, '#fffcbb80')
    shade.addColorStop(0.57, '#ffc86500')
    shade.addColorStop(1, '#740a1580')
    dot(c, -4, -5, 3.1, '#fff6cf')
    c.fillStyle = shade
    c.fillRect(-12, -12, 24, 24)
    return
  }
  if (k % 3 === 1) {
    c.beginPath()
    c.moveTo(-12, -8)
    c.lineTo(-6, -13)
    c.lineTo(13, -13)
    c.lineTo(13, 5)
    c.lineTo(7, 11)
    c.closePath()
    c.fillStyle = '#236281'
    c.fill()
    stroke(c, '#452a1b', 1.9)
    c.beginPath()
    c.moveTo(-12, -8)
    c.lineTo(-6, -13)
    c.lineTo(13, -13)
    c.lineTo(7, -8)
    c.fillStyle = '#a7f4e8'
    c.fill()
    c.fillStyle = '#168bba'
    c.fillRect(-12, -8, 19, 19)
    c.strokeStyle = '#70f5ff'
    c.lineWidth = 1.3
    c.strokeRect(-11, -7, 17, 17)
    spark(c, -2.5, 1, 8.6, '#ffec7b')
    return
  }
  c.fillStyle = '#8e4518'
  c.fillRect(-2, -14, 4, 11)
  c.beginPath()
  c.moveTo(-13, -3)
  c.lineTo(0, 15)
  c.lineTo(13, -3)
  const wood = c.createLinearGradient(-13, 0, 13, 0)
  wood.addColorStop(0, '#bb3a1b')
  wood.addColorStop(0.32, '#ffb54f')
  wood.addColorStop(1, '#902828')
  c.fillStyle = wood
  c.fill()
  stroke(c, '#794421', 1.6)
  c.beginPath()
  c.ellipse(0, -4, 13, 5, 0, 0, turn)
  c.fillStyle = '#ffd154'
  c.fill()
  stroke(c, '#974524', 1)
  dot(c, 0, -5, 3, '#b55922')
  c.beginPath()
  c.moveTo(-9, 2)
  c.quadraticCurveTo(0, 7, 9, 2)
  stroke(c, '#85efed', 3)
}

function nikoperi({ c, at, targets, t, s }: SweepFrame) {
  const pouch = at(0.58, 0.3)
  const load = ease(t * 10) * clamp((0.34 - t) * 5)
  glow(c, pouch.x, pouch.y, 62 * s, '#ffad42', load)
  spark(c, pouch.x, pouch.y, 24 * s * load, '#fffee9', -0.32)
  targets.forEach(({ x, y }, idx) => {
    for (let j = 0; j < 8; j++) {
      const n = j + idx * 8
      const start = 0.04 + 0.14 * noise(n + 2)
      const hit = 0.5 + (j === 0 ? 0 : noise(n) * 0.16)
      const u = clamp((t - start) / (hit - start))
      const bounce = clamp((t - hit) / (0.31 + noise(n * 3) * 0.13))
      const p = bounce < 0.64 ? bounce / 0.64 : (bounce - 0.64) / 0.36
      const h = (0.14 + 1.8 * noise(n + 29)) * s * (bounce < 0.64 ? 69 : 23)
      const z = s * (j === 0 ? 1.24 : 0.46 + 0.59 * noise(n * 5 + 53)) * ease(u * 6)
      if (!z || bounce === 1) continue
      const offset = j === 0 ? 0 : 62 * (noise(n * 23) - 0.5) * s
      const path: Path = (q) => ({
        x: pouch.x + (x + offset - pouch.x) * q + (noise(n * 47) - 0.5) * s * 107 * sin(q * PI),
        y: pouch.y + (y - 9 * z - pouch.y) * q * q - 4 * s * q * (1 - q) * (29 + 43 * noise(n * 7)),
      })
      const point = path(u)
      c.save()
      c.globalAlpha *= clamp((1 - bounce) * 4)
      if (u < 1) trail(c, path, u, 0.14, 5 * z, n % 2 ? '#ffc644' : '#42e2ff')
      c.translate(
        point.x + (noise(n + 123) - 0.5) * 222 * s * bounce,
        point.y - 4 * p * (1 - p) * h,
      )
      c.rotate(n * 4 + u * (n % 2 ? 6 : -6) + bounce * 7)
      c.scale(z, z)
      toy(c, n)
      c.restore()
    }
    const age = t * 2 - 1
    if (age < 0) return
    c.save()
    c.translate(x, y)
    flare(c, age, s, '#ffdc73')
    c.globalAlpha *= clamp((1 - age) * 3)
    const colors = ['#ff6a42', '#53efee', '#ffc338', '#a0ef64', '#ff95cc']
    for (let j = 0; j < 42; j++) {
      const k = j + idx * 101
      const px = (noise(k) - 0.5) * 208 * s * ease(age)
      const py = age * (366 * age - 179 - 260 * noise(k * 3)) * s
      c.save()
      c.translate(px, py)
      c.rotate(k + age * 12)
      c.fillStyle = colors[j % colors.length] ?? '#ffed71'
      c.fillRect(-3 * s, -1.8 * s, 6 * s, 3.6 * s * cos(age * 21 + k))
      c.restore()
    }
    c.restore()
  })
}

export const craftSweeps = { takumin, tenmon, shokan, nikoperi } satisfies Record<
  string,
  SweepPainter
>
