import type { WhistleKind } from '../../../game/types.ts'

const { cos, sin, PI } = Math
const turn = 2 * PI
const spectrum = [
  '#ff608b',
  '#ff9c28',
  '#fff26d',
  '#51ffae',
  '#06eeff',
  '#518bff',
  '#c470ff',
  '#ff89e6',
]
const clamp = (x: number) => Math.min(1, Math.max(0, x))
function fade(value: number, from: number, to: number) {
  const x = clamp((value - from) / (to - from))
  return x * x * (3 - 2 * x)
}
type Pen = CanvasRenderingContext2D
type Point = [number, number]

/** 呼び笛用。画面の奥と手前で光を分け、仲間の絵を両者で挟む。時間は演出上の秒数。 */
export function createMagic(canvas: HTMLCanvasElement, frontCanvas?: HTMLCanvasElement) {
  const back = canvas.getContext('2d')
  const front = frontCanvas?.getContext('2d') ?? back
  if (!back || !front || typeof Path2D === 'undefined') return () => {}
  let c: Pen = back
  const lights = new Map<string, HTMLCanvasElement>()
  // 端末の描画速度にかかわらず同じ位置を光が通るよう、位置と位相を先に固定する。
  let seed = 987
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const dust = Array.from({ length: 160 }, () => ({
    a: random(),
    b: random(),
    h: random(),
    l: random(),
    z: random(),
  }))
  const arc = new Path2D(
    'M0 -212 Q6 -189 40 -176 Q47 -195 72 -199 M0 -213 L10 -198 L0 -181 L-10 -198Z M0 -171 Q7 -159 28 -156 Q50 -159 56 -162',
  )
  const star = new Path2D('M0 -1 Q.12 -.12 1 0 Q.12 .12 0 1 Q-.12 .12 -1 0 Q-.12 -.12 0 -1')
  const note = new Path2D(
    'M-.07 .58 L-.07 -1 Q.22 -.68 .55 -.59 Q.92 -.39 .66 .09 Q.55 -.22 .18 -.21 L.18 .58Z',
  )
  note.moveTo(-0.21, 0.64)
  note.ellipse(-0.21, 0.64, 0.4, 0.297, -0.42, 0, turn)
  function gradient(x: number, y: number, u: number, v: number, colors: string[]) {
    const paint = c.createLinearGradient(x, y, u, v)
    colors.forEach((color, i) => {
      paint.addColorStop(i / (colors.length - 1), color)
    })
    return paint
  }
  function wash(color: string | CanvasGradient, a: number) {
    if (a <= 0) return
    c.save()
    c.globalAlpha *= clamp(a)
    c.fillStyle = color
    c.fillRect(0, 0, 540, 960)
    c.restore()
  }
  // 色ごとのぼかしを一度だけ作り、光源・反射・流星の尾に使い回す。
  function light(x: number, y: number, w: number, color: string, a: number, h = w) {
    if (a < 0.008 || w < 0.1) return
    let stamp = lights.get(color)
    if (!stamp) {
      stamp = document.createElement('canvas')
      stamp.width = stamp.height = 128
      const pen = stamp.getContext('2d')
      if (!pen) return
      const paint = pen.createRadialGradient(64, 64, 0, 64, 64, 64)
      paint.addColorStop(0, color)
      paint.addColorStop(0.19, `${color}73`)
      paint.addColorStop(0.46, `${color}29`)
      paint.addColorStop(1, `${color}00`)
      pen.fillStyle = paint
      pen.fillRect(0, 0, 128, 128)
      lights.set(color, stamp)
    }
    c.save()
    c.globalAlpha *= clamp(a)
    c.globalCompositeOperation = 'lighter'
    c.drawImage(stamp, x - w, y - h, w * 2, h * 2)
    c.restore()
  }
  function sparkle(x: number, y: number, r: number, a: number, rot = 0) {
    if (a < 0.02 || r < 0.6) return
    c.save()
    c.globalAlpha *= clamp(a)
    c.translate(x, y)
    c.rotate(rot)
    c.scale(0.77 * r, r)
    c.fillStyle = '#ffe18d'
    c.fill(star)
    c.scale(0.62, 0.74)
    c.fillStyle = '#fffff9'
    c.fill(star)
    c.restore()
  }
  function ring(x: number, y: number, r: number, a: number, h = r) {
    if (a <= 0 || r <= 0) return
    c.save()
    c.globalAlpha *= clamp(a)
    c.beginPath()
    c.ellipse(x, y, r, h, 0, 0, turn)
    c.stroke()
    c.restore()
  }
  function rays(t: number, a: number, y: number) {
    if (a <= 0) return
    c.save()
    c.translate(270, y)
    c.rotate(t * 0.17)
    c.globalCompositeOperation = 'lighter'
    c.fillStyle = gradient(0, 0, 650, 0, ['#fff3ba', '#ffe3ae99', '#ffc9a000'])
    for (const { b, h, l } of dust.slice(0, 48)) {
      c.rotate(turn / 48)
      c.globalAlpha = a * (0.06 + b * 0.17) * (0.65 + 0.35 * sin(6 * t + l * 23))
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(650, -h * h * 47 - 2)
      c.lineTo(650, h * h * 49 + 3)
      c.fill()
    }
    c.restore()
  }
  function wheel(t: number, a: number) {
    if (a <= 0) return
    const r = (245 + 21 * sin(2 * t)) / 220
    c.save()
    c.translate(270, 416)
    c.rotate(t * 0.15)
    c.scale(r, r)
    c.globalAlpha = a
    c.strokeStyle = gradient(-100, -240, 100, 230, [
      '#ffbd54',
      '#fffacc',
      '#ffcc60',
      '#fffed3',
      '#ff9e30',
      '#fffec3',
    ])
    for (const radius of [174, 180, 207, 211, 220]) {
      c.lineWidth = radius === 211 ? 3 : 1.3
      ring(0, 0, radius, 0.9)
    }
    for (let i = 0; i < 18; i++) {
      c.rotate(turn / 18)
      c.stroke(arc)
      sparkle(0, -210, i % 3 ? 10 : 24, 1)
      sparkle(35, -193, 4, 1)
    }
    c.restore()
  }
  function call(t: number) {
    const pulse = fade(t, 0.5, 0.83) * fade(t, 1.22, 0.89)
    const y = 510 - 36 * fade(t, 0, 0.82)
    light(270, y, 311, '#ffd386', 0.8 * fade(t, 1.38, 1.03))
    rays(t, (0.58 + pulse * 0.4) * fade(t, 1.45, 1.02), y)
    light(270, y, 350, '#fff2c4', pulse, 6)
    c.save()
    c.strokeStyle = '#fff9bb'
    for (let j = 0; j < 3; j++) {
      const v = clamp((t - 0.79 - 0.097 * j) / 0.59)
      c.lineWidth = 2 + 4 * j
      ring(270, y, 490 * (1 - (1 - v) ** 3), 1 - v)
    }
    c.restore()
    if (t < 0.51 || t > 2.3) return
    for (let j = 0; j < 7; j++) {
      const v = clamp((t - 0.51 - j * 0.108) / 0.93),
        alpha = fade(v, 0, 0.22) * fade(v, 1, 0.78)
      if (!alpha) continue
      const r = (17 + (j % 3) * 3 + 13 * v) * alpha
      const x = 304 + (j % 2 ? -1 : 1) * (167 + 39 * sin(j * 0.7)) * sin(PI * v) - 44 * v
      const b = 416 - v * 218 - 84 * sin(PI * v) + sin(j * 0.7) * v * 49 + v ** 4 * 108
      light(x, b, r * 2.21, '#ffbe38', alpha)
      c.save()
      c.translate(x, b)
      c.rotate(0.36 * sin(7 * v + j * 0.7))
      c.scale(r, r)
      c.lineWidth = 0.09
      c.strokeStyle = '#fff59a'
      c.stroke(note)
      c.fillStyle = gradient(0, -1, 0, 1, ['#fff8ac', '#f7a516', '#fff6ac', '#ffc133', '#d26804'])
      c.fill(note)
      c.restore()
      sparkle(x - r * 0.2, b + r * 0.51, r * 0.4, 1)
    }
  }
  function comet(t: number, color: string) {
    const u = (t - 0.86) / 0.98
    for (let i = 47; i >= 0; i--) {
      const v = u - i * 0.0094
      if (v > 1 || v < 0) continue
      const x = 270 + sin(turn * v) * sin(PI * v) * 193,
        y = 475 - 204 * sin(PI * v) + 121 * fade(v, 0, 1)
      light(x, y, (1 - i / 48) * (8 + 32 * (1 - v)), color, 0.7)
      if (i % 4 === 0) sparkle(x + sin(i) * 11, y + cos(i) * 8, 6, 1)
      if (i === 0) {
        light(x, y, 126, color, 0.94)
        sparkle(x, y, 54 - 29 * v, 1, t * 2.3)
      }
    }
    const a = fade(t, 1.72, 1.87) * fade(t, 2.58, 2.32)
    light(270, 596, 145, color, a)
    c.save()
    c.strokeStyle = '#fff8bf'
    c.lineWidth = 2
    for (let j = 0; j < 3; j++) {
      const v = clamp((t - 1.78 - j * 0.12) / 0.57)
      ring(270, 596, v * 181, (1 - v) * a, v * 38)
    }
    c.restore()
  }
  // らせんの前半・後半を描き分ける。各色の境界を少しずつ波打たせ、白い筋を曲面に沿って流す。
  // ピクセル単位での合成を避け、光の帯の輪郭と反射だけを描画する。
  function helix(t: number, a: number) {
    if (a <= 0) return
    const end = (t - 2.37) * 1.01
    if (end <= 0) return
    function point(v: number, u: number): Point {
      const q = v * 15.3 - 4 * t,
        r = (1 - Math.exp(-v * 11)) * 185 + v * 116
      const z = sin(q),
        roll = 0.55 * sin(v * 23 - 6 * t) + 0.25 * sin(v * 39 - 7 * t)
      const w =
        (21 + v * 31) *
        (0.91 + z * 0.2 + 0.17 * cos(v * 21 - 5.7 * t) + 0.09 * sin(31 * v - 8 * t)) *
        fade(v, 0, 0.098) *
        (0.12 + 0.88 * fade(end - v, 0, 0.062))
      const dr = w * u * (roll - 0.32) + w * 0.11 * sin(21 * v + u * 1.6 - 8 * t)
      return [
        270 + (r + dr) * cos(q),
        601 -
          669 * v +
          z * (r + dr) * 0.24 +
          w * (u * cos(roll) + 0.093 * cos(v * 17 - 6 * t + u * 1.2)),
      ]
    }
    for (let j = -6; j < 6; j++) {
      const start = Math.max(0.006, (4 * t + PI * j) / 15.3),
        stop = Math.min(end, 1.12, (4 * t + PI * (j + 1)) / 15.3)
      if (stop <= start) continue
      const near = j % 2 === 0
      c = near ? foreground : background
      c.save()
      const opacity = a * (near ? 1 : 0.7)
      const steps = Math.ceil((stop - start) * 240)
      function edge(path: Path2D, h: number, reverse: boolean) {
        for (let i = 0; i <= steps; i++) {
          const v = start + ((stop - start) * (reverse ? steps - i : i)) / steps
          const u = h + 0.09 * sin(v * 28 - 9 * t + h * 3.2) + 0.05 * sin(47 * v - 16 * t - h * 4.6)
          path.lineTo(...point(v, u))
        }
      }
      function band(u: number, v: number, color: string, alpha: number) {
        const path = new Path2D()
        edge(path, u, false)
        edge(path, v, true)
        path.closePath()
        c.globalAlpha = opacity * alpha
        c.fillStyle = color
        c.fill(path)
      }
      band(-1.32, 1.32, '#e7eaff', 0.1)
      band(-1.15, 1.15, '#ffe7fa', 0.22)
      spectrum.forEach((color, i) => {
        band(-1.01 + i * 0.25, -0.71 + i * 0.25, color, 0.89)
      })
      c.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 17; i++) {
        const u = (i % 2 ? 1 : -1) * (i < 2 ? 0.95 : 0.075 * i + 0.06 * sin(7 * t + i * 1.8))
        const p = new Path2D()
        edge(p, u, false)
        c.strokeStyle = i % 3 ? (spectrum[i % 8] ?? '#ffffff') : '#faffff'
        c.lineWidth = i < 2 ? 2.8 : 0.75 + sin(t * 6 + i) * 0.45
        c.globalAlpha = opacity * (i < 2 ? 0.81 : 0.36 + 0.24 * sin(i * 23 + t * 6))
        c.stroke(p)
      }
      c.restore()
      const [x, y] = point(start, 0.11)
      if (start > 0.04) {
        const b = a * fade(end - start, 0, 0.06) * (0.65 + 0.24 * cos(t * 9 + j))
        light(x, y, 86, '#ffd3ef', 0.85 * b, 53)
        light(x, y, 84, '#b6edff', 0.97 * b, 3)
        sparkle(x, y, 16 + 7 * sin(start * 17 + t * 3), b, t * 0.65)
      }
    }
    dust.forEach(({ a: b, b: d, h, l, z }, i) => {
      const v = (b + t * 0.43) % 1.12
      if (v > end) return
      const q = v * 15.3 - 4 * t
      c = sin(q) > 0 ? foreground : background
      const [x, y] = point(v, (h - 0.5) * 3.45)
      const k = a * (0.56 + 0.44 * sin(11 * t + 22 * b)) * fade(end - v, 0, 0.036)
      light(x, y, 9 + z * 46, spectrum[i % 8] ?? '#fffef1', k * 0.74)
      sparkle(x + 40 * (l - 0.5), y + 48 * (d - 0.5), 2.1 + z ** 7 * 22, k, t * 0.5)
      if (i % 12 === 0) {
        const [sx, sy] = point(v, 0.82 * cos(i * 4.5 + v * 3))
        light(sx, sy, 55, '#fff4ce', k * 0.87, 23)
        light(sx, sy, 116, '#e8fbff', k * 0.84, 2)
        sparkle(sx, sy, 24, k, 0.2 + 0.2 * sin(q))
      }
    })
  }
  function columns(t: number, a: number, boss: boolean) {
    if (a <= 0) return
    c.save()
    c.fillStyle = gradient(
      -50,
      0,
      600,
      0,
      boss ? ['#ff5018', '#f59b2e', '#ffcc44', '#fa562f'] : spectrum,
    )
    dust.forEach(({ a: b, b: d, h }, i) => {
      const x = i * 3.4,
        y = 598 + 46 * sin(x * 0.02 + t * 3) + 39 * sin(x * 0.035 + t * 1.3) + 48 * d
      c.globalAlpha = clamp(a * (0.23 + 0.24 * sin(17 * b + 5 * t) + h * 0.33))
      c.fillRect(x, 0, 3.5, y)
    })
    c.restore()
    if (!boss)
      wash(
        gradient(0, 0, 0, 760, ['#11185dd0', '#23147573', '#33468910', '#36117762', '#150e4f']),
        a * 0.88,
      )
    for (const { a: b, b: d, h } of dust) {
      const y = 670 * ((t * (0.25 + 0.58 * h) + d) % 1)
      light(b * 540, 670 - y, h * 3 + 1, boss ? '#ff8530' : '#f6ffcc', a, h * h * 98 + 6)
    }
  }
  function trail(t: number) {
    const opacity = fade(t, 1.93, 2.42) * fade(t, 4.56, 3.8)
    if (!opacity) return
    const limit = clamp((t - 1.93) / 0.93)
    function road(u: number): Point {
      return [270 + sin(u * 16 - 1) * 58 * sin(PI * u), 494 + u ** 1.91 * 486]
    }
    for (const side of [-1, 0, 1]) {
      const p = new Path2D()
      for (let j = 0; j <= 104 * limit; j++) {
        const u = j / 104,
          [x, y] = road(u),
          w = side * (5 + 144 * u * u)
        p.lineTo(x + w, y)
        if (j % 4 === 0) light(x + w, y, 37 + 80 * u, '#ffae39', 0.34 * opacity, 5 + 31 * u)
      }
      c.save()
      c.globalAlpha = opacity * (side === 0 ? 0.58 : 0.81)
      c.lineWidth = side === 0 ? 3 : 1
      c.strokeStyle = '#fff6a4'
      c.stroke(p)
      c.restore()
    }
    for (const { a, b, h, l, z } of dust) {
      const u = (a + t * 0.154) % 1
      if (u > limit) continue
      const [x, y] = road(u),
        px = x + (h - 0.5) * (14 + 314 * u * u),
        py = y - 8 * l - 44 * sin(t * 3 + 52 * l) ** 2 * u
      const q = opacity * (0.5 + 0.44 * sin(7 * t + 29 * b))
      light(px, py, 8 + 29 * u, '#ffa61a', q * 0.62)
      sparkle(px, py, 1 + 13 * z * u, q, t * 0.25)
    }
  }
  function blaze(t: number, k: number) {
    if (k <= 0) return
    light(270, 550, 630, '#ff380f', 0.83 * k, 700)
    light(270, 480, 400, '#ff9933', k, 524)
    for (const { a, b, h, l, z } of dust) {
      const u = (b + t * 0.56) % 1
      const x = a * 540 + 32 * sin(5 * t + 23 * h + u * 5),
        y = 715 - u * (450 + 460 * z)
      const opacity = k * (1 - u) ** 2
      light(x, y, 12 + 43 * l, '#ff5b19', opacity, 150 + 120 * h)
      light(x, y, 3 + 16 * h, '#ffea74', opacity, 57 + 53 * l)
    }
  }
  const background = back,
    foreground = front
  return (t: number, kind: WhistleKind, upgrade: boolean) => {
    c = background
    c.clearRect(0, 0, 540, 960)
    if (background !== foreground) foreground.clearRect(0, 0, 540, 960)
    const boss = kind === 'boss',
      rare = kind === 'rare'
    const rise = fade(t, 2, 2.65),
      reveal = fade(t, 4.45, 4.97)
    const prism = rare ? fade(t, upgrade ? 2.38 : 2, upgrade ? 2.62 : 2.37) : 0
    const glow = boss ? '#ff7e1c' : rare ? '#ffd870' : '#56f5ee'
    const boom = fade(t, 2.35, 2.49) * fade(t, 2.84, 2.51)
    wash(
      boss ? '#240821' : rare ? '#141038' : '#07253b',
      0.28 + 0.46 * fade(t, 1.27, 2.2) - 0.27 * reveal,
    )
    if (t < 2.3) call(t)
    if (t > 0.85 && t < 2.58) comet(t, glow)
    if (rare) columns(t, prism * (1 - 0.43 * reveal), false)
    if (boss) {
      columns(t, rise * 0.38, true)
      blaze(t, rise * (1 - 0.76 * reveal))
    }
    if (!boss && !rare) trail(t)
    if (rise) {
      rays(t, rise, 576 - 160 * fade(t, 2.5, 3.38))
      light(270, 596, 345, '#ffee9f', rise, 64)
      light(270, 596, 300, glow, rise, 47)
      light(270, 416, 407, glow, rise, 463)
      light(270, 596, 490, '#ffedbb', boom)
      light(270, 596, 390, '#fffacf', boom, 9)
      if (rare || boss) wheel(t, 0.84 * fade(t, 2.83, 3.29) * (1 - 0.54 * reveal))
    }
    if (rare) helix(t, prism * fade(t, 4.5, 4.11))
    c = foreground
    const v = clamp((t - 4.38) / 1.27)
    if (v > 0 && v < 1)
      dust.forEach(({ a, b, h, l, z }, i) => {
        const r = 46 + (1 - (1 - v) ** 3) * (725 * h + 235),
          x = 270 + r * cos(b * turn),
          y = 413 + r * sin(b * turn) + v * v * 270
        if (x < -80 || x > 620) return
        light(x, y, 33, rare ? (spectrum[i % 8] ?? glow) : glow, 1 - v)
        if (boss) {
          c.save()
          c.translate(x, y)
          c.rotate(b * turn)
          light(0, 0, 124 * (1 - v) ** 5 + l * 15, '#fff2a5', 1 - v, 2 + z * 6)
          c.restore()
        }
        sparkle(x, y, 26 * l, 1 - v, v * 8 + a)
      })
    for (const { a, b, h, l, z } of dust) {
      const x = a * 565 + 19 * sin(t + 34 * l) - 10,
        y = ((1 + b - t * 0.12 * l) % 1) * 990,
        alpha = 0.52 + 0.47 * sin(t * 6 + 33 * h)
      if (t > 3 && Math.abs(x - 270) < 149 && y > 207 && y < 561) continue
      light(x, y, 7 + 22 * z, '#ffbd57', alpha * 0.75)
      sparkle(x, y, 1.3 + z ** 6 * 16, alpha, t * 0.21)
    }
    const flash = fade(t, 4.31, 4.45) * fade(t, 4.78, 4.48)
    wash('#fffcd7', 0.34 * boom + 0.88 * flash)
  }
}
