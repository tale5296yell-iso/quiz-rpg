import type { AllyArt } from '../../../game/balance.ts'
import { effectBrush, type Point } from '../isoBrush.ts'
export type Color = string | CanvasGradient
export type ArtName = AllyArt['n']
export type EffectOptions = {
  name: ArtName
  spellBoost?: boolean
  genre?: string
  surprise?: 'double' | 'starUp'
  casterIndex?: number
  cardX?: readonly number[]
  partySize?: number
  recipientIndices?: readonly number[]
}
const pi = Math.PI,
  tau = pi * 2,
  { cos, sin, max } = Math
const plain = new Set<ArtName>([
  '本気',
  '星読み',
  '雪の砦',
  '開く本',
  '直し屋',
  '波の壁',
  '闇隠れ',
  '囲炉裏端',
])
const colors: Partial<Record<ArtName, string>> = {
  '2倍': '#ffb842',
  星上げ: '#ffd06b',
  開く本: '#73ffd6',
  直し屋: '#ffd767',
}
export function allyBrush(g: CanvasRenderingContext2D, options: EffectOptions, t: number) {
  const b = effectBrush(g, t, !plain.has(options.name))
  const {
    s,
    grad,
    arc,
    plus,
    glow,
    star,
    path,
    streak,
    ring,
    shoot,
    glitter,
    polygon,
    paint,
    thread,
    r,
  } = b
  const amp = s(t / 0.17) * (1 - s((t - 0.73) / 0.24))
  const X = options.cardX ?? [84, 235, 386],
    gold = '#ffcf65',
    ice = '#7bfbff',
    pale = '#fff6d5'
  const targets = X.slice(0, options.partySize ?? 3)
  const recipients = options.recipientIndices ?? []
  const source = X[options.casterIndex ?? 1] ?? 235
  const skillX = X[3] ?? 527
  const cl = colors[options.name] ?? gold
  const fire = '#fa732a',
    steel = '#92d8fb',
    ruby = '#ea264f',
    mint = '#52ffc6',
    shadow = '#351829',
    brass = '#b06422',
    pearl = '#ffffec'
  const shine = (top: number, h: number) =>
    grad(top, h, '#ab4a23', '#ffbf41', '#fff9c1', '#d07722', '#fae487', '#934421')
  const P = (a: number, d: number, k = 1): Point => [cos(a) * d, k * sin(a) * d]
  function flash(x: number, y: number, start: number, l: number, col: string, w = 1) {
    const q = (t - start) / l
    if (q < 0 || q >= 1) return
    const a = (1 - q) ** 2
    plus(() => {
      glow(x, y, w * 220, w * 112, col, a * 0.9)
      star(x, y, w * 113, a)
      streak(
        [
          [x - 290, y + 23],
          [x, y],
          [x + 290, y - 23],
        ],
        w * 3,
        col,
        1 - q,
      )
      ring(x, y, w * (23 + 182 * s(q)), w * (13 + 116 * s(q)), col, a, 2.3)
      for (let j = 0; j < 72; j++) {
        const th = r(j) * tau,
          d = 33 + 253 * r(j + 238),
          m = 1 - (1 - q) ** 2
        const point = (u: number): Point => [
          x + d * u * cos(th),
          y + d * u * sin(th) * 0.82 + 90 * u * u,
        ]
        streak(
          arc((z) => point(max(0, m - z * 0.2 * (1 - q))), 5),
          1.5 + 1.9 * r(j - 19),
          j % 3 ? col : pale,
          1 - q,
        )
        glow(...point(m), 6, 6, col, 1 - q)
      }
    })
  }
  function gift(x: number, y: number, z: number, time: number, col: string, bias = 0) {
    plus(() => {
      const point = (f: number): Point => [
        x + (z - x) * f + bias * sin(pi * f),
        y + (544 - y) * f * f + sin(pi * f) * -42,
      ]
      shoot(point, (t - time + 0.19) / 0.19, col, 1.23, 0.39)
      const q = (t - time) / 0.3
      if (q >= 0 && q <= 1) {
        const a = 1 - s(q)
        glow(z, 552, 86, 95, col, 0.51 * a)
        star(z, 550, 28, a)
        ring(z, 552, 42 + 10 * q, 42 + 10 * q, col, a, 3.2)
        for (let i = 0; i < 16; i++) {
          const angle = (i * pi) / 8,
            rad = 39 + 40 * s(q)
          streak(
            arc((f) => [z + cos(angle) * (rad + 15 * f), 552 + sin(angle) * (rad + 15 * f)], 6),
            2,
            ice,
            a,
          )
        }
        glitter(z, 536, 120, 134, 21, col, a, 2)
      }
    })
  }
  function gem(x: number, y: number, d: number, color: string) {
    polygon(
      [
        [x, y - d],
        [x + d * 0.77, y],
        [x, y + d],
        [x - d * 0.77, y],
      ],
      color,
      2,
      pale,
    )
    polygon(
      [
        [x, y - d],
        [x, y],
        [x - d * 0.77, y],
      ],
      '#ffffffac',
    )
    polygon(
      [
        [x, y + d],
        [x, y],
        [x + d * 0.77, y],
      ],
      '#15044888',
    )
  }
  function halo(x: number, y: number, dist: number, col: string, opacity: number, stretch = 1) {
    plus(() =>
      paint(() => {
        g.translate(x, y)
        g.scale(1, stretch)
        g.rotate(t * 1.43)
        g.globalAlpha *= opacity
        glow(0, 0, dist * 1.4, dist * 1.4, col, 0.36)
        for (const side of [0, pi])
          paint(() => {
            g.rotate(side)
            const q = (z: number) => P(0.02 + z * 3.08, dist + 4 * sin(z * 9.4))
            thread(arc(q, 64), col, 0.85, 0.95)
            for (let i = 0; i < 15; i++)
              paint(() => {
                const f = (i + 0.4) / 15,
                  k = 14 + 10 * r(i)
                g.translate(...q(f))
                g.rotate(3.08 * f + 1.62 + (i % 2 ? -0.69 : 0.68))
                if (i % 4 === 1) {
                  star(0, 0, 16, 0.8)
                  return
                }
                g.beginPath()
                g.moveTo(0, 0)
                g.quadraticCurveTo(k * 0.31, -k * 0.45, k, -2)
                g.quadraticCurveTo(k * 0.58, k * 0.38, 0, 0)
                g.fillStyle = i % 2 ? '#f4c668' : '#bd6529'
                g.fill()
                path(
                  [
                    [0, 0],
                    [k * 0.82, -1],
                  ],
                  1.2,
                  '#ffe9b9',
                  0.96,
                )
              })
          })
        thread(
          arc((f) => P(tau * f, dist - 15 + sin(7 * f * pi) * 1.6), 100),
          col,
          0.8,
          0.55,
        )
      }),
    )
  }
  return {
    ...b,
    ...options,
    recipientIndices: recipients,
    X,
    targets,
    source,
    skillX,
    gold,
    ice,
    pale,
    fire,
    steel,
    ruby,
    mint,
    shadow,
    brass,
    pearl,
    shine,
    P,
    flash,
    gift,
    gem,
    halo,
    cl,
    amp,
  }
}
export type AllyBrush = ReturnType<typeof allyBrush>
