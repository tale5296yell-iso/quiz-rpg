import { at as pick } from '../../../game/array.ts'
import type { Point } from '../isoBrush.ts'
import type { AllyBrush, Color } from './brush.ts'

const pi = Math.PI,
  tau = pi * 2
const { sin, cos, max, abs } = Math
export function drawGenre(
  brush: AllyBrush,
  skill: '得意呼び' | '満ち潮' | '道しるべ' | '小さな扉' | 'びっくり箱',
) {
  const {
    source,
    pale,
    steel,
    ruby,
    brass,
    pearl,
    shine,
    P,
    flash,
    gift,
    gem,
    amp,
    t,
    g,
    genre,
    surprise,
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
  const C = '#442032',
    G = '#ffc04c',
    L = '#fff3b0',
    H = '#f36243',
    W = '#6eeaff',
    D = [-1, 1],
    M = '#64ffd8'
  const q = (a: number, b: number) => s((t - a) / (b - a)),
    live = () => q(0.09, 0.24) * (1 - q(0.64, 0.81))
  function at(x: number, y: number, angle: number, z: number, fn: () => void, w = z, opacity = 1) {
    paint(() => {
      g.globalAlpha *= clamp(opacity)
      g.translate(x, y)
      g.rotate(angle)
      g.scale(z, w)
      fn()
    })
  }
  function shape(str: string, c: Color, b = C, l = 3) {
    const p = new Path2D(str)
    g.fillStyle = c
    g.fill(p)
    if (l) {
      g.strokeStyle = b
      g.lineWidth = l
      g.stroke(p)
    }
  }
  function oval(x: number, y: number, w: number, h: number, c: Color, b = C, l = 2) {
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, tau)
    g.fillStyle = c
    g.fill()
    g.strokeStyle = b
    g.lineWidth = l
    g.stroke()
  }
  function start(col: string) {
    plus(() => {
      shoot(
        (z) => [source + (296 - source) * z - 88 * sin(pi * z), 551 - 259 * z],
        t / 0.22,
        col,
        1.4,
      )
      glow(296, 291, 290, 250, col, live() * 0.64)
      glitter(296, 285, 495, 367, 96, col, amp, 1.8)
    })
  }
  function sparkle(x: number, y: number, w = 1, a = 1) {
    plus(() => star(x, y, 25 * w, a))
  }

  function out(from: Point, col: string) {
    gift(pick(from, 0), pick(from, 1), 351, 0.83, col, 85)
  }
  function label(text: string, x: number, y: number, size = 24, col = pale, weight = 700) {
    paint(() => {
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.font = `${weight} ${size}px sans-serif`
      g.fillStyle = col
      g.shadowColor = '#07080c'
      g.shadowBlur = 4
      g.shadowOffsetY = 2
      g.fillText(text, x, y, size > 27 ? 135 : 60)
    })
  }
  function paletteIcon() {
    shape(
      'M-32 35C-84 5-46-51 5-46C56-44 65-10 44 2C31 8 9-2 10 11C10 27 29 31 17 41Q-1 51-32 35',
      grad(-46, 93, '#fff8e3', '#f4ca80', '#ac592e'),
      C,
      3,
    )
    for (let j = 0; j < 5; j++) {
      const a = 2.63 + j * 0.72,
        x = 37 * cos(a),
        y = 30 * sin(a)
      disc(x, y, 9, pick([H, '#ffb715', '#57c687', '#388bea', '#ce47ac'], j), 1.6, C)
      disc(x - 2, y - 3, 3, '#fffecc')
    }
    oval(-9, 18, 8, 10, '#3b122d', L, 2)
    at(29, 4, 0.58, 1, () => {
      shape('M-6 -17L-2 66Q0 75 3 64L6 -17Z', shine(-16, 82))
      shape('M-6-12Q-19-24 1-63Q2-45 11-36Q17-21 6-12Z', grad(-54, 43, ruby, '#da2258', '#fff7cc'))
      box(-7, -17, 14, 16, 3, shine(-17, 16), 1, C)
    })
  }
  function ticket() {
    const col = '#893b96'
    box(-83, -117, 166, 234, 15, shine(-117, 234), 4, C)
    box(-76, -110, 152, 220, 13, grad(-110, 220, col, '#142547', col), 2, L)
    box(-70, -104, 140, 208, 10, '#0000', 1.4, G)
    for (const d of D)
      for (const k of D)
        at(
          d * 64,
          k * 98,
          0,
          d,
          () => {
            shape('M-29 0Q0 -3 0 -31Q-12-11-29 0', G, L, 1)
            gem(-9, -9, 6, H)
          },
          k,
        )
    for (let i = 0; i < 24; i++)
      at(0, -14, (i * pi) / 12, 1, () =>
        polygon(
          [
            [0, -84],
            [-9, -41],
            [10, -41],
          ],
          '#ffe8a11c',
        ),
      )
    disc(0, -14, 57, '#291938', 3, G)
    if (genre === '芸術') at(0, -13, 0, 0.88, paletteIcon)
    else {
      five(0, -14, 46, shine(-60, 92))
      sparkle(-12, -38, 0.55)
    }
    label(genre ?? '★', 0, 71, 31, L, 800)
  }
  function horn() {
    const bronze = '#5c2419',
      light = '#fff3b9',
      gleam = '#ffffe4'
    const metal = (y: number, h: number) =>
      grad(
        y,
        h,
        '#593127',
        '#ffc358',
        '#fff8cd',
        '#f7b944',
        '#bc5521',
        '#712521',
        '#fc9533',
        '#ffe887',
        '#7f3323',
      )
    const tube = (p: string, w: number) => {
      for (const [k, c] of [
        [1.13, C],
        [1, bronze],
        [0.9, '#c36725'],
        [0.68, '#ffbb3c'],
        [0.43, '#ffe88d'],
        [0.13, gleam],
      ] as const) {
        g.strokeStyle = c
        g.lineWidth = k * w
        g.stroke(new Path2D(p))
        g.translate(0, -0.55)
      }
    }
    paint(() => tube('M-115 29 C-68 22 -96 122 -18 110 C39 102 61 72 84 -13', 16))
    paint(() => tube('M-89 26 C-57 41 -85 99 -22 87 Q24 82 41 13', 11))
    at(-21, 58, -0.15, 1, () => {
      const wave = sin(13 * t) * 4
      shape(
        'M-41-30Q-2-21 33-44L43 69 0 54 -39 82Z',
        grad(-38, 120, '#591222', '#b71f34', '#862036', '#c12c30'),
        G,
        4,
      )
      const silk = g.createLinearGradient(-40, 0, 40, 0)
      ;['#591230', '#ca233e', '#e43b30', '#b81635', '#720d29', '#b5182b', '#e34332'].forEach(
        (a, j) => {
          silk.addColorStop(j / 6, a)
        },
      )
      shape('M-37-22 Q-4-16 30-35L39 64 0 49 -36 76Z', silk, L, 1.4)
      for (let j = 0; j < 26; j++)
        path(
          [
            [-34, -14 + j * 3.36],
            [0, -18 + j * 2.5],
            [34, -25 + j * 3.25],
          ],
          0.75,
          j % 2 ? '#ffa668' : '#5d0d26',
          0.23,
        )
      for (let j = 0; j < 15; j++) {
        const p = -37 + j * 5.45,
          h = 53 + abs(p) * 0.64 - p * 0.18
        path(
          [
            [p, h - 1],
            [p + wave, h + 7 + r(j) * 5],
          ],
          2.9,
          bronze,
          0.95,
        )
        path(
          [
            [p - 1, h - 1],
            [p + wave - 1, h + 6 + r(j) * 5],
          ],
          1.6,
          L,
          0.92,
        )
      }
      five(0, 12, 30, bronze, 0.05)
      five(0, 12, 27, shine(-11, 47), 0.05)
      five(0, 12, 20, L, 0.05)
      gem(0, 12, 10, ruby)
      for (const d of D) {
        path(
          [
            [d * 24, 43],
            [d * 11, 39],
            [0, 42],
          ],
          1.4,
          G,
          0.93,
        )
        disc(d * 26, 42, 2, L)
      }
    })
    at(-129, 23, -0.22, 1, () => {
      box(-53, -7, 87, 15, 6, metal(-7, 15), 2, C)
      box(-58, -13, 11, 27, 4, metal(-13, 27), 2, C)
      shape('M-44 -10 L-28 -7 L-28 7 L-44 10 Z', metal(-10, 20), bronze, 1.6)
    })
    const p = (z: number, h: number): Point => [
      -111 + 254 * z,
      19 - 32 * z - 39 * z * z + h * (12 + 12 * z + 57 * z ** 5),
    ]
    function band(a: number, b: number, col: Color) {
      polygon([...arc((f) => p(f, a), 64), ...arc((f) => p(1 - f, b), 64)], col)
    }
    band(-1.05, 1.05, bronze)
    const stops: [number, string][] = [
      [-1, '#ffc456'],
      [-0.92, '#cc6623'],
      [-0.83, '#ffcd53'],
      [-0.72, '#fff6bd'],
      [-0.54, '#ffe988'],
      [-0.34, '#fdb342'],
      [-0.12, '#ec8830'],
      [0.09, '#be5620'],
      [0.23, '#913423'],
      [0.3, '#772422'],
      [0.37, '#ae4020'],
      [0.57, '#d87b29'],
      [0.76, '#ffb333'],
      [0.91, '#ffdc75'],
      [1, '#722523'],
    ]
    for (let i = 0; i < stops.length - 1; i++)
      band(pick(stops, i)[0], pick(stops, i + 1)[0] + 0.015, pick(stops, i)[1])
    for (const h of [-1, 1])
      path(
        arc((f) => p(f, h), 66),
        2.6,
        C,
        1,
      )
    for (const h of [-0.77, -0.31, 0.42, 0.81])
      streak(
        arc((f) => p(f, h + 0.018 * sin(19 * f + 8 * t)), 72),
        1.3,
        L,
        0.84,
      )
    for (let i = 0; i < 72; i++) {
      const start = r(i) * 0.94
      path(
        arc((f) => p(start + 0.045 * f, 1.88 * r(i + 2) - 0.94), 6),
        0.9,
        i % 2 ? light : bronze,
        0.3,
      )
    }
    for (const [z, w] of [
      [0.025, 9],
      [0.092, 14],
      [0.28, 8],
      [0.33, 6],
      [0.52, 18],
      [0.59, 7],
      [0.81, 7],
      [0.9, 12],
    ] as const) {
      const [x, y] = p(z, 0),
        d = p(z, 1)[1] - y + 5
      at(x, y, -0.16 - 0.29 * z, 1, () => {
        box(-w * 0.5, -d, w, d * 2, 4, metal(-d, d * 2), 2.3, bronze)
        path(
          [
            [-w * 0.42, -d + 4],
            [-w * 0.42, d - 4],
          ],
          1.3,
          L,
          0.89,
        )
        if (w >= 12) {
          disc(0, -2, 10, shine(-11, 18), 1, bronze)
          gem(0, -2, 8, ruby)
          sparkle(-3, -5, 0.34, 0.85)
        }
      })
    }
    for (let i = 0; i < 5; i++) {
      const z = 0.63 + i * 0.032
      path(
        arc((f) => p(z + 0.019 * sin(pi * f), -0.74 + f * 1.43), 28),
        1.25,
        bronze,
        0.88,
      )
      for (const d of D)
        path(
          arc((f) => p(z + 0.011 * sin(tau * f), d * (0.48 * f + 0.13)), 16),
          1.16,
          L,
          0.88,
        )
    }
    for (let i = 0; i < 6; i++) {
      const z = 0.37 + i * 0.025
      disc(...p(z, 0.34), 2.4, bronze)
      disc(...p(z, 0.3), 1.35, L)
    }
    at(142, -53, -0.52, 1, () => {
      oval(-3, 1, 47, 91, metal(-91, 182), C, 3.6)
      oval(0, 0, 44, 89, shine(-86, 175), L, 2)
      oval(1, 0, 40, 82, bronze, C, 1.8)
      for (let j = 0; j < 85; j++) {
        const a = (tau * j) / 85,
          li = 0.5 + 0.34 * cos(a + 3.3) + 0.16 * sin(a * 4.0 + 1.3 + t * 6)
        const end = (b: number): Point => [1 + 39 * cos(b), 81 * sin(b)]
        const fill = g.createLinearGradient(-22, 5, ...end(a))
        fill.addColorStop(0, '#36101a')
        fill.addColorStop(0.39, '#702318')
        fill.addColorStop(0.83, `hsl(${19 + li * 18} 89% ${31 + li * 37}%)`)
        fill.addColorStop(1, '#f8b448')
        polygon([[-22, 5], end(a), end(a + 0.094)], fill)
      }
      const hollow = g.createRadialGradient(-21, 7, 1, -15, 7, 43)
      hollow.addColorStop(0, '#2e0d1e')
      hollow.addColorStop(0.43, '#5c1821cc')
      hollow.addColorStop(1, '#6a291000')
      oval(-11, 6, 29, 58, hollow, '#0000', 0)
      for (const d of D)
        streak(
          arc((f) => [1 + 42 * cos(pi * f * d), 86 * sin(pi * f * d)]),
          2,
          gleam,
          0.91,
        )
      oval(1, 0, 38, 80, '#0000', light, 1.2)
      sparkle(-27, -73, 0.86, 0.97)
      glow(4, 0, 46, 61, G, 0.2)
      sparkle(13, 5, 1.2, 0.62 + 0.3 * sin(26 * t))
    })
    sparkle(...p(q(0.19, 0.56), -0.62), 0.82, 0.87)
  }
  function trumpet() {
    start(G)
    const z = q(0.1, 0.34),
      m = q(0.43, 0.64)
    at(
      261 - 52 * m,
      286 + 49 * m,
      -0.18 + 0.54 * (1 - z),
      1.05 * z - 0.38 * m,
      horn,
      1.05 * z - 0.38 * m,
      live(),
    )
    plus(() => {
      for (let i = 0; i < 4; i++) {
        const h = (t - 0.27 - i * 0.052) / 0.32
        if (h >= 0 && h < 1) {
          thread(
            arc((f) => [366 + 175 * h + 55 * sin(f * pi), 251 - 63 * h - 144 * f]),
            G,
            sin(h * pi),
            1.8,
          )
          star(429 + 81 * h, 185 - 65 * h, 16, sin(pi * h))
        }
      }
    })
    at(391, 239, 0.15, 0.93 * m, () => ticket(), 0.93 * m, 1 - q(0.66, 0.8))
    flash(374, 217, 0.44, 0.22, G, 0.72)
    out([396, 242], G)
  }
  function shell(open: number) {
    for (let i = -6; i <= 6; i++)
      at(
        0,
        15,
        i * 0.187,
        1,
        () => {
          const h = 168 - abs(i) * 5
          shape(
            `M0 1 Q-53 -${h} 0 -${h} Q53 -${h} 0 1Z`,
            grad(-h, h, '#fffbd9', '#feb8a1', '#e48995', '#874269'),
            C,
            1.8,
          )
          path(
            [
              [1, -12],
              [1, -h + 8],
            ],
            2,
            L,
            0.66,
          )
        },
        open,
      )
    oval(0, 28, 138, 33, grad(-5, 63, '#61378f', '#bd5296', '#ffecc9'), G, 4)
    shape(
      'M-139 27Q0 87 139 27Q100 126 0 124Q-98 124 -139 27Z',
      grad(20, 120, '#fff8c0', '#ee997a', '#803a7c'),
      C,
      3,
    )
    for (let i = -5; i <= 5; i++)
      path(
        [
          [i * 23, 58 - i * i * 0.7],
          [i * 15, 123 - i * i * 0.92],
        ],
        3,
        L,
        0.73,
      )
  }
  function tide() {
    start(W)
    const z = q(0.11, 0.4),
      o = q(0.21, 0.49)
    at(296, 310 + 110 * (1 - z), 0, z, () => shell(o), z, live())
    for (let k = 0; k < 3; k++)
      paint(() => {
        const top = arc(
          (f) => [
            592 * f,
            492 -
              (67 + k * 24) * live() +
              32 * sin(t * 14 + f * tau + k) +
              13 * sin(t * 18 + f * 19.6) -
              119 * abs(2 * f - 1) ** 3,
          ],
          119,
        )
        g.globalAlpha *= live() * (0.76 - k * 0.15)
        polygon([...top, [592, 501], [0, 501]], grad(316, 182, '#b6ffff', '#1d9bb7', '#093178'))
        thread(top, W, 0.92, 2)
        for (let j = 0; j < 55; j++) {
          const [x, y] = pick(top, Math.floor(r(j + k) * 116)),
            sz = 1 + r(j + 44) * 4
          disc(x, y - 64 * ((r(j + 8) + t * 2) % 1) ** 2, sz, '#dcffffa8')
        }
      })
    at(
      296,
      323 - 91 * o,
      0,
      o,
      () => {
        const g1 = g.createRadialGradient(-26, -35, 6, 5, 2, 84)
        ;['#ffffff', '#ffefb8', '#a1fff9', '#6f8bd8', '#ffdbef'].forEach((c, i) => {
          g1.addColorStop(i / 4, c)
        })
        disc(0, 0, 79, g1, 3, L)
        five(0, 0, 46, shine(-47, 89), 0.09)
        sparkle(-34, -36, 1.2)
      },
      o,
      live(),
    )
    flash(296, 239, 0.36, 0.23, W, 0.92)
    out([296, 235], W)
  }
  function compass() {
    start(M)
    const z = q(0.09, 0.38),
      stop = q(0.15, 0.56),
      p = t - 0.55
    at(
      296,
      294,
      0,
      z,
      () => {
        const rot = -1.8 + z * 1.8
        at(0, 0, rot, 1, () => {
          disc(0, -164, 30, shine(-191, 55), 3, C)
          disc(0, -164, 18, '#222538', 3, C)
          for (const [r1, color] of [
            [167, shine(-170, 335)],
            [156, C],
            [151, shine(-146, 299)],
            [138, '#123643'],
            [104, grad(-90, 198, '#296b62', '#0c1e38')],
          ] as const)
            disc(0, 0, r1, color, 2, L)
          for (let j = 0; j < 72; j++)
            at(0, 0, (tau * j) / 72, 1, () => {
              path(
                [
                  [0, -134],
                  [0, j % 3 ? -125 : -118],
                ],
                j % 3 ? 1.1 : 3,
                L,
                0.94,
              )
              if (j % 9 === 0) {
                polygon(
                  [
                    [0, -99],
                    [15, -16],
                    [0, 0],
                    [-15, -16],
                  ],
                  shine(-96, 93),
                  2,
                  C,
                )
                if (j % 18 === 0) label('NESW'.charAt(j / 18), 0, -118, 23, L, 800)
              }
            })
        })
        at(
          0,
          0,
          -2 * tau * (1 - stop) + 0.96 + (p > 0 ? 0.36 * sin(p * 67) * Math.exp(-18 * p) : 0),
          1,
          () => {
            for (const j of D)
              at(0, 0, j === 1 ? 0 : pi, 1, () => {
                polygon(
                  [
                    [0, -141],
                    [27, 0],
                    [-27, 0],
                  ],
                  j === 1 ? ruby : steel,
                  3,
                  C,
                )
                polygon(
                  [
                    [0, -141],
                    [0, 0],
                    [-27, 0],
                  ],
                  j === 1 ? '#ffad6d' : '#f0fdff',
                  1.6,
                  L,
                )
              })
            disc(0, 0, 29, shine(-28, 56), 3, C)
            gem(0, 0, 20, M)
          },
        )
        sparkle(117, -82, 0.95, stop)
      },
      z,
      live(),
    )
    flash(402, 220, 0.52, 0.18, M, 0.61)
    out([397, 231], M)
  }
  function door() {
    start(G)
    const rise = q(0.08, 0.29),
      opening = q(0.32, 0.59)
    at(
      296,
      291,
      0,
      rise,
      () => {
        const arch = 'M-125 155V-45 A125 125 0 0 1 125 -45 V155Z'
        shape(arch, grad(-164, 315, '#f38161', '#fffab5', '#ffefd8', '#fffbc7'), G, 17)
        for (let i = 0; i < 30; i++) {
          const a = (tau * i) / 30
          polygon([[0, 0], P(a, 137), P(a + 0.13, 134)], i % 2 ? '#ffdf623a' : '#e2762422')
        }
        for (const j of D)
          at(
            123 * j,
            0,
            0,
            -j * (1 - opening * 0.83),
            () => {
              shape(
                'M0 152 V-42 Q4 -157 120 -166 V152Z',
                grad(-165, 320, '#5d2534', '#a74c2a', '#692839'),
                G,
                5,
              )
              paint(() => {
                g.clip(new Path2D('M0 152 V-42 Q4 -157 120 -166 V152Z'))
                for (let a = 0; a < 85; a++) {
                  const x = 118 * r(a),
                    y0 = 102 * r(a + 128) - 178
                  path(
                    arc((f) => [x + 1.15 * sin(f * 31 + a) + sin(f * 6 + a) * 3, y0 + 330 * f]),
                    0.6 + r(a + 4),
                    a % 2 ? '#ffc880' : '#451429',
                    0.28,
                  )
                }
                for (let a = 0; a < 4; a++) {
                  const x = 18 + 24 * a,
                    y = 12 + sin(77 * a) * 65
                  for (let l = 0; l < 3; l++) ring(x, y, 2 + l * 2, 7 + l * 7, brass, 0.94, 0.9)
                }
              })
              for (let k = 1; k < 5; k++)
                path(
                  [
                    [k * 24, -52 - 42 * Math.sqrt(k)],
                    [k * 24, 147],
                  ],
                  3,
                  C,
                  0.71,
                )
              for (const k of [-59, 103]) {
                box(0, k, 83, 21, 9, shine(k, 20), 2, C)
                for (const x of [12, 39, 68]) {
                  disc(x, k + 10, 5, C)
                  disc(x - 1, k + 9, 3, G)
                }
              }
              disc(97, 20, 18, shine(4, 36), 2, C)
              disc(97, 20, 14, C)
              gem(97, 20, 12, ruby)
              sparkle(94, 14, 0.4)
              for (const h of [-92, 65]) {
                shape(
                  `M38 ${h}q15 -4 23 -20 q8 16 23 20q-15 5 -23 20q-8 -15 -23 -20Z`,
                  shine(h - 19, 36),
                  C,
                  2,
                )
                gem(61, h, 10, M)
              }
            },
            1,
          )
        for (const j of D)
          at(
            0,
            0,
            0,
            j,
            () => {
              box(123, -42, 23, 208, 5, shine(-36, 196), 3, C)
              for (let k = 0; k < 9; k++)
                at(0, -40, k * 0.182, 1, () => box(-13, -148, 26, 28, 6, shine(-147, 26), 2, C))
            },
            1,
          )
        at(
          0,
          7,
          pi * 0.49 * q(0.18, 0.4),
          1,
          () => {
            disc(0, 0, 41, shine(-41, 82), 3, C)
            disc(0, 0, 24, C)
            box(-9, 20, 18, 85, 4, G, 2, C)
            box(7, 76, 29, 12, 2, G, 2, C)
            box(7, 92, 24, 12, 2, G, 2, C)
          },
          1,
          1 - q(0.32, 0.5),
        )
        at(0, 0, 0, opening, () => {
          box(-74, -36, 148, 72, 21, '#584067', 3, G)
          box(-67, -30, 134, 60, 16, '#271d51', 1.5, L)
          label(genre ?? '★', 0, 0, 38, pearl)
          for (const j of D) {
            five(31 * j, 56, 28, C)
            five(31 * j, 55, 25, shine(28, 53))
            sparkle(31 * j - 5, 50, 0.5)
          }
        })
      },
      rise,
      live(),
    )
    flash(296, 292, 0.395, 0.24, G, 0.86)
    out([296, 282], G)
  }
  function jackInTheBox() {
    start('#ff88c5')
    const z = q(0.05, 0.24),
      pop = q(0.33, 0.49),
      a = pop * (1 + 0.19 * sin(31 * (t - 0.33)) * Math.exp(-max(0, t - 0.33) * 6))
    at(
      296,
      382 + 28 * (1 - z),
      0.12 * sin(63 * t) * (1 - pop),
      z,
      () => {
        at(-122, -54, -1.94 * q(0.28, 0.43), 1, () => {
          box(-9, -38, 260, 41, 8, grad(-39, 43, '#ffdc68', ruby, '#8c1b41'), 4, C)
          box(-4, -16, 251, 9, 2, G, 1, C)
        })
        oval(0, -47, 124, 29, C, G, 4)
        for (let i = 0; i < 7; i++) ring(0, -49 - i * 20 * a, 41, 13, i % 2 ? L : G, 1, 5)
        box(-127, -40, 254, 103, 7, grad(-40, 111, '#a058be', '#41318d', '#211450'), 5, C)
        for (let i = -4; i <= 4; i++)
          polygon(
            [
              [i * 28, -35],
              [i * 28 + 13, 5],
              [i * 28, 48],
              [i * 28 - 13, 5],
            ],
            i % 2 ? ruby : '#ff984b',
            2,
            G,
          )
        for (let i = -4; i <= 4; i++) {
          const x = 28 * i
          polygon(
            [
              [x, -35],
              [x + 12, 5],
              [x, 49],
            ],
            '#64174677',
          )
          disc(x, -4, 6, C)
          gem(x, -5, 5, L)
        }
        for (const j of D)
          for (const y of [-34, 37]) {
            box(110 * j - 13, y - 9, 25, 25, 5, shine(y - 9, 25), 2, C)
            disc(110 * j, y + 3, 5, C)
            disc(110 * j - 1, y + 2, 3, L)
          }
        for (const y of [-42, 49]) box(-133, y, 266, 15, 3, shine(y, 14), 2, C)
        disc(0, 5, 36, shine(-31, 70), 2, C)
        label('?', 0, 8, 47, C, 800)
        at(0, -50 - 148 * a, 1.5 * (1 - pop) + 0.14 * sin(22 * t), a, () => {
          five(0, 0, 109, C)
          five(0, 0, 102, shine(-100, 202))
          five(0, 0, 82, '#ae431d')
          disc(0, 0, 42, '#951b38', 3, L)
          label(surprise === 'double' ? '×2' : '＋1', 0, 2, 38, L)
          sparkle(30, -38)
        })
      },
      z,
      live(),
    )
    flash(296, 209, 0.41, 0.29, G, 0.91)
    for (let j = 0; j < 42; j++) {
      const y = q(0.34, 0.87)
      at(
        296 + (r(j) - 0.5) * 590 * y,
        335 - (130 + 165 * r(j + 4)) * sin(y * pi) + 101 * y,
        t * 33 + j,
        1,
        () => box(-4, -9, 9, 16, 1, pick([H, W, L, M], j % 4)),
        cos(j + t * 22),
        pop * live(),
      )
    }
    if (brush.spellBoost) {
      gift(319, 270, brush.skillX, 0.785, G, 81)
      plus(() => glow(brush.skillX, 552, 77, 76, G, q(0.72, 0.8) * (1 - q(0.82, 0.98))))
    }
  }

  const drawings = {
    得意呼び: trumpet,
    満ち潮: tide,
    道しるべ: compass,
    小さな扉: door,
    びっくり箱: jackInTheBox,
  }
  drawings[skill]()
}
