import { at as pick } from '../../../game/array.ts'
import type { Point } from '../isoBrush.ts'
import type { AllyBrush, Color } from './brush.ts'

const pi = Math.PI,
  tau = pi * 2
const { sin, cos, min, max, abs, sqrt } = Math
export function drawAttack(
  brush: AllyBrush,
  skill:
    | '何度でも'
    | '負けない2倍'
    | '先駆け'
    | '追い打ち'
    | '実りの歌'
    | '大にぎわい'
    | '遠吠え'
    | '連携'
    | '引き比べ',
) {
  const {
    X,
    targets,
    source,
    shine,
    flash,
    gift,
    gem,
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
  const ink = '#421d28',
    G = '#ffce59',
    L = '#fffcda',
    C = '#ed3c34',
    W = '#69efff',
    A = '#ff8b30',
    D: Point = [-1, 1]
  const q = (a: number, b: number) => s((t - a) / (b - a)),
    stage = (fn: (f: number) => void, start = 0.08, end = 0.67) =>
      paint(() => {
        const f = q(start, start + 0.14) * (1 - q(end, end + 0.14))
        if (f > 0) {
          g.beginPath()
          g.rect(0, 83, 592, 419)
          g.clip()
          g.globalAlpha *= f
          fn(f)
        }
      })
  const at = (x: number, y: number, angle: number, fn: () => void, z = 1, w = z) =>
    paint(() => {
      g.translate(x, y)
      g.rotate(angle)
      g.scale(z, w)
      fn()
    })
  const shape = (d: string, c: Color, b = ink, l = 2.6) => {
    const a = new Path2D(d)
    g.fillStyle = c
    g.fill(a)
    if (l) {
      g.strokeStyle = b
      g.lineWidth = l
      g.stroke(a)
    }
  }
  const el = (x: number, y: number, w: number, h: number, col: Color, b: Color = ink, l = 2) => {
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, tau)
    g.fillStyle = col
    g.fill()
    if (l) {
      g.lineWidth = l
      g.strokeStyle = b
      g.stroke()
    }
  }
  function open(col: string, y = 277) {
    const f = q(0, 0.17) * (1 - q(0.64, 0.86))
    plus(() => {
      shoot(
        (u) => [source + (296 - source) * u - 74 * sin(pi * u), 551 + (y - 551) * u],
        t / 0.215,
        col,
        1.4,
      )
      glow(296, y, 269, 228, col, 0.42 * f)
      glitter(296, y, 457, 335, 88, col, 0.83 * f, 1.15)
    })
  }
  function finish(col: string, x = 296, y = 277, dest = targets) {
    dest.forEach((z, j) => {
      gift(x, y, z, 0.764 + j * 0.024, col, (j - 1) * 62)
    })
  }
  const radial = (x: number, y: number, z: number, ...cols: string[]) => {
    const d = g.createRadialGradient(x, y, 0, x, y, z)
    cols.forEach((c, j) => {
      d.addColorStop(j / (cols.length - 1), c)
    })
    return d
  }
  function mirror(x: number, y: number, angle = 0) {
    const m = g.createConicGradient(angle + 0.34 * sin(t * 12), x, y)
    ;[
      '#e9942a',
      '#ffe794',
      '#fffbf6',
      '#e6a941',
      '#6f2915',
      '#bf6521',
      '#ffe095',
      '#fff',
      '#ffcc55',
      '#b95118',
      '#611727',
      '#ffac3b',
      '#fffbd1',
      '#d78418',
      '#7c280a',
      '#e9942a',
    ].forEach((c, j) => {
      m.addColorStop(j / 15, c)
    })
    return m
  }
  function flecks(
    x: number,
    y: number,
    w: number,
    h: number,
    d: number,
    count = 70,
    opacity = 0.32,
  ) {
    for (let i = 0; i < count; i++) {
      const u = x + w * r(11 + i),
        v = y + h * r(i - 53),
        z = d * (r(i + 15) + 0.18)
      streak(
        [
          [u - z, v + z * 0.64],
          [u, v],
          [u + z, v - z * 0.5],
        ],
        0.33 + 1.2 * r(i + 3),
        i % 3 ? '#351825' : L,
        opacity,
      )
    }
  }
  const jewel = (x: number, y: number, z: number, col: string) =>
    at(x, y, 0, () => {
      if (z < 0.2) return
      disc(0, 0, z * 1.03, mirror(0, 0), 2.4, ink)
      disc(0, 0, z * 0.785, grad(-z, z * 2, '#442035', '#170e27', '#a74816'), 1, L)
      disc(0, 0, z * 0.69, radial(z * 0.1, z * 0.58, z * 1.34, L, col, '#2e1225'))
      const coords = (i: number): Point => [
        cos((i * pi) / 4) * z * 0.68,
        sin((i * pi) / 4) * z * 0.68,
      ]
      for (let i = 0; i < 8; i++) {
        const [a, b] = coords(i),
          [c, d] = coords(i + 1)
        polygon(
          [
            [a, b],
            [c, d],
            [c * 0.62, d * 0.62],
            [a * 0.62, b * 0.62],
          ],
          pick(
            [
              '#fff2a57c',
              '#50163f88',
              '#fffeb35c',
              '#22093786',
              '#efc0c34c',
              '#fff2c597',
              '#fbae8f4b',
              '#50275c5c',
            ],
            i,
          ),
        )
        if (z > 15)
          path(
            [
              [a, b],
              [a * 0.62, b * 0.62],
              [c * 0.62, d * 0.62],
            ],
            0.94,
            L,
            0.43,
          )
      }
      el(-z * 0.14, -z * 0.28, z * 0.24, z * 0.14, '#ffffffba', L, 0)
      for (let i = 0; i < 4; i++)
        at(
          0,
          0,
          (pi * i) / 2,
          () => shape('M0 -68L8 -79L0 -98L-8 -79Z', shine(-98, 30), ink, 1),
          z * 0.01,
        )
      star(-z * 0.51, -z * 0.66, z * 0.68, 0.88)
    })
  function blade() {
    glow(0, -130, 77, 176, A, 0.68)
    const a: Point = [0, -275],
      b: Point[] = [
        [21, -222],
        [15, -67],
        [21, -27],
        [0, -11],
        [-21, -27],
        [-15, -67],
        [-21, -222],
      ]
    polygon(
      [a, ...b.map<Point>(([x, y]) => [x + 5, y + 3])],
      grad(-275, 255, '#e99d38', '#6e351b', '#360f29', '#a85d37'),
      3,
      ink,
    )
    polygon(
      [a, ...b],
      grad(-275, 255, '#ffecd0', '#f5c25c', '#ffffe9', '#df7835', '#f8ba46', '#ffec90'),
      2,
      ink,
    )
    polygon(
      [a, ...b.slice(0, 4)],
      grad(-275, 255, G, '#ef912f', '#9b3919', '#f3a732', '#922318', '#751b10', '#f79e2e'),
      1.4,
      L,
    )
    for (const d of D)
      at(
        0,
        0,
        0,
        () => {
          polygon(
            [a, [20, -222], [15, -67], [21, -27], [8, -41], [9, -70], [14, -213]],
            grad(-275, 245, L, G, L, '#c25f19', L, '#bf4920', L),
          )
          path(
            [
              [1, -265],
              [14, -210],
              [9, -66],
              [14, -31],
            ],
            1.1,
            d === 1 ? L : ink,
            0.8,
          )
        },
        d,
        1,
      )
    path([a, [-21, -222], [-15, -67]], 3, L, 1)
    polygon(
      [
        [0, -216],
        [5, -181],
        [4, -60],
        [0, -38],
        [-4, -60],
        [-5, -181],
      ],
      grad(-216, 182, L, G, '#fff5bf', '#b4471d'),
      1.4,
      L,
    )
    flecks(-11, -207, 20, 132, 4, 29, 0.25)
    for (let i = 0; i < 3; i++) {
      const y = -69 - i * 14
      gem(0, y, 5.2, i === 0 ? C : '#b75526')
    }
    plus(() => {
      for (const j of [0, 1]) {
        const y = -243 + ((t * 1.7 + 0.5 * j) % 1) * 193
        streak(
          [
            [-17, y + 10],
            [0, y],
            [16, y - 10],
          ],
          9,
          L,
          0.92,
        )
        streak(
          [
            [-16, y + 16],
            [0, y + 6],
            [16, y - 4],
          ],
          2.2,
          L,
          1,
        )
      }
    })
    box(-10, -19, 20, 97, 6, grad(-19, 96, '#782329', '#251530'), 3, ink)
    for (let i = 0; i < 8; i++)
      path(
        [
          [-9, 3 + i * 9],
          [9, 10 + i * 9],
        ],
        3.2,
        G,
        0.95,
      )
    for (const d of D)
      at(
        0,
        0,
        0,
        () => {
          shape('M0 -30 Q37 -19 54 -53 Q61 -26 39 -18 L54 -16 Q45 -3 22 -7 L0 7Z', shine(-52, 59))
          path(
            [
              [0, -16],
              [29, -16],
              [48, -32],
            ],
            2,
            L,
            0.9,
          )
        },
        d,
        1,
      )
    jewel(0, -18, 23, '#ff3140')
    jewel(0, 80, 13, C)
    plus(() => {
      star(0, -275, 24 + 11 * sin(31 * t), 1)
      star(-8, -40 - 215 * q(0.36, 0.55), 23, 0.87)
    })
  }
  function paw(f: number) {
    const fur = grad(-17, 130, '#ffbb55', '#a74e26', '#4f2032')
    shape(
      'M-40 107 Q-64 100 -68 77 L-53 82 Q-78 37 -51 2 L-60 3 L-39 -14 L-23 -23 L-3 -14 L18 -24 L47 -7 Q78 15 62 59 L70 50 Q64 101 44 106 L47 115 L20 109 L-4 120 L-26 107 L-36 118 Z',
      fur,
    )
    for (let i = -4; i <= 4; i++)
      streak(
        [
          [i * 11, 43],
          [i * 11 - 5, 81 - r(i) * 9],
          [i * 10 + 4, 98 + r(i) * 13],
        ],
        4,
        '#faad5b',
        0.54,
      )
    for (let i = 0; i < 93; i++) {
      const x = 104 * (r(i) - 0.5),
        y = 28 + 52 * r(i + 62)
      streak(
        [
          [x, y],
          [x - 2, y + 8],
          [x + 2, y + 14],
        ],
        0.6 + r(i + 1) * 1.7,
        i % 3 ? '#591727' : G,
        0.48,
      )
    }
    for (let i = -1; i <= 1; i++)
      at(i * 36, -16 + i * i * 7 + f * 25, i * 0.2, () => {
        el(0, 1, 21, 30, radial(-7, -20, 48, '#ffd592', '#c0743c', '#68312a', '#471423'))
        for (let j = 0; j < 23; j++) {
          const x = (r(j + 42) - 0.5) * 29,
            y = r(j + 12) * 23 - 22
          streak(
            [
              [x, y],
              [x - 1, y + 4],
              [x + 1, y + 9],
            ],
            0.95,
            j % 3 ? '#711725' : '#ffdf86',
            0.38,
          )
        }
        shape('M-12 12 Q-4 4 11 12 Q15 34 4 49 Q-1 28 -12 12', grad(8, 36, L, '#fed491', '#9e3e1a'))
        streak(
          [
            [-11, -14],
            [-6, -22],
            [8, -25],
          ],
          2,
          L,
          0.67,
        )
      })
    at(41, 40 - f * 24, 0.8, () => el(0, 0, 18, 29, grad(-27, 50, '#ffbc5f', '#ab532d', '#78301e')))
    path(
      [
        [-53, 72],
        [-28, 85],
        [0, 91],
        [30, 82],
        [57, 72],
      ],
      10,
      ink,
      1,
    )
    path(
      [
        [-53, 72],
        [-28, 85],
        [0, 91],
        [30, 82],
        [57, 72],
      ],
      7,
      G,
      1,
    )
    jewel(0, 90, 16, W)
  }
  function pawBlades() {
    open(A)
    const fall = q(0.09, 0.31),
      grip = q(0.27, 0.36),
      lift = q(0.315, 0.48),
      kick = sin(103 * max(0, t - 0.304)) * Math.exp(-22 * max(0, t - 0.304))
    stage(() => {
      for (const d of D) {
        const x = 296 + d * (115 - 10 * lift),
          y = 338 + 23 * fall - 4 * lift + 15 * kick,
          z = d * (0.23 + 0.27 * fall - 0.1 * lift + 0.04 * sin(23 * t))
        at(x, y, z, blade)
        at(
          x + d * (1 - q(0.14, 0.31)) * 160,
          y + 23 + 75 * (1 - q(0.14, 0.31)),
          z * 0.54,
          () => paw(grip),
          d,
          0.91,
        )
        flash(x, y, 0.305, 0.21, G, 0.44)
        for (let j = -1; j <= 1; j++)
          plus(() =>
            shoot((u) => [x + j * 25 + d * (103 * u + 8), y - 202 * u], (t - 0.399) / 0.2, G, 0.76),
          )
      }
    })
    finish(G, 296, 343)
  }
  function endlessKnot() {
    open(C)
    const width = 114 + 33 * sin(pi * q(0.39, 0.6)),
      h = 57 + 17 * sin(16 * t),
      point = (k: number): Point => [296 + width * 1.37 * sin(tau * k), 355 + h * sin(2 * tau * k)]
    stage(() => {
      for (const d of D)
        at(
          296 + d * width,
          338 + 90 * (1 - q(0.09, 0.28)),
          d * (0.7 - q(0.17, 0.38) * 1.05),
          blade,
          0.93,
        )
      const rope = (a: number, b: number) => {
        const n = max(2, Math.floor((b - a) * 144)),
          p = arc((k) => point(a + k * (b - a)), n)
        path(p, 19, ink, 1)
        path(p, 15, '#a61429', 1)
        path(p, 10, C, 1)
        path(p, 4, '#ff7660', 1)
        for (let i = 0; i < n; i += 2) {
          const [x, y] = pick(p, i),
            [u, v] = pick(p, i + 1)
          at(x, y, Math.atan2(v - y, u - x), () =>
            path(
              [
                [-4, -6],
                [1, -2],
                [3, 6],
              ],
              2.7,
              i % 6 ? '#ffc370' : L,
              0.96,
            ),
          )
        }
      }
      const grow = q(0.18, 0.446)
      if (grow > 0.01) rope(0, grow)
      for (const k of [0.0, 0.5])
        plus(() => shoot((x) => point(x * 0.5 + k), (t - 0.18) / 0.256, G, 1.5))
      at(
        296,
        355,
        0,
        () => {
          for (const d of D)
            at(0, 0, d * 0.38, () => {
              const u = arc((a) => [6 * sin(7 * a + 17 * t), a * 75])
              path(u, 11, ink, 1)
              path(u, 8, C, 1)
              const [x, y] = pick(u, u.length - 1)
              shape(`M${x} ${y}l-12 45 24 0Z`, grad(y, 45, G, C, '#a41133'))
              disc(x, y, 9, G, 1, ink)
            })
          jewel(0, 0, 29, '#fc1c42')
        },
        q(0.38, 0.5),
      )
    })
    flash(296, 355, 0.411, 0.2, A, 0.62)
    finish(G, 296, 349)
  }
  function sun(x: number, y: number, d: number) {
    plus(() => {
      glow(x, y, 239, 243, A, 0.98)
      for (let i = 0; i < 32; i++)
        at(x, y, (i * tau) / 32 + t * 0.31, () => {
          streak(
            [
              [0, -d * 0.65],
              [0, -d],
              [0, -d * (1.2 + 0.93 * r(i))],
            ],
            i % 3 ? 4 : 13,
            G,
            0.88,
          )
        })
    })
    disc(x, y, d, grad(y - d, 2 * d, L, '#ffcc53', '#f56731'), 4, L)
    ring(x, y, d + 9, d + 9, G, 0.9, 2)
  }
  function banner() {
    open(A)
    const rise = q(0.1, 0.4),
      go = q(0.23, 0.54)
    stage(
      () => {
        sun(305, 377 - rise * 130, 108)
        for (let i = 0; i < 7; i++) {
          const yy = 228 + i * 25,
            xx = 296 + (i % 2 ? 1 : -1) * (21 + 122 * r(i) + go * 68)
          streak(
            [
              [xx - 161, yy + 5],
              [xx, yy],
              [xx + 158, yy - 11],
            ],
            9,
            '#fda956',
            0.94,
          )
          streak(
            [
              [xx - 149, yy + 2],
              [xx, yy - 6],
              [xx + 149, yy - 10],
            ],
            5,
            L,
            0.95,
          )
        }
        const x = 135 + 355 * go,
          y = 423 - 291 * go
        at(x, y, 0.88, () => {
          const flag = (i: number, f: number): Point => [
            i + sin(9 * f - 23 * t) * f * 18 - 94 * f,
            154 + 285 * f + cos(f * 9 - t * 32) * 12 + i * 0.08,
          ]
          const p = (a: number, b: number) => [
            ...arc((f) => flag(a, f)),
            ...arc((f) => flag(b, 1 - f)),
          ]
          polygon(p(-96, -6), grad(137, 264, '#a82038', '#ff4542', '#ac1324', '#72152e'), 3, ink)
          polygon(p(-94, -88), G)
          polygon(p(-19, -13), G)
          for (let j = 0; j < 4; j++)
            polygon(p(-88 + j * 16, -74 + j * 16), j % 2 ? '#ffb15120' : '#2000211f')
          for (let j = 0; j < 28; j++) {
            const u = 0.03 + j * 0.033
            streak(
              [flag(-88, u), flag(-51, u + 0.027), flag(-20, u + 0.044)],
              4.5,
              j % 2 ? '#591331' : L,
              0.11,
            )
          }
          for (let j = 0; j < 8; j++)
            path(
              arc((f) => flag(-12 - j * 11, 0.91 + f * 0.12)),
              2.4,
              G,
              0.94,
            )
          for (let j = 0; j < 9; j++)
            at(...flag(-51, 0.42 + 0.06 * j), 0.4, () => {
              polygon(
                [
                  [-9, 0],
                  [0, -5],
                  [9, 0],
                  [0, 5],
                ],
                shine(-5, 10),
                1,
                ink,
              )
            })
          at(...flag(-50, 0.25), 0.32, () => {
            disc(0, 0, 30, mirror(0, 0), 1.7, ink)
            disc(0, 0, 26, '#981529', 1, L)
            five(0, 0, 23, L)
            star(14, -20, 16, 0.9)
          })
          box(-9, 123, 18, 394, 4, grad(132, 344, '#82412b', '#361a20', '#781c16'), 3, ink)
          path(
            [
              [-5, 148],
              [-5, 513],
            ],
            3,
            G,
            0.75,
          )
          for (let j = 0; j < 8; j++)
            box(-12, 153 + j * 10, 24, 6, 2, shine(154 + j * 10, 6), 1, ink)
          for (const d of D)
            at(
              0,
              0,
              0,
              () => {
                polygon(
                  [
                    [0, 0],
                    [35, 125],
                    [22, 117],
                    [45, 98],
                    [38, 143],
                    [0, 165],
                  ],
                  d < 0 ? grad(0, 150, L, '#ffc93f', L) : grad(0, 145, G, '#a53d14', A),
                  3,
                  ink,
                )
                polygon(
                  [
                    [0, 1],
                    [22, 111],
                    [12, 125],
                    [0, 60],
                  ],
                  mirror(0, 0),
                  1,
                  ink,
                )
                path(
                  [
                    [0, 1],
                    [21, 112],
                    [0, 149],
                  ],
                  3,
                  L,
                  1,
                )
                path(
                  [
                    [37, 117],
                    [33, 138],
                    [21, 145],
                  ],
                  1.9,
                  G,
                  1,
                )
              },
              d,
              1,
            )
          jewel(0, 140, 19, C)
          star(0, 0, 39, 0.94)
          for (const d of D)
            plus(() =>
              thread(
                arc((f) => [d * (24 + 26 * sin(8 * f)), f * 449]),
                G,
                0.89,
              ),
            )
        })
      },
      0.07,
      0.57,
    )
    plus(() => {
      for (let j = 0; j < 10; j++)
        shoot(
          (u) => [66 + 481 * u, 434 + (r(j) - 0.5) * 220 - 281 * u],
          (t - 0.28 - r(j) * 0.13) / 0.24,
          G,
          0.64,
        )
    })
    flash(488, 130, 0.5, 0.26, G, 0.75)
    finish(G, 487, 131)
  }
  function hammer() {
    open(A, 365)
    const f = q(0.13, 0.402),
      j = max(t - 0.4, 0),
      knock = 22 * sin(79 * j) * Math.exp(-14 * j),
      crack = q(0.392, 0.57)
    stage(() => {
      plus(() => {
        glow(296, 404, 245, 58, A, 0.9 * crack)
        ring(296, 404, 273 * crack, 67 * crack, G, 1 - crack * 0.34, 3)
      })
      for (let i = 0; i < 17; i++) {
        const pos = (k: number): Point => [
          296 + cos((tau * i) / 17) * 249 * k,
          402 + sin((tau * i) / 17) * 79 * k + 11 * sin(k * 16 + i),
        ]
        const arr = arc((a) => pos(a * crack), 10)
        path(arr, 10, ink, crack)
        path(arr, 5, A, crack)
        path(arr, 2, L, crack)
      }
      at(296, 162 + 167 * f + knock, -0.95 * (1 - f), () => {
        for (const d of D) {
          plus(() =>
            thread(
              arc((k) => [d * (153 + 39 * sin(pi * k)), 9 - 205 * k]),
              G,
              0.7 * (1 - f),
              1.4,
            ),
          )
        }
        box(-19, -218, 38, 198, 6, grad(-215, 175, '#b46b46', '#65202a', '#472033'), 4, ink)
        for (let i = 0; i < 10; i++)
          path(
            [
              [-18, -200 + i * 12],
              [18, -189 + i * 12],
            ],
            6,
            i % 3 ? '#bf6546' : G,
            1,
          )
        box(-26, -224, 52, 26, 8, shine(-224, 26), 3, ink)
        const a: Point[] = [
          [-161, -55],
          [-136, -85],
          [136, -85],
          [161, -55],
          [161, 41],
          [134, 71],
          [-134, 71],
          [-161, 41],
        ]
        polygon(a, grad(-86, 160, '#696387', '#312841', '#161929', '#534564'), 4, ink)
        polygon(
          [
            [-160, -55],
            [159, -55],
            [135, -85],
            [-135, -85],
          ],
          grad(-85, 30, '#ead8be', '#888eae', '#55577b', '#adafc9'),
          2,
          ink,
        )
        polygon(
          [
            [-159, 41],
            [159, 41],
            [134, 71],
            [-134, 71],
          ],
          grad(41, 30, '#372339', '#231b33', '#773b39', '#fd8e24'),
          1.7,
          ink,
        )
        path(
          [
            [-157, -54],
            [157, -54],
          ],
          3.2,
          L,
          0.94,
        )
        path(
          [
            [-156, 42],
            [157, 42],
          ],
          2.5,
          '#ff8948',
          0.91,
        )
        flecks(-125, -82, 250, 22, 8, 90, 0.55)
        flecks(-117, 45, 234, 20, 6, 91, 0.49)
        for (let i = 0; i < 3; i++)
          streak(
            [
              [-56 + i * 66, -83],
              [-23 + i * 66, -72],
              [-12 + i * 66, -55],
            ],
            2.8,
            L,
            0.47,
          )
        for (const d of D)
          at(
            0,
            0,
            0,
            () => {
              polygon(
                [
                  [0, -43],
                  [95, -43],
                  [95, 41],
                  [0, 41],
                ],
                grad(-43, 84, '#b4a197', '#675362', '#49334a'),
                2,
                ink,
              )
              polygon(
                [
                  [129, -52],
                  [147, -53],
                  [151, 42],
                  [133, 41],
                ],
                grad(-52, 95, '#66668e', '#20182e', '#484662'),
                1.5,
                ink,
              )
              flecks(27, -41, 64, 76, 6, 116, 0.42)
              flecks(130, -46, 20, 87, 4, 41, 0.68)
              polygon(
                [
                  [49, -38],
                  [88, -38],
                  [83, -32],
                  [56, -33],
                ],
                '#efbbac97',
              )
              path(
                [
                  [136, -80],
                  [157, -54],
                  [157, 39],
                  [134, 67],
                ],
                3,
                '#a2a3ce',
                0.88,
              )
              polygon(
                [
                  [93, -88],
                  [126, -88],
                  [126, -52],
                  [131, -51],
                  [131, 43],
                  [123, 76],
                  [89, 76],
                  [87, 42],
                  [88, -54],
                ],
                grad(-88, 164, '#c46925', '#fcdd80', '#a16226', '#4b2323', '#c36d36'),
                2.3,
                ink,
              )
              box(92, -55, 34, 99, 3, shine(-55, 99), 2, ink)
              path(
                [
                  [96, -52],
                  [96, 40],
                  [121, 40],
                ],
                2.1,
                '#753125',
                0.89,
              )
              path(
                [
                  [123, 39],
                  [123, -52],
                  [91, -52],
                ],
                1.8,
                L,
                0.9,
              )
              box(
                95,
                -84,
                26,
                23,
                2,
                grad(-84, 23, '#f5ce86', '#fff7c7', '#e19d46', '#90431a'),
                1,
                ink,
              )
              for (const h of [-72, -33, 19, 56]) {
                disc(109, h, 8.1, '#6b2b27', 1.3, L)
                disc(109, h, 6.4, radial(107, h - 3, 9, L, '#ebb24e', '#8b3718'))
                disc(107, h - 3, 1.7, L)
              }
              plus(() => {
                const h = -56 + sin(11 * t + d) * 39
                star(124, h, 12, 0.93)
                streak(
                  [
                    [94, h + 10],
                    [111, h],
                    [126, h - 10],
                  ],
                  4,
                  G,
                  0.85,
                )
              })

              for (let m = 0; m < 2; m++)
                path(
                  [
                    [50 + 18 * m, -26],
                    [66 + 18 * m, 0],
                    [50 + 18 * m, 25],
                  ],
                  5,
                  G,
                  1,
                )
              path(
                [
                  [132, -53],
                  [153, -23],
                  [141, -11],
                  [152, 3],
                  [134, 26],
                  [147, 48],
                ],
                3,
                A,
                1,
              )
            },
            d,
            1,
          )
        for (let i = 0; i < 12; i++)
          at(0, 0, (i * pi) / 6, () => {
            polygon(
              [
                [-5, -54],
                [-3, -61],
                [3, -61],
                [5, -54],
              ],
              shine(-61, 7),
              1.1,
              ink,
            )
          })
        jewel(0, 0, 56, '#ff5311')
        glow(0, 32, 112, 84, A, 0.85 * crack)
      })
      for (let i = 0; i < 29; i++) {
        const u = j * (2.6 + r(i)),
          dx = (i % 2 ? 1 : -1) * (110 + 175 * r(i + 2))
        at(
          296 + dx * sin((min(1, u) * pi) / 2),
          393 - 812 * r(i + 11) * u * (1 - u),
          i + u * 7,
          () => {
            polygon(
              [
                [0, -13],
                [12, -7],
                [8, 7],
                [-10, 9],
                [-14, 1],
              ],
              grad(-13, 19, '#cbbda0', '#443444'),
              2,
              ink,
            )
            path(
              [
                [-14, 1],
                [0, -13],
                [12, -7],
              ],
              2,
              G,
              1,
            )
          },
          crack * (r(i) * 1.2 + 0.14),
        )
      }
    })
    flash(296, 397, 0.392, 0.29, A, 1.08)
    finish(A, 296, 401)
  }
  function branch(x: number, y: number, angle: number, len: number, depth: number, id: number) {
    const k = q(0.04 + depth * 0.046, 0.225 + depth * 0.046)
    if (k === 0) return
    at(
      x,
      y,
      angle + 0.026 * sin(13 * t + id),
      () => {
        const w = pick([25, 15, 10, 6, 2], depth),
          p = (f: number): Point => [sin(f * pi) * len * 0.1, -len * f]
        const a = arc(p, 13)
        path(a, w + 4, ink, 1)
        path(a, w, '#91421f', 1)
        streak(a, w * 0.3, '#f89738', 1)
        path(
          a.map(([u, v]) => [u - w * 0.4, v]),
          w * 0.14,
          L,
          0.86,
        )
        if (depth < 2)
          for (let i = 0; i < 15; i++) {
            let [xx, yy] = p(0.1 + 0.84 * r(i))
            xx += (r(i + 3) - 0.5) * w * 0.69
            streak(
              [
                [xx, yy],
                [xx + 1, yy - 9],
                [xx - 1, yy - 18],
              ],
              1.2,
              i % 2 ? G : ink,
              0.8,
            )
          }
        if (depth < 4)
          for (const d of D)
            branch(
              0,
              -len,
              d * (0.47 + r(id) * 0.47),
              len * (0.86 - 0.17 * r(id + d)),
              depth + 1,
              id * 2 + Number(d === 1),
            )
        else {
          for (let j = 0; j < 3; j++)
            at(
              0,
              -len,
              j * 1.2 - 1,
              () => {
                shape(
                  'M0 0 Q-30 -23 0 -58 Q31 -23 0 0',
                  grad(-54, 54, '#f8e96d', '#91b947', '#15694b'),
                  ink,
                  1.5,
                )
                path(
                  [
                    [0, -4],
                    [0, -45],
                  ],
                  1.4,
                  '#fff09d',
                  0.82,
                )
                for (let m = 0; m < 4; m++)
                  for (const d of D)
                    path(
                      [
                        [0, -10 - 7 * m],
                        [d * (10 - m), -16 - 7 * m],
                      ],
                      1.4,
                      '#f8ff91',
                      0.73,
                    )
              },
              0.57 + r(j + id) * 0.39,
            )
          if (id % 2 === 0) {
            const v = q(0.295 + r(id) * 0.099, 0.46 + r(id) * 0.034),
              a = id === 22 ? q(0.54, 0.71) : 0
            at(
              0,
              -len,
              0,
              () => {
                g.rotate(-angle)
                glow(0, 25, 69, 65, '#ffc916', 0.97)
                el(
                  0,
                  26,
                  24,
                  26,
                  radial(-10, 13, 41, '#fffdae', '#ffbf18', '#df4d0c', '#ffae19'),
                  ink,
                  2.8,
                )
                flecks(-13, 12, 26, 28, 2, 21, 0.24)
                streak(
                  [
                    [14, 26],
                    [12, 42],
                    [-6, 47],
                  ],
                  1.8,
                  L,
                  0.91,
                )
                el(-8, 16, 7, 5, L, L, 0)
                star(-12, 10, 11 + 9 * sin(19 * t + id), 0.96)
                path(
                  [
                    [0, -8],
                    [2, 9],
                  ],
                  3.2,
                  '#842702',
                  0.9,
                )
              },
              v * (1 - a),
            )
          }
        }
      },
      k,
    )
  }
  function fruitTree() {
    open('#b4fd6d')
    stage(() => {
      branch(296, 450, 0, 99, 0, 1)
      for (const d of D)
        for (let j = 0; j < 4; j++) {
          const u = (t * 1.4 + j * 0.25) % 1
          at(296 + d * (132 + 87 * sin(u * pi)), 449 - u * 305, sin(u * 8 + d) * 0.53, () => {
            g.globalAlpha *= sin(pi * u)
            shape('M-3 0V-44Q30 -32 18 -12Q10 -32 2 -29V0Z', G, ink, 1.6)
            el(-10, 1, 12, 8, G, ink)
            star(-6, -3, 11, 0.87)
          })
        }
      plus(() => {
        for (const d of D)
          thread(
            arc((f) => [296 + d * 227 * f, 417 - 54 * f + 13 * sin(t * 10 + 6 * f)]),
            G,
            1,
          )
      })
    })
    flash(296, 278, 0.401, 0.25, G, 0.81)
    finish(G, 296, 242)
  }
  function lamp(x: number, y: number, u: number) {
    at(
      x,
      y,
      0.15 * sin(t * 19 + x),
      () => {
        const c = u > 0.4 ? '#ffaa09' : '#a9371f'
        glow(0, 0, 62, 69, c, u * 0.92)
        el(
          0,
          2,
          20,
          26,
          grad(
            -23,
            55,
            '#8f1227',
            '#f62f1b',
            u > 0.5 ? '#ffe860' : '#ed5028',
            '#d4231b',
            '#6c111e',
          ),
        )
        for (const d of D)
          paint(() => {
            path(
              arc((f) => [d * (13 + 6 * sin(f * pi)), f * 39 - 18]),
              2,
              '#fff4bd',
              0.87,
            )
          })
        for (let h = -18; h < 24; h += 7)
          path(
            [
              [-17, h],
              [0, h + 2],
              [17, h],
            ],
            1.5,
            ink,
            0.31,
          )
        for (const d of D) box(-11, d * 24 - 3, 22, 6, 2, ink, 1, G)
        plus(() => {
          glow(0, 1, 22, 29, G, u)
          star(1, 2, 13, u)
        })
      },
      0.82 + 0.18 * u,
    )
  }
  function lanterns() {
    open(C)
    stage(() => {
      for (let i = 0; i < 3; i++) {
        const w = 197 - 51 * i,
          k = q(0.054 + 0.07 * i, 0.235 + 0.068 * i)
        at(
          296,
          461 - 95 * i * k,
          0,
          () => {
            for (const d of D)
              at(
                0,
                0,
                0,
                () => {
                  box(
                    w - 37,
                    -92,
                    19,
                    95,
                    2,
                    grad(-88, 90, '#913512', '#c54c17', '#732018'),
                    3,
                    ink,
                  )
                  path(
                    [
                      [w - 32, -90],
                      [w - 32, -6],
                    ],
                    2,
                    G,
                    0.84,
                  )
                  polygon(
                    [
                      [0, -101],
                      [w - 56, -101],
                      [w + 12, -81],
                      [w + 34, -98],
                      [w + 23, -66],
                      [0, -66],
                    ],
                    grad(-101, 35, '#4179a8', '#133149', '#291d35'),
                    2.5,
                    ink,
                  )
                  for (let j = 0; j < w + 7; j += 15) {
                    const h = clamp((j - w + 56) / 68) * 18
                    path(
                      [
                        [j, -97 + h],
                        [j + 6, -75],
                      ],
                      3.3,
                      '#5283ac',
                      0.92,
                    )
                    disc(j + 5, -72, 4.4, shine(-79, 12), 1, ink)
                  }
                  path(
                    [
                      [0, -69],
                      [w + 20, -69],
                      [w + 31, -87],
                    ],
                    3,
                    G,
                    1,
                  )
                },
                d,
                1,
              )
            box(-w, -7, w * 2, 11, 4, shine(-7, 10), 2, ink)
            path(
              [
                [-w, -61],
                [w, -61],
              ],
              3,
              ink,
              1,
            )
            for (let j = -3 + i; j <= 3 - i; j++)
              lamp(
                j * 49,
                -35,
                q(
                  0.145 + 0.084 * i + 0.027 * (3 - i - abs(j)),
                  0.287 + 0.084 * i + 0.027 * (3 - i - abs(j)),
                ),
              )
          },
          1,
          k,
        )
      }
      const z = q(0.459, 0.613)
      for (const d of D)
        at(
          296 + d * 58 * z,
          139 + 14 * z,
          d * z,
          () => {
            shape('M0 -45 A45 45 0 0 1 0 45 Z', shine(-45, 90))
            path(
              [
                [12, -33],
                [22, -10],
                [22, 9],
                [11, 32],
              ],
              5,
              C,
              1,
            )
          },
          d * q(0.29, 0.418),
          q(0.29, 0.418),
        )
      for (let i = 0; i < 107; i++) {
        const k = (t - 0.46 - r(i) * 0.08) * 3
        if (k < 0) continue
        at(
          296 + (r(i + 52) - 0.5) * 585 * k,
          141 - 275 * k * r(i - 3) + 516 * k * k,
          k * 17 + i,
          () => {
            box(-6, -3, 13, 7, 1, pick([G, C, L, W, '#80ff5c'], i % 5))
          },
          cos(12 * k + i),
          1,
        )
      }
    })
    flash(296, 139, 0.457, 0.22, G, 0.81)
    finish(A, 296, 178)
  }
  function howlingWolf() {
    open('#8997ff')
    const a = q(0.08, 0.34)
    stage(() => {
      const x = 332,
        y = 278 + 107 * (1 - a)
      glow(x, y, 283, 256, '#8cd9ff', 1)
      disc(x, y, 157, grad(y - 144, 291, L, '#ffde9a', '#f5b764'), 3, L)
      ring(x, y, 167, 167, '#ffedb7', 0.9, 2)
      for (let i = 0; i < 122; i++) {
        const u = 2.4 * i,
          l = 134 * sqrt(r(i)),
          w = 19 * r(i + 5)
        disc(x + l * cos(u), y + l * sin(u), w, '#b97d4f10', 0.8, '#fffec569')
      }
      for (let i = 0; i < 2; i++) {
        const pt = (f: number): Point => [
          25 + 538 * f,
          373 + i * 39 - 68 * r(Math.floor(38 * f) + i) + 57 * sin(13 * f) + 7 * sin(82 * f),
        ]
        const p = arc(pt, 56)
        polygon(
          [...p, [558, 471], [4, 471]],
          grad(295, 144, ...(i ? ['#575284', '#211d3d'] : ['#9b8da9', '#464467'])),
        )
        for (let j = 1; j < 55; j++) {
          const [u, v] = pick(p, j)
          if (v < pick(p, j - 1)[1] && v < pick(p, j + 1)[1]) {
            polygon(
              [pick(p, j - 1), pick(p, j), [u + 5, 443], [u - 13, 402]],
              grad(v, 415 - v, '#ffd2a46e', '#b77c8100'),
            )
            for (let h = 0; h < 5; h++)
              streak(
                [
                  [u, v],
                  [u - h * 2, v + 17 + h * 7],
                  [u - h * 4, v + 50 + h * 5],
                ],
                0.86,
                G,
                0.28,
              )
          }
        }
        path(p, 1.6, '#f4dca9', 0.73)
        for (let j = 0; j < 48; j++) {
          const u = 27 + j * 11.4,
            v = 451 - 34 * r(j - 8) + i * 18
          polygon(
            [
              [u - 10, v + 6],
              [u, v - 24 * r(j)],
              [u + 12, v + 18],
            ],
            i ? '#1f1a35' : '#383354',
          )
        }
      }
      at(229, 442, 0.235 * (1 - q(0.17, 0.392)), () => {
        const crest =
          'M-124 22Q-84 -22 -79 -57Q-94 -47 -125 -44Q-90 -75 -69 -125L-96 -112Q-79 -146 -43 -162L-63 -159L-31 -192Q-52 -212 -53 -270Q-24 -258 -5 -233L-3 -286L26 -255Q50 -265 70 -259Q90 -275 126 -321Q144 -337 159 -324Q170 -312 147 -288L100 -225Q109 -226 145 -255Q158 -268 161 -254Q162 -245 148 -234L108 -198Q85 -186 81 -162Q88 -132 107 -113L88 -117Q98 -78 127 -68L108 -65Q127 -20 157 17Q-4 36 -124 22Z'
        shape(
          crest,
          grad(-302, 322, '#6b5c78', '#263451', '#141932', '#29233c', '#161831'),
          '#ffdb9c',
          2.4,
        )
        paint(() => {
          g.clip(new Path2D(crest))
          shape(
            'M133 -318Q103 -268 46 -244L-8 -201L23 -209L-40 -132L29 -168L14 -135L81 -178L143 -261Z',
            grad(-307, 174, '#ffc9a0', '#6e678b', '#293250'),
            ink,
            0,
          )
          shape(
            'M99 -244Q81 -222 43 -211L13 -192L44 -192L-16 -149L13 -159L-52 -94L-7 -109L-77 -25L-12 -54L-40 10L34 -14L10 24L149 40L118 -82L99 -161L148 -221Z',
            grad(-244, 258, '#faf0c7', '#ba96a0', '#496085', '#30264c'),
            ink,
            0,
          )
          shape(
            'M101 -222Q66 -221 42 -203L56 -204L24 -176L55 -180L19 -138L64 -165L51 -133L124 -170L161 -254Z',
            grad(-257, 135, L, '#bb7f78', '#56719f'),
            ink,
            0,
          )
          for (let i = 0; i < 268; i++) {
            const u = -108 + 257 * r(i * 11 + 3),
              v = -267 + 297 * r(i * 13 + 9),
              k = 6 + 27 * r(i * 9 + 21),
              d = v < -186 ? -1 : Math.tanh((u - 66) / 39)
            const dx = k * d * (v < -200 ? 0.6 : 1),
              dy = k * (0.63 + 0.43 * r(i + 21))
            streak(
              [
                [u, v],
                [u + 0.37 * dx, v + dy * 0.6],
                [u + dx, v + dy],
              ],
              0.7 + 1.21 * r(i + 16),
              i % 3 ? '#f9c99a' : '#0c152b',
              i % 3 ? 0.29 : 0.74,
            )
          }
          shape(
            'M-46 -258Q-39 -231 -25 -211L-3 -214Q-15 -239 -46 -258Z',
            grad(-261, 54, '#e3935c', '#a06467', '#332238'),
            ink,
            1.9,
          )
          for (let i = 0; i < 10; i++)
            streak(
              [
                [-45 + i * 2, -253 + i * 3],
                [-32 + i * 2, -234 + i * 2],
                [-21 + i * 2, -220 + i],
              ],
              1.24,
              '#ffdc9b',
              0.8,
            )
          shape('M-2 -279L19 -254L6 -243Z', '#3c2b48', ink, 0)
          shape('M24 -229Q25 -242 58 -248Q51 -222 24 -229Z', '#171933', ink, 2.3)
          shape('M28 -232L52 -244Q47 -228 28 -232Z', G, L, 1.1)
          el(41, -237, 2.4, 4.8, '#3a1612', ink, 0)
          streak(
            [
              [14, -224],
              [28, -247],
              [56, -252],
            ],
            3,
            L,
            0.63,
          )
          streak(
            [
              [26, -225],
              [53, -228],
              [71, -250],
            ],
            2.5,
            '#363452',
            0.9,
          )
          star(47, -239, 9, 0.89)
          shape('M121 -316Q145 -342 168 -321L150 -297Q138 -297 121 -316Z', '#1b162b', ink, 0)
          streak(
            [
              [128, -320],
              [145, -326],
              [159, -321],
            ],
            3.4,
            L,
            0.89,
          )
          el(151, -311, 7, 4, '#030715', ink, 0)
          for (let i = 0; i < 6; i++) disc(114 + (i % 3) * 5, -285 + i * 4, 1.6, '#39212b')
          path(
            [
              [148, -287],
              [97, -224],
              [79, -215],
              [71, -218],
            ],
            3,
            ink,
            0.95,
          )
        })
        for (let i = 0; i < 4; i++)
          streak(
            [
              [111 + i * 6, -276 + i * 5],
              [137 + i * 4, -284 + i * 4],
              [158 + i, -291 + i * 6],
            ],
            0.9,
            L,
            0.76,
          )
        for (let i = 0; i < 6; i++)
          polygon(
            [
              [119 + 4 * i, -250 - 5 * i],
              [123 + 4 * i, -255 - 5 * i],
              [133 + 4 * i, -249 - 6 * i],
            ],
            L,
          )
        for (let i = 0; i < 6; i++)
          streak(
            [
              [46, -71 + i * 12],
              [86, -102 + i * 14],
              [120, -112 + i * 15],
            ],
            1.3,
            '#ffdea5',
            0.74,
          )
      })
      plus(() => {
        for (let i = 0; i < 4; i++)
          thread(
            arc((f) => [13 + 555 * f, 459 + 13 * sin(7 * f + 8 * t + i)]),
            '#baa9fa',
            0.57,
            1.3,
          )
      })
      plus(() => {
        for (let j = 0; j < 4; j++) {
          const k = (t - 0.306 - 0.056 * j) * 3
          if (k > 0 && k < 1)
            thread(
              arc((f) => [
                390 + (30 + k * 153) * cos(-1.23 + 1.96 * f),
                149 + (30 + k * 184) * sin(-1.23 + 1.96 * f),
              ]),
              W,
              1 - k,
              1.75,
            )
        }
      })
    })
    finish('#90e7ff', 390, 142)
  }
  function chain(x: number, y: number, f: number, col: string) {
    const a = q(0.13, 0.381),
      b = q(0.38, 0.56),
      u = (x - 296) * a,
      v = (y - 274) * a
    const px = 296 + u,
      py = 274 + v
    const p = (h: number): Point => [px - u * h, py - v * h + 39 * (1 - b) * sin(pi * h)]
    plus(() => thread(arc(p), col, f, 2))
    for (let i = 0; i < 9; i++)
      at(
        ...p(i / 8),
        Math.atan2(v - 128 * (1 - b) * cos((i * pi) / 8), u),
        () => {
          const w = 9 + 5 * cos(i * pi + 14 * t)
          el(0, 0, 27, w, '#0000', ink, 13)
          el(0, 0, 27, w, '#0000', shine(-w, w * 2), 9)
          el(0, 0, 27, w, '#0000', mirror(0, 0, i), 6)
          el(0, 0, 27, w, '#0000', col, 1.45)
          if (i % 2) star(-14, -w, 13, 0.91)
        },
        a,
      )
  }
  function chainLinks() {
    open(W)
    const k = q(0.116, 0.345),
      j = q(0.31, 0.516)
    stage(() => {
      X.forEach((x, i) => {
        chain(x, 505, 1, pick([A, W, G], i))
      })
      at(
        296,
        264,
        1 - k,
        () => {
          for (let i = 0; i < 3; i++)
            at(0, 0, (i * tau) / 3, () => {
              const c = pick([A, W, G], i)
              at(0, -55 - 110 * (1 - j), 0, () => {
                el(0, 0, 58, 92, '#0000', ink, 29)
                el(0, 0, 58, 92, '#0000', shine(-98, 183), 22)
                el(0, 0, 58, 92, '#0000', mirror(0, 0, i), 19)
                el(0, 0, 61, 96, '#0000', L, 1.3)
                el(0, 0, 54, 87, '#0000', '#96350c', 2)
                el(0, 0, 58, 92, '#0000', '#753920', 7)
                el(0, 0, 58, 92, '#0000', c, 4)
                for (const d of D)
                  at(
                    0,
                    0,
                    0,
                    () => {
                      for (let j = 1; j <= 6; j++) {
                        const a = j * 0.254
                        at(sin(a) * 58, -cos(a) * 92, a, () => {
                          polygon(
                            [
                              [-6, 0],
                              [0, -5],
                              [6, 0],
                              [0, 5],
                            ],
                            shine(-5, 10),
                            1.4,
                            ink,
                          )
                        })
                      }
                      const ang = 0.45 + 0.45 * sin(11 * t + i + d)
                      star(58 * cos(ang), -92 * sin(ang), 16, 0.91)
                    },
                    d,
                    1,
                  )
                jewel(0, -92, 21, c)
                for (const d of D) star(58 * d, 0, 24, 0.83)
              })
            })
          jewel(0, 0, 53 * j, '#3ef3ff')
        },
        k,
      )
    })
    flash(296, 264, 0.464, 0.231, W, 0.87)
    finish(G, 296, 264)
  }
  function scales() {
    open(G)
    stage(() => {
      const k = q(0.1, 0.35),
        a = q(0.25, 0.5)
      at(296, 390 + 66 * (1 - k), 0.067 * sin(11 * t), () => {
        for (const d of D)
          at(
            0,
            0,
            0,
            () => {
              shape(
                'M0 48Q66 -10 189 22L167 -93Q63 -115 0 -54Z',
                grad(-97, 143, '#60112e', '#da3231', '#751836'),
                ink,
                4,
              )
              shape(
                'M0 34Q59 -12 180 9L168 -115Q55 -145 0 -53Z',
                grad(-134, 156, L, '#ffd989', '#b46628'),
                ink,
                3,
              )
              for (let j = 0; j < 8; j++)
                path(
                  arc((h) => [h * 175, 25 - h * 23 - 21 * sin(pi * h) - j * 6]),
                  1,
                  '#864217',
                  0.78,
                )
            },
            d * k,
            1,
          )
        for (let j = -2; j <= 2; j++)
          at(
            0,
            0,
            j * 0.43 * a,
            () => {
              const c = pick(['#e43e3a', '#2d94b1', '#bd6321', '#4d9473', '#9c4191'], j + 2)
              box(-41, -245, 82, 216, 7, shine(-245, 216), 3, ink)
              box(-36, -239, 72, 204, 5, grad(-239, 170, c, '#191d3f', c), 1, L)
              for (const d of D)
                at(
                  0,
                  0,
                  0,
                  () => {
                    path(
                      [
                        [0, -233],
                        [18, -233],
                        [30, -221],
                        [30, -132],
                      ],
                      1.25,
                      G,
                      0.83,
                    )
                    disc(24, -227, 3.1, G)
                    disc(24, -158, 3.1, G)
                  },
                  d,
                  1,
                )
              jewel(0, -192, 31, c)
              for (let i = 0; i < 5; i++)
                path(
                  [
                    [-19, -141 + 14 * i],
                    [19, -141 + 14 * i],
                  ],
                  2,
                  G,
                  0.82,
                )
              star(-30, -239, 16, 0.96)
            },
            a,
          )
        for (const d of D)
          at(
            0,
            0,
            0,
            () => {
              shape(
                'M0 0Q78 -50 199 -24L167 -113Q52 -149 0 -61Z',
                grad(-123, 123, L, '#ffd580', '#fff4cc'),
                ink,
                2.3,
              )
              for (let i = 1; i < 7; i++)
                for (let j = 0; j < 12; j++) {
                  if (r(i + j * 8) < 0.17) continue
                  path(
                    arc((h) => {
                      const f = (j + h * 0.73) / 12
                      return [
                        14 + 148 * f,
                        4 - 22 * f - 25 * sin(f * pi) - i * 9 + 1.4 * sin(h * 19),
                      ]
                    }, 10),
                    1.49,
                    '#672e14',
                    0.74,
                  )
                }
              path(
                arc((f) => [16 + 138 * f, -67 - 27 * f - 18 * sin(f * pi)]),
                3,
                '#8a2615',
                0.79,
              )
              flecks(35, -92, 101, 47, 3, 72, 0.16)
            },
            d * k,
            1,
          )
        for (let j = 0; j < 5; j++) {
          const u = (t - 0.116 - j * 0.039) * 3.5
          if (u > 0 && u < 1)
            at(
              0,
              0,
              0,
              () =>
                shape(
                  'M0 0Q74 -79 161 -39L149 -108Q60 -160 0 -61Z',
                  grad(-123, 128, L, '#ffe3ac'),
                  '#90511d',
                  2,
                ),
              cos(pi * u),
              1 + sin(pi * u) * 0.32,
            )
        }
        jewel(0, 25, 24, C)
      })
    })
    flash(296, 178, 0.414, 0.25, G, 0.62)
    finish(G, 296, 207)
  }

  const drawings = {
    何度でも: pawBlades,
    負けない2倍: endlessKnot,
    先駆け: banner,
    追い打ち: hammer,
    実りの歌: fruitTree,
    大にぎわい: lanterns,
    遠吠え: howlingWolf,
    連携: chainLinks,
    引き比べ: scales,
  }
  drawings[skill]()
}
