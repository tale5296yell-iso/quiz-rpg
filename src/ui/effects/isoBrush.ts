import type { SpellId } from '../../game/types.ts'

export type Point = [number, number]
type Curve = (f: number) => Point
type Color = string | CanvasGradient
export type IsoStage = {
  spell: SpellId
  members: Point[]
  targets: Point[]
  cards: Point[]
  cardW: number
  cardH: number
  enemy: Point
}
const colors: Record<SpellId, string> = {
  iyashi: '#42ffb5',
  miyaburu: '#54ecff',
  mamorinotate: '#56caff',
  futatsukeshi: '#ff8756',
  yobinaoshi: '#faab43',
  betsunomichi: '#61efd5',
  attakasupu: '#ffa23c',
  saabisu: '#ffcf45',
  koutai: '#45eaf3',
  erabiboshi: '#afa5ff',
  mitooshi: '#dc89ff',
  wakeai: '#ff76a7',
  shionoaizu: '#41caff',
}
const pale = '#fff6d5'
const { cos, sin, max, min, PI: pi } = Math
const tau = pi * 2
const clamp = (v: number) => max(0, min(1, v))
const s = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v))
const r = (i: number) => (((sin(892 * i + 31) * 2435) % 1) + 1) % 1
function arc(f: Curve, n = 36) {
  return Array.from({ length: n + 1 }, (_, i) => f(i / n))
}

// 共通の光と筆。実際の札・仲間の位置を幅592の座標に換算して描く。
export function isoBrush(g: CanvasRenderingContext2D, stage: IsoStage, t: number) {
  const u = clamp(t),
    on = s(t / 0.21),
    off = s((t - 0.72) / 0.29),
    amp = on * (1 - off),
    cl = colors[stage.spell]
  return { ...stage, u, on, off, amp, cl, ...effectBrush(g, t) }
}

// 仲間の技では輪郭を二色で重ね、きらめきの先を筆先のように細める。
export function effectBrush(g: CanvasRenderingContext2D, t: number, ink = false) {
  function glow(x: number, y: number, w: number, h: number, col: string, a: number) {
    g.save()
    g.translate(x, y)
    if (ink && w > 105) g.globalAlpha *= 0.88
    g.scale(w, h)
    g.globalAlpha *= clamp(a)
    const d = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    d.addColorStop(0, col)
    d.addColorStop(0.29, `${col}aa`)
    d.addColorStop(0.58, `${col}46`)
    d.addColorStop(1, `${col}00`)
    g.fillStyle = d
    g.fillRect(-1, -1, 2, 2)
    g.restore()
  }
  function path(points: readonly Point[], width: number, col: Color, a: number) {
    g.save()
    g.strokeStyle = col
    g.lineWidth = width
    g.globalAlpha *= clamp(a)
    g.beginPath()
    for (const [x, y] of points) g.lineTo(x, y)
    g.stroke()
    g.restore()
  }
  function streak(points: readonly Point[], w: number, col: string, a: number) {
    g.save()
    g.globalAlpha *= clamp(a)
    g.fillStyle = col
    g.beginPath()
    for (const dir of [1, -1])
      for (let i = 0; i < points.length; i++) {
        const j = dir === 1 ? i : points.length - 1 - i,
          pt = points[j],
          q = points[max(0, j - 1)],
          p = points[min(points.length - 1, j + 1)]
        if (!pt || !p || !q) continue
        const [x, y] = pt
        const t = Math.atan2(p[1] - q[1], p[0] - q[0]) + pi / 2,
          z = w * sin((pi * j) / (points.length - 1)) * dir
        g.lineTo(x + z * cos(t), y + z * sin(t))
      }
    g.fill()
    g.restore()
  }
  function star(x: number, y: number, w: number, a: number) {
    if (ink && w <= 42) {
      paint(() => {
        g.translate(x, y)
        g.rotate(0.14 * sin(5 * t + x))
        g.globalAlpha *= clamp(a)
        glow(0, 0, w * 1.65, w * 1.25, '#ffbb3d', 0.95)
        polygon(
          [
            [0, -w],
            [w * 0.13, -w * 0.16],
            [0.75 * w, 0],
            [w * 0.14, w * 0.13],
            [0, w],
            [-w * 0.14, w * 0.16],
            [-0.76 * w, 0],
            [-w * 0.13, -w * 0.12],
          ],
          '#fff8c5',
          0.68,
          '#f3be64',
          false,
        )
      })
      return
    }
    glow(x, y, w, w, '#ff7921', a)
    glow(x, y, w * 0.42, w * 0.37, '#ffe6ae', a)
    g.save()
    g.translate(x, y)
    g.rotate(-0.23)
    g.globalAlpha *= clamp(a)
    for (let j = 0; j < 2; j++) {
      g.rotate(pi / 2)
      g.fillStyle = '#fffad3'
      g.beginPath()
      g.moveTo(-w, 0)
      g.lineTo(0, -w * 0.065)
      g.lineTo(w, 0)
      g.lineTo(0, w * 0.065)
      g.fill()
    }
    g.restore()
  }
  function paint(fn: () => void) {
    g.save()
    fn()
    g.restore()
  }
  function plus(fn: () => void) {
    paint(() => {
      g.globalCompositeOperation = ink ? 'screen' : 'lighter'
      fn()
    })
  }
  function grad(y: number, h: number, ...cols: string[]) {
    const d = g.createLinearGradient(0, y, 0, y + h)
    for (const [i, c] of cols.entries()) d.addColorStop(i / (cols.length - 1), c)
    return d
  }
  function box(x: number, y: number, w: number, h: number, r: number, c: Color, l = 0, b = '') {
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fillStyle = c
    g.fill()
    if (l) {
      g.lineWidth = l
      g.strokeStyle = b
      g.stroke()
    }
  }
  function polygon(pts: readonly Point[], color: Color, l = 0, b = pale, textured = ink) {
    g.beginPath()
    for (const [x, y] of pts) g.lineTo(x, y)
    g.closePath()
    g.fillStyle = color
    g.fill()
    if (textured && l && pts[0]) {
      const line: Point[] = [pts[0]],
        shade: Point[] = [pts[0]]
      let [x, y] = pts[0]
      for (const [i, [u, v]] of pts.entries()) {
        if (!i) continue
        const m = Math.max(1, Math.round(Math.hypot(u - x, v - y) / 9))
        for (let j = 1; j <= m; j++) {
          const f = j / m,
            h = sin(f * pi),
            z = 1.15 * sin(f * 7 + i * 3.5) * h + 0.26 * sin(i * 0.87)
          const a = x + (u - x) * f + z,
            b = y + (v - y) * f - z * 0.7
          line.push([a, b])
          shade.push([a + 0.9 * h + 1, b + 1 + h * 2])
        }
        x = u
        y = v
      }
      line.push(pts[0])
      shade.push(pts[0])
      path(shade, l * 1.2 + 0.45, '#86372b', 0.42)
      path(line, l * 1.2, b, 1)
    } else if (l) {
      g.strokeStyle = b
      g.lineWidth = l
      g.stroke()
    }
  }
  function disc(x: number, y: number, d: number, col: Color, l = 0, b = pale) {
    g.beginPath()
    g.arc(x, y, d, 0, tau)
    g.fillStyle = col
    g.fill()
    if (l) {
      g.strokeStyle = b
      g.lineWidth = l
      g.stroke()
    }
  }
  function five(x: number, y: number, d: number, col: Color, a = 0) {
    polygon(
      Array.from({ length: 10 }, (_, i) => [
        x + sin((i * pi) / 5 + a) * d * (i % 2 ? 0.47 : 1),
        y - cos((i * pi) / 5 + a) * d * (i % 2 ? 0.47 : 1),
      ]),
      col,
    )
  }
  function ring(x: number, y: number, w: number, h: number, c: string, a: number, l = 1) {
    path(
      arc((f) => [x + w * cos(tau * f), y + h * sin(tau * f)], 100),
      l,
      c,
      a,
    )
  }
  function thread(pts: readonly Point[], color: string, a: number, l = 1) {
    if (ink) {
      path(
        pts.map(([x, y], i) => [x + sin(i * 0.32 + t * 2) * 3.7, y + cos(i * 0.27 + t * 3) * 3.3]),
        l * 0.88,
        '#ffe4a4',
        a * 0.69,
      )
      l *= 1.23
    }
    streak(pts, 9 * l, color, 0.075 * a)
    streak(pts, 4 * l, color, 0.21 * a)
    streak(pts, 1.55 * l, color, 0.64 * a)
    streak(pts, 0.6 * l, '#fff8d9', a * 0.94)
  }
  function shoot(fn: Curve, z: number, col: string, w = 1, trail = 0.34) {
    const a = s(z / 0.12) * (1 - s((z - 1) / trail))
    if (a <= 0) return
    const pts = arc((f) => fn(clamp(z - trail + trail * f)))
    thread(pts, col, a, w)
    const [x, y] = fn(clamp(z))
    glow(x, y, 29 * w, 29 * w, col, a * 0.8)
    star(x, y, 16 * w, a)
    for (let j = 0; j < 20; j++) {
      const [p, q] = fn(clamp(z - r(j) * trail)),
        d = (r(j + 4) - 0.5) * 28 * w
      glow(p + d, q + sin(j) * d, 2.8, 2.8, col, a)
    }
  }
  function glitter(
    x: number,
    y: number,
    w: number,
    h: number,
    count: number,
    col: string,
    a: number,
    k = 1,
  ) {
    for (let i = 0; i < count; i++) {
      const z = (r(i + 18) + t * 0.68 * k) % 1,
        xx = x + w * (r(i + 3) - 0.5) + sin(7 * z + i) * 9,
        yy = y + h * (0.5 - z),
        p = sin(pi * z) * a
      glow(xx, yy, 8, 8, col, p * 0.57)
      if (i % 6 === 1) star(xx, yy, 10, p)
      else glow(xx, yy, 2.4, 3.8, pale, p)
    }
  }
  return {
    g,
    t,
    plus,
    paint,
    grad,
    box,
    polygon,
    disc,
    ring,
    glitter,
    star,
    thread,
    shoot,
    arc,
    path,
    streak,
    glow,
    five,
    s,
    r,
    clamp,
  }
}
export type IsoBrush = ReturnType<typeof isoBrush>
