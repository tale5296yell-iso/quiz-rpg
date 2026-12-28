import { at as pick } from '../../../game/array.ts'
import type { Point } from '../isoBrush.ts'
import type { AllyBrush } from './brush.ts'

const pi = Math.PI,
  tau = pi * 2
const { sin, cos, abs } = Math
export function drawFlame(brush: AllyBrush, skill: '本気' | '囲炉裏端') {
  const {
    X,
    gold,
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
    s,
    r,
  } = brush

  function plume(
    x: number,
    y: number,
    w: number,
    h: number,
    clock: number,
    id: number,
    alpha: number,
    hot = false,
  ) {
    const j = id + 38,
      ang = tau * r(j) + clock * 5
    paint(() => {
      g.translate(x, y)
      g.scale(w, h)
      g.globalAlpha *= alpha
      const side = 0.68 * sin(ang) + 0.32 * cos(ang * 1.65)
      const edge = (z: number, d: number): Point => [
        side * z ** 1.3 +
          0.44 * sin(z * 8 - ang) * sin(pi * z) +
          0.15 * sin(17 * z + ang) * z +
          d * (1 - z) ** 0.76 * (0.83 + 0.26 * cos(12 * z + ang)),
        -z,
      ]
      polygon(
        [...arc((f) => edge(f, 1), 15), ...arc((f) => edge(1 - f, -1), 15)],
        grad(
          -1,
          1,
          ...(hot
            ? ['#ffd23911', '#ffca38', '#fffbaf', '#fffcd6']
            : ['#ff4a1800', '#ff4518bf', '#ff8611', '#ffe566']),
        ),
      )
    })
  }
  function sparks(
    x: number,
    y: number,
    w: number,
    h: number,
    num: number,
    clock: number,
    z: number,
    spread = 0,
  ) {
    plus(() => {
      for (let j = 0; j < num; j++) {
        const p = (clock * (0.73 + r(3 * j) * 0.69) + r(j + 57)) % 1
        const dx = r(6 * j + 2) - 0.5,
          dy = sin(j + 6 * p)
        const xx = x + w * dx + dy * 13 + dx * p * spread,
          yy = y - h * p
        const size = 1 + r(301 + j) * 3,
          br = z * sin(pi * p)
        glow(xx, yy, size * 3, size * 3, '#ff4610', br * 0.8)
        path(
          [
            [xx, yy],
            [xx - dx * 5, yy + size * (1 + 2 * r(j + 7))],
          ],
          size * 0.68,
          j % 3 ? '#ff9920' : '#fff596',
          br,
        )
      }
    })
  }
  function bonfire(x: number, y: number, w: number, h: number, clock: number, amp: number) {
    if (amp < 0.001) return
    glow(x, y - h * 0.29, w * 1.8, h * 0.93, '#ff410d', amp * 0.59)
    for (let i = 0; i < 28; i++) {
      const q = (r(i * 7 + 52) + clock * (0.85 + 0.46 * r(i))) % 1,
        dx = r(i * 7 + 31) - 0.5
      const size = sin(pi * q) ** 0.58,
        a = amp * size
      const height = h * (1 - abs(dx) ** 1.7 * 1.68) * (0.55 + r(i + 52) * 0.6)
      const base = y - height * q ** 2 * 0.83,
        xx = x + dx * w * (1 - 0.48 * q) + 10 * sin(i + clock * 4) * q
      plume(xx, base, w * 0.18 * size, height * (0.46 + 0.27 * size), clock, i, a * 0.75)
      if (i % 2 === 0) plume(xx, base, w * 0.11 * size, height * 0.44, clock, i, a * 0.78, true)
    }
    plus(() => {
      glow(x, y - 9, w * 0.83, h * 0.37, '#ff8820', amp * 0.72)
      glow(x, y, w * 0.7, 15, '#ffb351', amp)
    })
  }
  function inferno() {
    const v = s(t / 0.26),
      burst = s((t - 0.26) / 0.16)
    const x = 235,
      y = 533,
      red = '#ff4512'
    paint(() => {
      g.beginPath()
      g.rect(0, 0, 592, 650)
      g.clip()
      glow(243, 460, 415, 369, '#cf1304', amp * 0.46)

      plus(() => {
        for (let j = 0; j < 32; j++) {
          const a = j * 2.4,
            z = (t - 0.07 * r(j)) / 0.22
          shoot(
            (f) => [x + cos(a + f) * 270 * (1 - f), y - 66 - sin(a + f) * 209 * (1 - f)],
            z,
            red,
            0.62,
            0.21,
          )
        }
        for (let j = 0; j < 5; j++) {
          ring(x, y - 66, 120 * (1 - v) + 25, 100 * (1 - v) + 25, red, v * (1 - burst) * 0.65, 1)
        }
        glow(x, y - 66, 148, 148, red, v * (1 - burst))
        star(x, y - 66, 94 * v, 1 - burst)
      })
      for (const [j, a] of brush.targets.entries()) {
        const i = j === 1 ? 0 : 0.065,
          local = t - i
        const life = s((local - 0.28) / 0.09) * s((0.91 - local) / 0.28)
        if (!life) continue
        const shock = s((local - 0.27) / 0.29)
        plus(() => {
          ring(a, 567, 124 * shock, 48 * shock, gold, life * (1 - shock), 4)
          ring(a, 567, 111 * shock, 43 * shock, red, life * (1 - shock), 7)
          for (let d = 0; d < 16; d++) {
            const dir = (tau * d) / 16
            const l = 0.3 + r(d + 8) * 0.67
            const p = (f: number): Point => [
              a + cos(dir) * 132 * f * l,
              552 - 338 * f * l + sin(dir) * 78 * f * l,
            ]
            streak(
              arc((f) => p(shock * (0.19 + 0.81 * f))),
              4,
              gold,
              (1 - shock) * life,
            )
          }
        })
        bonfire(a, 510, 114, 232 + 54 * Number(j === 1), local * 2.37 + j, life)
        sparks(a, 541, 128, 333, 76, local * 1.6, life, 130)
        plus(() => {
          for (let b = 0; b < 2; b++) {
            const z = local * 14 + pi * b
            const ribbon = arc(
              (f) => [
                a + (69 + 12 * sin(f * 6)) * cos(z + f * 6),
                579 - 239 * f + 20 * sin(z + f * 6),
              ],
              66,
            )
            thread(ribbon, b ? red : '#ff9714', life * 0.88, 1.5)
          }
          star(a, 489, 36 * life, life * 0.83)
        })
      }

      for (let j = 0; j < 55; j++) {
        const p = (t - 0.29 - r(j + 1) * 0.081) / 0.55
        if (p < 0 || p > 1) continue
        const speed = r(j * 2 + 11),
          a = (j % 3) * 151 + 84 + (r(j * 8) - 0.5) * 200 * p,
          h = 512 - (187 + 260 * speed) * p + 470 * p * p
        if (h > 524) continue
        paint(() => {
          g.translate(a, h)
          g.rotate(j + p * 6)
          const size = 2 + 7 * speed
          g.scale(size, size)
          polygon(
            [
              [-1, 0],
              [-0.6, -0.6],
              [0.4, -0.8],
              [0.9, 0.3],
              [0, 0.67],
            ],
            '#441821',
            0.15,
            '#ff8e42',
          )
          polygon(
            [
              [-1, 0],
              [-0.6, -0.6],
              [0.4, -0.8],
              [0, 0.05],
            ],
            '#d76320',
          )
        })
      }
      plus(() => {
        const l = s((t - 0.25) / 0.09) * s((0.5 - t) / 0.16)
        glow(240, 476, 555, 80, '#ff681e', l * 0.9)
        thread(
          arc((f) => [590 * f, 468 - 60 * sin(pi * f)]),
          gold,
          l,
          1.3,
        )
      })
    })
  }
  function hearth() {
    const px = 235,
      py = 412,
      open = s((t - 0.025) / 0.19),
      end = s((t - 0.61) / 0.24),
      a = open * (1 - end)
    paint(() => {
      g.beginPath()
      g.rect(0, 0, 592, 642)
      g.clip()
      glow(px, 366, 396, 335, '#b34811', a * 0.58)

      paint(() => {
        g.translate(px, py + 47 * (1 - open) - 20 * end)
        g.globalAlpha = a
        g.scale(0.75 + 0.25 * open, 0.72 + 0.28 * open)
        const corners: Point[] = [
          [-146, 0],
          [-34, -46],
          [144, -5],
          [29, 56],
        ]
        const below = corners.map<Point>(([x, y]) => [x, y + 29])
        for (const i of [2, 3]) {
          const j = (i + 1) % 4
          polygon(
            [pick(corners, i), pick(corners, j), pick(below, j), pick(below, i)],
            grad(-10, 98, '#78321c', '#5e230d', '#24101c'),
            2,
            '#4d2113',
          )
          for (const h of [7, 22])
            path(
              [pick(corners, i), pick(corners, j)].map(([x, y]) => [x, y + h]),
              1,
              '#e49548',
              0.64,
            )
        }
        polygon(corners, grad(-50, 108, '#864120', '#e0a044', '#844326', '#e0943c'), 2, '#ffcb73')
        polygon(
          corners.map(([x, y]) => [x * 0.82, y * 0.81]),
          grad(-30, 90, '#341021', '#651808', '#ffc046'),
          3,
          '#531615',
        )
        for (let i = 0; i < 43; i++) {
          const a = tau * r(i),
            d = 74 * r(i + 3) ** 0.47,
            x = d * cos(a),
            y = d * 0.36 * sin(a)
          disc(x, y, 4 + r(i + 9) * 9, r(i + 48) < 0.5 ? '#63250d' : '#ff7322', 1, '#f8b133')
        }
        for (const j of [-1, 1])
          paint(() => {
            g.rotate(0.24 * j)
            box(
              -71,
              -16,
              142,
              24,
              8,
              grad(-16, 24, '#ffcd69', '#a64d14', '#521d10', '#30121a'),
              1,
              '#db7521',
            )
            for (let i = 0; i < 11; i++)
              path(
                [
                  [i * 13 - 70, 2],
                  [i * 13 - 64, -7],
                  [i * 13 - 69, -13],
                ],
                1,
                gold,
                0.53,
              )
            for (let h = 0; h < 3; h++) ring(j * 65, -4, 6 - h, 11 - 3 * h, '#f1a94a', 0.94, 2)
          })
        bonfire(0, -8, 113, 151, 2.38 * t, a)
        sparks(0, -10, 120, 218, 92, 1.1 * t, a, 72)
        plus(() => glow(0, -47, 134, 105, '#ff9534', a * 0.38))
      })
      for (const j of brush.recipientIndices) {
        const side = j - 1,
          dt = t - (j === 0 ? 0.55 : 0.66),
          q = (dt + 0.32) / 0.34
        const flight = (f: number): Point => [
          px + (pick(X, j) - px) * f + side * 76 * sin(pi * f),
          361 + 186 * f - 177 * sin(pi * f),
        ]
        const z = s((dt + 0.04) / 0.135) * s((0.34 - dt) / 0.21)
        plus(() => {
          for (let b = 0; b < 3; b++)
            shoot(
              (f) => {
                const [x, y] = flight(f)
                return [x + sin(tau * f * 2 + b * 2) * 14, y + cos(tau * f * 2 + b * 2) * 14]
              },
              q - 0.048 * b,
              b === 0 ? '#ffc657' : '#ff6727',
              0.87,
              0.42,
            )
          glow(pick(X, j), 548, 109, 116, '#ffc03a', z * 0.8)
          ring(pick(X, j), 552, 51, 51, gold, z, 2)
          const radius = s((dt + 0.02) / 0.28)
          ring(pick(X, j), 555, 80 * radius, 80 * radius, '#ffa322', z, 1.8)
          glitter(pick(X, j), 495, 137, 200, 36, '#ffb344', z, 1.55)
        })

        paint(() => {
          g.globalAlpha = z
          g.translate(pick(X, j), 511 - 17 * z)
          for (const d of [1, -1])
            paint(() => {
              g.scale(d * z, z)
              g.rotate(0.5 - z * 0.36)
              g.beginPath()
              g.moveTo(0, 0)
              g.bezierCurveTo(4, -26, 29, -14, 37, -31)
              g.bezierCurveTo(39, -2, 21, 7, 0, 0)
              g.fillStyle = grad(-25, 31, '#edff9e', '#92ee59', '#209552')
              g.fill()
              g.strokeStyle = '#ffffbc'
              g.lineWidth = 1.3
              g.stroke()
              path(
                [
                  [0, 0],
                  [18, -8],
                  [28, -16],
                ],
                1,
                '#ffffb7',
                0.89,
              )
            })
        })
      }
    })
  }

  const drawings = { 本気: inferno, 囲炉裏端: hearth }
  drawings[skill]()
}
