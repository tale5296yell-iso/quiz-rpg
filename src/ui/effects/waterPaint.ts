// 仲間と敵で共通の水膜と飛沫。各粒の位置は経過時間から求め、フレーム数に依存しない。
type Brush = CanvasRenderingContext2D
type Point = [number, number]
type PathAt = (progress: number) => Point
const { cos, sin, PI, max, min, abs } = Math
const tau = 2 * PI
// 同じ粒には毎フレーム同じ値を使う。
const rand = (i: number) => {
  const x = sin(i * 345.37 + 9.31) * 7423.11
  return x - Math.floor(x)
}
const sat = (x: number) => min(1, max(0, x))
const ease = (x: number) => 1 - (1 - sat(x)) ** 3

function spot(c: Brush, x: number, y: number, r: number, h: number, color: string, a = 1) {
  c.save()
  c.translate(x, y)
  c.scale(r, h)
  c.globalAlpha *= a
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, color)
  g.addColorStop(1, `${color}00`)
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}

function dot(c: Brush, x: number, y: number, r: number, col: string, a = 1) {
  if (r <= 0) return
  c.save()
  c.globalAlpha *= a
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fillStyle = col
  c.fill()
  c.restore()
}

function stroke(c: Brush, w: number, col: string, a = 1) {
  c.save()
  c.globalAlpha *= a
  c.lineWidth = w
  c.strokeStyle = col
  c.stroke()
  c.restore()
}

export function drop(
  c: Brush,
  x: number,
  y: number,
  r: number,
  angle: number,
  stretch: number,
  a = 1,
) {
  if (r < 0.18 || a <= 0) return
  if (r < 0.96) {
    dot(c, x, y, r, '#efffff', a)
    return
  }
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(stretch, 1)
  c.globalAlpha *= a
  c.beginPath()
  c.ellipse(0, 0, r, r * 0.9, 0, 0, tau)
  c.fillStyle = '#167abcdf'
  c.fill()
  stroke(c, min(0.83, r * 0.32), '#9eeeff', 0.93)
  c.beginPath()
  c.ellipse(0.08 * r, -r * 0.15, 0.83 * r, 0.62 * r, 0, 0, tau)
  c.fillStyle = '#56dbf6'
  c.fill()
  dot(c, r * 0.33, -r * 0.34, 0.43 * r, '#f4ffff')
  dot(c, -r * 0.39, 0.4 * r, 0.21 * r, '#a7faff')
  c.restore()
}

function spat(c: Brush, x: number, y: number, s: number, a: number) {
  c.save()
  c.translate(x, y)
  c.globalAlpha *= a
  spot(c, 0, 0, s * 1.3, s * 1.3, '#c6fdff', 0.45)
  c.beginPath()
  for (let k = 0; k < 8; k++) {
    const radius = k % 2 ? 0.14 * s : k % 4 ? s : 0.7 * s
    c.lineTo(radius * cos((k * PI) / 4), radius * sin((k * PI) / 4))
  }
  c.fillStyle = '#ffffff'
  c.fill()
  c.restore()
}
// 一枚の水膜。根元は太く、くびれの上で薄く裂けていく。

export function sheet(
  c: Brush,
  seed: number,
  t: number,
  dx: number,
  h: number,
  wide: number,
  base: number,
  depth: number,
) {
  const v = ease(t * 1.36),
    amt = sat((0.82 - t) * 3.5),
    p = sat(t * 2.5)
  if (!amt) return
  const lift = 4 * p * (1 - p * 0.73),
    height = h * (0.09 + 0.58 * lift) * sat(1.3 - t * 1.45)
  const reach = dx * (0.09 + v * 0.99),
    w = wide * (0.2 + 0.9 * v) * amt
  const center = (u: number): Point => [
    base * v +
      reach * (0.58 * u + 0.42 * u * u) +
      8 * u * sin(u * 8 + seed + t * 5) +
      2.7 * sin(23 * u + seed - 4 * t),
    depth - height * (u * (1.61 - 0.61 * u)) + sin(u * 12 + seed) * u * 3,
  ]
  const edge = (u: number, side: number): Point => {
    const [x, y] = center(u),
      r =
        w *
          (0.73 +
            0.18 * sin(u * 12 + seed) +
            0.19 * sin(u * 20 + seed * 7 + t * 6) +
            0.09 * sin(u * 47 + seed * 17 + t * 6)) *
          ((1 - u) ** 1.24 + 0.21 * u * (0.6 + 0.4 * cos(u * 26 - 5 * t))) +
        0.44
    return [
      x + side * r * (1 - u * 0.6),
      y + side * r * (0.1 + u * 0.91) + side * 2 * sin(u * 52 + seed * 4 - t * 13),
    ]
  }
  c.save()
  c.globalAlpha *= amt
  const grad = c.createLinearGradient(0, depth + 5, 0, depth - height)
  for (const [a, col] of [
    [0, '#0053a68f'],
    [0.25, '#0482c8dc'],
    [0.57, '#19c6e8b9'],
    [0.85, '#97f5ffdc'],
    [1, '#f3ffff'],
  ] as const)
    grad.addColorStop(a, col)
  c.beginPath()
  for (let i = 0; i <= 24; i++) c.lineTo(...edge(i / 24, -1))
  for (let i = 24; i >= 0; i--) c.lineTo(...edge(i / 24, 1))
  c.closePath()
  c.fillStyle = grad
  c.fill()
  stroke(c, 1.1, '#00bbfc', 0.69)
  for (let j = 0; j < 4; j++) {
    const off = j === 0 ? -1 : rand(seed * 17 + j) * 1.85 - 0.88,
      start = j === 0 ? 0.05 : rand(seed * 5 + j) * 0.42
    c.beginPath()
    for (let i = 0; i <= 16; i++) {
      const u = start + (1 - start) * (i / 16) * (j === 0 ? 1 : 0.98 - 0.24 * rand(j * 4))
      c.lineTo(...edge(u, off))
    }
    stroke(
      c,
      j === 0 ? 1.3 : j === 2 ? 2.1 : 0.69,
      j === 0 ? '#ebffff' : j % 2 ? '#afffff' : '#0378c4',
      j === 0 ? 0.9 : 0.57,
    )
  }
  for (let j = 0; j < 29; j++) {
    const q = rand(seed * 119 + j),
      u = 0.13 + 0.88 * q
    const [x, y] = edge(min(1, u), j % 4 ? -1 : rand(j * 17) * 1.7 - 0.85)
    dot(
      c,
      x + (rand(j * 25) - 0.5) * 7,
      y + (rand(j * 19) - 0.5) * 9,
      (0.33 + rand(8 * j + seed) ** 3 * 1.74) * amt,
      '#e8ffff',
      0.78,
    )
  }
  for (let j = 0; j < 25; j++) {
    const m = j + seed * 47,
      u = 0.32 + 0.68 * rand(m + 17),
      [x, y] = edge(u, -1)
    const span = rand(m + 23),
      toss = min(1, t * 2.95),
      vx = rand(m * 17)
    const xx = x + (vx - 0.29) * 64 * toss * span,
      yy = y - 76 * span * toss + 47 * t * t
    drop(c, xx, yy, 0.45 + rand(m * 3) ** 2 * 1.94, -1.27 + vx * 0.86 + t, 1.38, 0.68 + 0.29 * span)
  }
  const [tx, ty] = center(1)
  for (let j = 0; j < 9; j++) {
    const m = seed * 12 + j,
      q = j / 9
    const xx = tx + q * 18 * v + rand(m) * 6,
      yy = ty - 10 * sin(q * 2.95) * v + rand(m + 134) * 6
    dot(c, xx, yy, (0.66 + rand(m + 43) * 3.5) * (1 - q * 0.81), '#c6f9ff', 0.91)
  }
  c.restore()
}
// 着弾。仲間は敵の胴の下、敵は狙った札の上端に描く。
export function splashWater(c: Brush, t: number, foe: boolean) {
  if (t < 0 || t >= 1) return
  c.save()
  c.globalCompositeOperation = 'source-over'
  c.lineJoin = c.lineCap = 'round'
  if (foe) {
    c.scale(0.59, 0.63)
    c.translate(0, -4)
    c.globalAlpha *= sat((1 - t) * 3.5)
  } else c.translate(0, 39)
  const v = ease(t * 1.84),
    rise = 0.16 + 0.84 * v
  spot(c, 0, -8, 156 * rise, 64 * rise, '#0479cd', 0.53 * sat((1 - t) * 2))
  c.save()
  c.scale(1, 0.21)
  for (let i = 0; i < 3; i++) {
    c.beginPath()
    c.ellipse(0, 3, (90 + i * 36) * rise, (66 + i * 17) * rise, -0.02, 0.13, PI * 1.97)
    stroke(c, 5 - i, '#4cddff', sat(1 - t * 1.6) * 0.75)
  }
  c.restore()
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    const seed = foe ? 93 + s * 11 : 43 + s * 9
    const shift = foe ? (s === -1 ? 1.13 : 0.84) : s === -1 ? 0.91 : 1
    c.scale(shift, 1)
    sheet(c, seed + 7, t, 43, s === -1 ? 83 : 61, 21, 9, -4)
    sheet(c, seed, t, 89, s === -1 ? 105 : 117, 32, 18, -3)
    sheet(c, seed + 2, t, 139, s === -1 ? 88 : 73, 34, 3, 3)
    sheet(c, seed + 4, t, 92, s === -1 ? 45 : 53, 27, 17, 9)
    // 泡立つ裾と薄い波返し
    for (let i = 0; i < 69; i++) {
      const q = rand(i + 817 * seed),
        x = rise * q * 136,
        y = (rand(i + seed * 8) - 0.48) * 19 - 12 * sin(PI * q) * v + 11 * t
      const r = (1.2 + rand(i * 7 + seed) ** 3 * 7) * (1 - 0.63 * q) * sat(1.5 - t * 2)
      dot(c, x, y, r, i % 4 ? '#b1f5ff' : '#3caee9', 0.62)
      dot(c, x - 0.24 * r, y - 0.53 * r, r * 0.62, '#faffff', 0.85)
    }
    // 大粒は軌跡の接線方向に伸び、頂点で丸く戻る
    for (let i = 0; i < 163; i++) {
      const j = i + seed * 171,
        lag = rand(j + 8) * 0.12,
        a = t - lag
      if (a < 0) continue
      const x0 = rand(j * 13) * 49,
        dy = rand(j * 12),
        vx = 87 + 312 * rand(j * 19),
        vy = 166 + 510 * dy
      const x = x0 + (vx * a) / (1 + 0.37 * a),
        y = -vy * a + 766 * a * a - 5 + rand(j + 4) * 9
      if (y > 12 || x > 220) continue
      const radius = (0.46 + rand(j * 23) ** 4 * (i % 5 ? 1.66 : 3.6)) * (1 - 0.28 * a)
      const fade =
        sat((t - lag) * 21) * sat((1 - t) * 4) * sat((183 - x) / 29) * sat((12 - y) * 0.12)
      drop(
        c,
        x,
        y,
        radius,
        Math.atan2(-vy + 1532 * a, vx),
        1 + min(1.25, abs(vy - 1532 * a) / 350),
        fade,
      )
      if (i % 16 === 1) spat(c, x, y, 7, fade * (0.4 + 0.6 * sin(a * 18 + i) ** 4))
    }
    c.restore()
  }
  spot(c, 0, -8, 96, 36, '#90eeff', sat(1.33 - 2 * t) * 0.92)
  spot(c, 0, -8, 54, 16, '#ffffff', sat(1.17 - 3.8 * t))
  c.restore()
}
// 流れの中心線に沿って幅の違う半透明の帯を重ねる。

function jet(
  c: Brush,
  at: PathAt,
  head: number,
  tail: number,
  thick: number,
  alpha: number,
  time: number,
) {
  if (head <= tail || alpha <= 0) return
  c.save()
  c.globalCompositeOperation = 'source-over'
  c.lineJoin = c.lineCap = 'round'
  c.globalAlpha *= alpha
  const point = (u: number, k: number): Point => {
    const q = tail + (head - tail) * u,
      [x, y] = at(q),
      [x1, y1] = at(q + 0.003)
    const ang = Math.atan2(y1 - y, x1 - x),
      w =
        thick *
        (0.24 +
          0.65 * u +
          0.33 * sin(u * PI) +
          0.12 * cos(q * 24 - time * 14) +
          0.07 * cos(13 * q)) *
        (0.1 + 0.9 * sat(u * 6))
    const f = w * k + 1.2 * sin(22 * q - 13 * time + 6 * k)
    return [x - f * sin(ang), y + f * cos(ang)]
  }
  for (const [offset, w, col] of [
    [0, 2.3, '#034f9fb2'],
    [0, 1.76, '#018fd8e8'],
    [0.08, 1.14, '#39d8f1ec'],
    [0.37, 0.51, '#aff9ff'],
    [-0.9, 0.14, '#e2ffff'],
    [-0.42, 0.22, '#4ad5ff'],
    [0.72, 0.14, '#ffffff'],
  ] as const) {
    c.beginPath()
    for (let j = 0; j <= 35; j++) c.lineTo(...point(j / 35, offset - w / 2))
    for (let j = 35; j >= 0; j--) c.lineTo(...point(j / 35, offset + w / 2))
    c.closePath()
    c.fillStyle = col
    c.fill()
  }
  for (let i = 0; i < 48; i++) {
    const u = rand(i * 7),
      side = i % 2 ? 1 : -1,
      [x, y] = point(u, side * (0.3 + rand(i * 3) * 1.19))
    const [xx, yy] = point(u + 0.02, side)
    drop(c, x, y, 0.42 + rand(i + 5) ** 2 * 1.64, Math.atan2(yy - y, xx - x), 1.7, sat(u * 8))
  }
  const [x, y] = at(head),
    [x0, y0] = at(head - 0.04)
  spot(c, x, y, thick * 2.8, thick * 2.8, '#49dfff', 0.74)
  drop(c, x, y, thick * 1.05, Math.atan2(y - y0, x - x0), 1.23)
  c.restore()
}

export function flyWater(c: Brush, x: number, y: number, q: number) {
  const at: PathAt = (p) => [x * (1 - p * p), y * (1 - p) - min(y * 0.45, 68) * sin(p * PI)]
  jet(c, at, q, max(0, q - 0.41), 8 + q * 5, sat(q * 7), q)
}

export function enemyWater(
  c: Brush,
  from: { x: number; y: number },
  ms: number,
  hitMs: number,
  span: number,
) {
  const q = sat((ms - 60) / (hitMs - 60)),
    tail = sat((ms - 221) / 179),
    alpha = sat((ms - 21) / 70) * sat((386 - ms) / 87)
  const at: PathAt = (p) => [
    from.x * (1 - p) + 41 * sin(p * PI),
    from.y * (1 - p) - 20 * sin(p * PI),
  ]
  spot(c, from.x, from.y, 17, 17, '#52edff', alpha * 0.85)
  jet(c, at, q, tail, 7.1, alpha, ms / 300)
  if (ms >= hitMs) splashWater(c, (ms - hitMs) / span, true)
}
