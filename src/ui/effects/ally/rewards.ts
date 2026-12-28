import { at as pick } from '../../../game/array.ts'
import type { Point } from '../isoBrush.ts'
import type { AllyBrush, Color } from './brush.ts'

const pi = Math.PI,
  tau = pi * 2
const { sin, cos, abs } = Math
export function drawRewards(brush: AllyBrush, k: number) {
  const {
    shine,
    P,
    flash,
    gem,
    halo,
    amp,
    t,
    g,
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
  } = brush
  const outline = '#422036',
    cream = '#fffbda',
    sun = '#ffbf50',
    cyan = '#77faff',
    colors = [sun, cyan, '#92ffac', '#9ecfff'],
    side = [-1, 1]
  const q = (a: number, b: number) => s((t - a) / (b - a))
  const at = (x: number, y: number, a: number, fn: () => void, w = 1, h = w) =>
    paint(() => {
      g.translate(x, y)
      g.rotate(a)
      g.scale(w, h)
      fn()
    })
  const shape = (d: string, c: Color, b = outline, l = 2.5) => {
    const p = new Path2D(d)
    g.fillStyle = c
    g.fill(p)
    if (l) {
      g.lineWidth = l
      g.strokeStyle = b
      g.stroke(p)
    }
  }
  const oval = (x: number, y: number, w: number, h: number, c: Color, b?: string, l = 2) => {
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, tau)
    g.fillStyle = c
    g.fill()
    if (b) {
      g.strokeStyle = b
      g.lineWidth = l
      g.stroke()
    }
  }
  const sky = [
    ['#130e33', '#432860', '#eb7960', '#ffda76'],
    ['#11173d', '#145e8c', '#48d4da', '#fff8b1'],
    ['#073045', '#266964', '#99c76f', '#ffefac'],
    ['#090f34', '#1b2a70', '#745eb0', '#ffc2b5'],
  ]
  function field(k: number, c: string) {
    box(0, 0, 592, 540, 0, grad(0, 540, ...pick(sky, k)))
    plus(() => {
      for (let i = 0; i < 20; i++) {
        const a = (i * tau) / 20 + 0.16 * t
        polygon(
          [
            [296, 300],
            ...[-1, 1].map<Point>((d) => [
              296 + 563 * cos(a + d * 0.052),
              300 + 563 * sin(a + d * 0.052),
            ]),
          ],
          '#fff5c010',
        )
      }
      glow(296, 308, 305, 300, c, 0.7)
      glitter(296, 256, 612, 521, 172, cream, 0.93)
    })
    for (let i = 0; i < 3; i++) {
      const ridge = arc(
        (f) => [
          f * 592,
          430 +
            i * 31 +
            57 * sin(pi * f) +
            11 * sin(19 * f + 2 * i) +
            8 * cos(11 * f + 6 * i) +
            8 * r(Math.round(f * 72) + i),
        ],
        72,
      )
      polygon([[0, 540], ...ridge, [592, 540]], pick(['#18163455', '#0b234180', '#0c1c33'], i))
      path(ridge, 1.7, cream, 0.48)
    }
    halo(296, 306, 185, c, 0.42 + 0.5 * amp)
  }
  function crystal(x: number, y: number, size: number, rot: number, spread = 0) {
    at(
      x,
      y,
      rot,
      () => {
        for (let i = 0; i < 5; i++)
          at(0, 0, (tau * i) / 5, () =>
            at(12 * spread, -(154 + 80 * r(i)) * spread, spread * (r(i) - 0.5) * 5, () => {
              const a: Point = [0, -143],
                b: Point = [41, -56],
                c: Point = [-41, -56],
                o: Point = [0, 0],
                p: Point = [0, -68]
              polygon([a, b, o, c], grad(-143, 144, '#fff6ab', '#ffb220', '#e04917'), 4, '#722534')
              polygon([a, b, p], grad(-143, 90, '#ffb33c', '#f47019'))
              polygon([a, p, c], '#fff2a4')
              polygon([p, c, o], '#eb4b16')
              polygon([p, b, o], '#ffcf45')
              path([a, c, o, b, a, p, c], 2.5, cream, 0.88)
              path([p, b], 2.5, cream, 0.8)
              polygon(
                [
                  [0, -125],
                  [6, -68],
                  [0, -39],
                  [-6, -68],
                ],
                '#fffad0aa',
              )
              star(0, -141, 17, 0.75)
            }),
          )
        if (spread === 0) {
          disc(0, 0, 26, shine(-28, 54), 2, outline)
          gem(0, 0, 20, '#fb3455')
          star(-9, -9, 17, 0.95)
        }
      },
      size,
    )
  }
  function mosaic() {
    const f = q(0.09, 0.415)
    plus(() => {
      glow(296, 305, 215, 215, sun, 0.77)
      for (let i = 0; i < 5; i++)
        shoot(
          (u) => [
            296 + sin((i * tau) / 5 + 1 - u) * (302 - 210 * u),
            304 - cos((i * tau) / 5 + 1 - u) * (302 - 210 * u),
          ],
          (t - 0.06) / 0.37,
          sun,
          1.6,
          0.53,
        )
    })
    crystal(
      296,
      306 + 6 * sin(9 * t),
      1.17 + 0.08 * sin(pi * q(0.4, 0.57)),
      -0.09 + 0.2 * f - 0.11 * q(0.43, 0.82),
      1 - f,
    )
    flash(296, 307, 0.417, 0.25, sun)
  }
  function pearl(x: number, y: number, d: number) {
    at(
      x,
      y,
      0,
      () => {
        const gl = g.createRadialGradient(-0.29, -0.45, 0.07, 0, 0, 1)
        ;['#ffffff', '#fffcde', '#b6fff5', '#93b6f8', '#d497e7', '#ffe4d6'].forEach((c, i) => {
          gl.addColorStop(i / 5, c)
        })
        disc(0, 0, 1, gl, 0.036, cream)
        oval(-0.41, -0.43, 0.22, 0.16, '#fff')
        disc(-0.67, -0.12, 0.064, '#fff')
        streak(
          arc((u) => P(0.52 + u * 1.94, 0.81)),
          0.048,
          '#fff3d6',
          0.82,
        )
      },
      d,
    )
  }
  function shell() {
    const f = q(0.12, 0.409),
      b = sin(pi * q(0.38, 0.68)),
      y = 373 - 90 * f - 14 * b
    const rainbow = ['#ff8baf', '#ffba80', '#ffef94', '#72ffcb', '#6cecff', '#aeafff', '#ff90e7']
    plus(() => {
      for (let i = -3; i <= 3; i++)
        at(296, 331, i * 0.31 * f, () => {
          g.globalAlpha *= f
          polygon(
            [
              [0, 0],
              [-43, -277],
              [43, -277],
            ],
            grad(-277, 266, `${pick(rainbow, i + 3)}00`, `${pick(rainbow, i + 3)}c2`, cream),
          )
          thread(
            arc((z) => [0, -z * 245]),
            pick(rainbow, i + 3),
            0.8,
            1.8,
          )
        })
    })
    at(
      296,
      371,
      0,
      () => {
        for (let i = -4; i <= 4; i++)
          at(
            0,
            0,
            i * 0.326,
            () => {
              shape(
                'M0 12 C-9 -61 -78 -222 0 -220 C78 -222 9 -61 0 12Z',
                grad(-220, 232, '#ffe8ab', '#fe91ab', '#9570ce', '#47387c'),
                '#763a79',
                2,
              )
              shape(
                'M0 -5 Q-41 -212 0 -209 Q46 -202 0 -5',
                grad(-207, 198, '#fcf9de', '#ffc8df', '#a052a4', '#593f9a'),
                '#ffedbf',
                2,
              )
              streak(
                [
                  [0, -13],
                  [-13, -158],
                  [0, -208],
                ],
                6,
                '#fff7ce',
                0.58,
              )
              pearl(0, -184, 7)
            },
            1,
            1 - 0.022 * i * i,
          )
      },
      1,
      0.14 + 0.84 * f,
    )
    oval(296, 374, 170, 43, '#b17aba', outline, 4)
    oval(296, 372, 157, 37, grad(335, 74, '#432960', '#8a64bd', '#f9a7c5'), cream)
    plus(() => glow(296, y, 150, 150, cyan, 0.85))
    pearl(296, y, 6 + 68 * f)
    at(296, 375, 0, () => {
      shape(
        'M-176 -3 Q0 74 176 -3 Q129 89 0 94 Q-126 95 -176 -3',
        grad(0, 95, '#fff2c5', '#ffc0b9', '#d775a5', '#66357c'),
      )
      for (let i = -4; i <= 4; i++)
        at(i * 36, 34 - 1.76 * i * i, i * -0.38, () => {
          shape(
            'M-20 -2 Q-18 48 0 55 Q18 44 20 -2 Q0 4 -20 -2',
            grad(0, 54, '#fff4df', '#ffa6b9', '#a954a1'),
            '#9b517f',
            1.8,
          )
          path(
            [
              [0, 5],
              [0, 38],
            ],
            2,
            cream,
            0.6,
          )
        })
      for (let i = -9; i <= 9; i++) pearl(i * 18, 37 - 0.39 * i * i, 8)
    })
    plus(() => {
      star(265, y - 35, 35, f)
      glitter(296, 298, 380, 290, 48, cyan, f)
    })
    flash(296, y, 0.402, 0.19, '#fff5fb', 0.68)
  }
  function leaf() {
    shape(
      'M0 0 Q-72 -67 0 -175 Q78 -85 0 0',
      grad(-175, 175, '#ffec75', '#89cf43', '#188268', '#13465d'),
      '#173d42',
      3,
    )
    for (let i = 0; i < 6; i++)
      for (const d of side)
        streak(
          [
            [0, -20 - i * 19],
            [19 * d, -48 - i * 17],
            [d * (32 - i * 3), -63 - i * 17],
          ],
          2,
          '#d1ff86',
          0.8,
        )
    path(
      [
        [0, 1],
        [0, -162],
      ],
      2.8,
      '#ffef91',
      1,
    )
  }
  function quill(x: number, y: number, a: number, z: number) {
    at(
      x,
      y,
      a,
      () => {
        shape(
          'M-10 75 Q-51 49 -52 -10 L-36 9 Q-54 -17 -44 -55 L-34 -35 Q-35 -77 6 -119 Q32 -88 44 -47 L29 -32 L47 -40 Q47 8 31 25 L45 19 Q30 68 -10 75Z',
          grad(-115, 188, '#fc5b72', '#ffad3f', '#fff2a9', '#fffcec'),
          '#83432e',
          3,
        )
        shape(
          'M-10 75 Q-51 49 -52 -10 L-36 9 Q-54 -17 -44 -55 L-34 -35 Q-35 -77 6 -119 Q-8 -67 -10 75Z',
          '#fffacb99',
          cream,
          1,
        )
        for (let i = 0; i < 9; i++)
          for (const d of side)
            streak(
              [
                [-7, 65 - 15 * i],
                [d * 20, 39 - 15 * i],
                [d * (24 + 12 * sin(i * 0.5)), 20 - 14 * i],
              ],
              1.8,
              cream,
              0.75,
            )
        for (const l of [9, 5])
          path(
            arc((f) => [-31 + 37 * f + 8 * sin(pi * f), 118 - 227 * f]),
            l,
            l === 9 ? '#e7923f' : cream,
            1,
          )
        star(6, -117, 20, 0.9)
      },
      z,
    )
  }
  function nest() {
    const f = q(0.06, 0.35),
      h = q(0.14, 0.5),
      p = q(0.54, 0.74)
    for (let i = -2; i <= 2; i++) at(296, 426, 0.69 * i * f, leaf, 0.98, 0.98 - 0.05 * i * i)
    oval(296, 399, 131, 41, '#59362e', '#ebbc5a', 5)
    for (let i = 0; i < 13; i++)
      ring(
        296 + 10 * sin(3 * i),
        404 + i * 2,
        124 + 10 * cos(6 * i),
        40 + 4 * sin(i),
        pick(['#e1a049', '#803628', '#faaa51', '#af5836'], i % 4),
        1,
        5,
      )
    for (const j of side)
      for (let i = 0; i < 3; i++)
        at(296, 453, j * (1.32 - 0.27 * i), leaf, j * 0.64, 1.06 - 0.23 * i)
    plus(() => {
      for (let i = 0; i < 4; i++)
        shoot(
          (z) => [296 + 222 * sin(9 * z + i * 0.22), 431 - z * 247 + 19 * sin(z * 6)],
          (t - 0.047 * i) / 0.53,
          '#abffbb',
          1.28,
          0.51,
        )
    })
    const x = 296 - 87 * sin(h * tau) - 172 * p + 81 * sin(pi * p),
      y = 365 - 112 * h + 332 * p
    paint(() => {
      g.globalAlpha *= 1 - q(0.712, 0.77)
      glow(x, y, 98, 114, sun, 0.72)
      quill(x, y, 0.45 * sin(7 * h) + 0.27 + 1.73 * p, 0.5 + 0.64 * h - 0.87 * p)
    })
    plus(() => {
      for (let i = 0; i < 14; i++)
        shoot(
          (u) => [120 + 70 * cos((i * tau) / 14) * u, 585 + 65 * sin((i * tau) / 14) * u],
          (t - 0.72) / 0.113,
          '#bbffaa',
          0.7,
        )
    })
  }
  function comet() {
    const h = clamp((t - 0.03) / 0.58),
      a = 1 - q(0.53, 0.685)
    const pos = (z: number): Point => [670 - 655 * z, 110 + 310 * z - 31 * sin(7 * z)]
    paint(() => {
      g.globalAlpha *= a
      const [x, y] = pos(h)
      plus(() => {
        for (let i = -5; i <= 5; i++) {
          const pts = arc((u) => {
            const [p, b] = pos(h - u * 0.82)
            return [p, b + (i * 15 + 8 * sin(i + t * 22 + u * tau)) * u]
          })
          const col = pick(['#fcec9c', '#8cecff', '#ac86ff', '#ff8af9'], abs(i) % 4)
          streak(pts, 15, col, 0.37)
          thread(pts, col, 0.91, 1.48)
          for (let j = 1; j < 24; j += 4) star(...pick(pts, j), 5 + r(i * 33 + j) * 15, 0.72)
        }
        glow(x, y, 175, 175, sun, 0.93)
      })
      crystal(x, y, 0.77 + 0.15 * sin(pi * h), -3 * h)
    })
    flash(36, 395, 0.573, 0.2, cyan, 0.74)
    plus(() => {
      for (let i = 0; i < 25; i++) {
        const x = 36 + r(i) * 540
        shoot(
          (z) => [x + 115 * (1 - z), 138 + 364 * z],
          (t - 0.43 - r(i + 1) * 0.22) / 0.32,
          i % 3 ? cyan : sun,
          0.5 + r(i - 8),
          0.42,
        )
      }
    })
  }
  const ax = [120, 296, 472]
  function deliver(k: number, c: string) {
    if (!k) {
      for (let i = 0; i < 5; i++) {
        const h = (t - 0.42 - i * 0.039) / 0.296
        const point = (u: number): Point => [296 - 206 * u - 128 * sin(pi * u), 306 + 496 * u * u]
        plus(() => shoot(point, h, sun, 1.13, 0.35))
        if (h > 0 && h < 1) crystal(...point(h), 0.14, 4 * h)
      }
    } else if (k !== 2) {
      const list = k === 1 ? [0, 1, 2, 3, 4] : [3, 4]
      for (const i of list) {
        const x = i < 3 ? pick(ax, i) : 174 + 206 * (i - 3),
          y = i < 3 ? 560 : 782
        const pt = (z: number): Point =>
          k === 1
            ? [
                296 + (x - 296) * z + (i < 3 ? (i - 1) * 74 : (i - 3.5) * 420) * sin(pi * z),
                301 + (y - 301) * z * z,
              ]
            : [
                47 + (x - 47) * z + (i === 3 ? -102 : 302) * sin(pi * z),
                380 + (y - 380) * z * z * z,
              ]
        const h = (t - (k === 1 ? 0.429 : 0.553)) / (i < 3 ? 0.24 : k === 1 ? 0.34 : 0.25)
        plus(() => shoot(pt, h, c, 1.4, 0.53))
        for (let j = 0; j < 7; j++) {
          const p = h - j * 0.066
          if (p > 0 && p < 1) {
            const pos = pt(p)
            if (k === 1) pearl(...pos, 13 - j * 1.4)
            else five(...pos, 18 - j * 1.6, cream, p * 3)
          }
        }
      }
    }
  }

  const c = pick(colors, k)
  field(k, c)
  pick([mosaic, shell, nest, comet], k)()
  deliver(k, c)
}
