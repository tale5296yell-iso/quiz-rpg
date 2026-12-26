// 魔王専用。戦闘の乱数・時計とは独立した、経過秒だけで再現できる光。
type Brush = CanvasRenderingContext2D
const clamp = (n: number) => Math.max(0, Math.min(1, n))
function hash(k: number) {
  const v = Math.sin(k * 75.43 + 11.32) * 43758.5453
  return v - Math.floor(v)
}

// 周期境界のある濃度場を一度だけ作る。上昇中に2段階で流れを曲げる。
function turbulence() {
  const field = Float32Array.from({ length: 256 * 256 }, (_, i) => hash(i) - 0.5)
  return (x: number, y: number) => {
    const i = Math.floor(x)
    const j = Math.floor(y)
    let u = x - i
    let v = y - j
    u = u ** 2 * (3 - 2 * u)
    v = v ** 2 * (3 - 2 * v)
    const a = i & 255
    const b = (i + 1) & 255
    const c = (j & 255) << 8
    const d = ((j + 1) & 255) << 8
    return (
      ((field[c + a] ?? 0) * (1 - u) + (field[c + b] ?? 0) * u) * (1 - v) +
      ((field[d + a] ?? 0) * (1 - u) + (field[d + b] ?? 0) * u) * v
    )
  }
}

// 胴から上に伸びる火。内側は青白く、冷めた先端は紫に透ける。
function fireLayer() {
  const layer = document.createElement('canvas')
  const size = 224
  layer.width = layer.height = size
  const c = layer.getContext('2d')
  if (!c) return null
  const pixels = c.createImageData(size, size)
  const rgba = pixels.data
  const noise = turbulence()
  const base = new Float32Array(size * size)
  // 立ち絵のマント、肩、角からの距離で発光の中心を決める。
  const sources = [
    [0.13, 0.54, 0.135, 0.31],
    [0.27, 0.405, 0.15, 0.32],
    [0.39, 0.31, 0.15, 0.31],
    [0.63, 0.3, 0.15, 0.31],
    [0.8, 0.445, 0.157, 0.35],
    [0.91, 0.58, 0.125, 0.32],
    [0.22, 0.69, 0.15, 0.22],
    [0.76, 0.68, 0.18, 0.23],
  ] as const
  for (let i = 0; i < base.length; i++) {
    const x = ((i % size) / size) * 1.24 - 0.12
    const y = (Math.floor(i / size) / size) * 1.24 - 0.12
    let heat = 0
    for (const [cx, cy, w, h] of sources) {
      const r = ((x - cx) / w) ** 2 + ((y - cy) / h) ** 2
      heat = Math.max(heat, 1 - Math.sqrt(r) * 0.76)
    }
    base[i] = heat
  }
  return (time: number) => {
    for (let i = 0; i < base.length; i++) {
      const h = base[i] ?? 0
      if (h <= 0) continue
      const x = (i % size) / size
      const y = Math.floor(i / size) / size
      const stream = y * 7 + time * 1.45
      const bend = noise(x * 9, stream * 0.75)
      const wisp = noise(x * 21 + bend * 2.6, stream * 1.4)
      const flow = x * 29 + bend * 5 + wisp * 1.5
      const n =
        noise(flow, stream * 1.7) +
        0.48 * noise(flow * 2.17, stream * 3.5) +
        0.23 * noise(flow * 4, stream * 6)
      const energy = clamp(h + (bend * 0.32 + wisp * 0.46 + n * 0.56) * Math.min(1, h * 3))
      const edge = clamp((energy - 0.28) * 5)
      const core = clamp((energy - 0.61) * 5)
      const bright = clamp((energy - 0.84) * 6)
      const p = i * 4
      rgba[p] = 100 + 76 * edge + 65 * core
      rgba[p + 1] = 44 + 36 * edge + 96 * core + 74 * bright
      rgba[p + 2] = 181 + 74 * edge
      rgba[p + 3] = Math.round(
        255 * clamp(h * 5) * (0.26 * h + 0.22 * edge + 0.16 * core + 0.14 * bright),
      )
    }
    c.putImageData(pixels, 0, 0)
    return layer
  }
}

type Point = readonly [number, number]
function flash(c: Brush, x: number, y: number, r: number, opacity: number) {
  const halo = c.createRadialGradient(x, y, 0, x, y, r)
  halo.addColorStop(0, `rgba(245,241,255,${opacity})`)
  halo.addColorStop(0.26, `rgba(164,156,255,${opacity * 0.6})`)
  halo.addColorStop(1, 'rgba(123,82,255,0)')
  c.fillStyle = halo
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}

// 中点を細分化して電路を作る。同じ放電の残光は元の電路に沿わせる。
function bolt(c: Brush, from: Point, to: Point, seed: number, weight: number, depth: number) {
  const path = new Path2D()
  path.moveTo(...from)
  function split(a: Point, b: Point, level: number, key: number) {
    if (!level) {
      path.lineTo(...b)
      return
    }
    const offset = (hash(key) - 0.5) * 0.8
    const mid: Point = [
      (a[0] + b[0]) / 2 + (a[1] - b[1]) * offset,
      (a[1] + b[1]) / 2 + (b[0] - a[0]) * offset,
    ]
    split(a, mid, level - 1, key * 2)
    if (depth && level === 3) {
      const side = hash(key + 0.72) > 0.5 ? 1 : -1
      const tip: Point = [
        mid[0] + (b[0] - a[0]) * 0.47 + (b[1] - a[1]) * side * 0.55,
        mid[1] + (b[1] - a[1]) * 0.5 - (b[0] - a[0]) * side * 0.55,
      ]
      bolt(c, mid, tip, key + 43, weight * 0.45, 0)
      flash(c, ...mid, 4.4, 0.53)
    }
    split(mid, b, level - 1, key * 2 + 1)
  }
  split(from, to, depth ? 5 : 3, seed)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  for (const [width, color] of [
    [4.4, '#8665ff24'],
    [2.4, '#9286ff5c'],
    [1.1, '#97cbffb8'],
    [0.43, '#fffef5'],
  ] as const) {
    c.lineWidth = width * weight
    c.strokeStyle = color
    c.stroke(path)
  }
}

const arcs = [
  [
    [34, 18],
    [16, 26],
    [11, 38],
    [0, 48],
  ],
  [
    [70, 15],
    [85, 26],
    [91, 43],
    [99, 54],
  ],
  [
    [16, 40],
    [3, 52],
    [12, 64],
    [19, 71],
  ],
  [
    [81, 35],
    [95, 48],
    [97, 62],
    [86, 71],
  ],
] as const
function lightning(c: Brush, time: number) {
  const t = time - 1.3
  if (t < 0) return
  const index = Math.floor(t / 2.65)
  const age = t - index * 2.65 - 0.38 * hash(index)
  if (age < 0 || age > 0.46) return
  const [a, b, d, e] = arcs[index % arcs.length] ?? arcs[0]
  c.save()
  c.globalCompositeOperation = 'lighter'
  const intensity = clamp(Math.exp(-age * 10) + 0.74 * Math.exp(-(((age - 0.125) / 0.04) ** 2)))
  c.globalAlpha = intensity
  flash(c, b[0], b[1], 17, 0.63)
  flash(c, d[0], d[1], 13, 0.58)
  const seed = index * 31 + 3
  bolt(c, a, b, seed, 0.78, 1)
  bolt(c, b, d, seed + 7, 1, 1)
  bolt(c, d, e, seed + 17, 0.6, 1)
  if (age > 0.09 && age < 0.21) bolt(c, b, d, seed + 19, 0.51, 1)
  c.restore()
}

export function maouPainter(c: Brush) {
  const fire = fireLayer()
  return (time: number, still = false) => {
    c.clearRect(0, 0, c.canvas.width, c.canvas.height)
    c.save()
    c.scale(c.canvas.width / 124, c.canvas.height / 124)
    c.translate(12, 12)
    const layer = fire?.(time)
    if (layer) c.drawImage(layer, -12, -12, 124, 124)
    if (!still) {
      for (let i = 0; i < 32; i++) {
        const phase = (hash(i) + time * (0.33 + hash(73 + i) * 0.3)) % 1
        const x =
          (i % 2 ? 0.5 : 0.54) +
          (i % 2 ? 1 : -1) * (0.27 + hash(i + 131) * 0.22) +
          0.021 * Math.sin(phase * 6 + i)
        const y = 0.48 + 0.22 * hash(i + 201) - phase * 0.5
        const alpha = Math.sin(phase * Math.PI) ** 2
        flash(c, x * 100, y * 100, 1.85, alpha)
        c.fillStyle = `rgba(255,231,182,${alpha})`
        c.beginPath()
        c.ellipse(x * 100, y * 100, 0.21, 0.48, Math.sin(i + phase), 0, Math.PI * 2)
        c.fill()
      }
      lightning(c, time)
    }
    c.restore()
  }
}
