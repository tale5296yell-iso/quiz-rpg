import { at as pick } from '../../../game/array.ts'
import type { Point } from '../isoBrush.ts'
import type { AllyBrush, Color } from './brush.ts'

const pi = Math.PI,
  tau = pi * 2
const { sin, cos, min, max, abs, sqrt } = Math
export function drawDefense(
  brush: AllyBrush,
  skill:
    | '星火'
    | '星拾い'
    | '星の守り'
    | '受け流し'
    | '守りの輪'
    | '大きな傘'
    | '踏ん張り'
    | '氷の心',
) {
  const {
    targets,
    source,
    gold,
    ice,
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
    clamp,
  } = brush
  const cream = '#fff7d1',
    umber = '#502138',
    sun = '#ffae3e',
    aqua = '#63edff',
    ink = '#162247',
    red = '#ff5344',
    lav = '#a97eff'
  const tr = (x: number, y: number, a: number, k: number, j: number, fn: () => void) =>
    paint(() => {
      g.translate(x, y)
      g.rotate(a)
      g.scale(k, j)
      fn()
    })
  const at = (x: number, y: number, a: number, k: number, fn: () => void) => tr(x, y, a, k, k, fn)
  const vec = (d: number, a: number): Point => [d * sin(a), -d * cos(a)]
  const phase = (a: number, b: number) => s((t - a) / (b - a)),
    visible = (a: number, b: number, c: number, d: number) => phase(a, b) * (1 - phase(c, d))
  const faded = (q: number, fn: () => void) => {
    if (q > 0)
      paint(() => {
        g.globalAlpha *= clamp(q)
        fn()
      })
  }
  const metal = (y: number, h: number) =>
    grad(y, h, '#fcee94', '#dc803b', '#fff8be', '#e9ae4b', '#ab4927', '#ffda81')
  function shape(p: string | Path2D, c: Color | null, l = 0, b = umber) {
    const h = typeof p === 'string' ? new Path2D(p) : p
    if (c) {
      g.fillStyle = c
      g.fill(h)
    }
    if (l) {
      g.lineWidth = l
      g.strokeStyle = b
      g.stroke(h)
    }
  }
  function faceted(x: number, y: number, d: number, a = 0, col = sun) {
    at(x, y, a, d / 100, () => {
      const pts = Array.from({ length: 10 }, (_, i) => vec(i % 2 ? 47 : 100, (i * pi) / 5))
      polygon(pts, metal(-100, 200), 5, umber)
      for (let i = 0; i < 10; i++) {
        const [m, n] = pick(pts, i),
          [j, k] = pick(pts, (i + 1) % 10),
          p: Point[] = [
            [0, 0],
            [m * 0.92, n * 0.92],
            [j * 0.92, k * 0.92],
          ]
        polygon(p, grad(-90, 195, ...(i % 2 ? [cream, col, '#a52f19'] : [cream, '#fff4aa', col])))
        path(p, 1.3, cream, 0.86)
      }
      path([...pts, pick(pts, 0)], 2.2, cream, 1)
      disc(0, 0, 14, '#ef8b24', 3, cream)
      star(0, 0, 22, 0.91)
    })
  }
  function punch(x: number, y: number, c: string, b: number, w = 1) {
    const q = (t - b) / 0.25
    if (q < 0 || q > 1) return
    plus(() => {
      const a = (1 - q) ** 2
      glow(x, y, 172 * w, 115 * w, c, a)
      star(x, y, 114 * w, a)
      ring(x, y, w * (28 + 165 * s(q)), w * (18 + 102 * s(q)), cream, a, 2)
      for (let i = 0; i < 27; i++) {
        const h = r(7 * i) * tau,
          d = (62 + 114 * r(i + 143)) * w,
          u = 1 - (1 - q) ** 2
        const p = (j: number): Point => [x + cos(h) * j * d, y + sin(h) * j * d * 0.8 + 65 * q * q]
        streak(
          arc((f) => p(max(0, u - (1 - f) * 0.34)), 6),
          1 + r(i) * 2,
          i % 3 ? c : cream,
          a,
        )
        glow(...p(u), 7, 7, cream, a)
      }
    })
  }
  function send(x: number, y: number, c: string, b = 0.72, where = targets) {
    plus(() =>
      where.forEach((to, j) => {
        const z = (t - b - j * 0.016) / 0.18
        if (z < -0.99 || z > 1.75) return
        shoot(
          (f) => [
            x + (to - x) * f + (to - 235) * 0.26 * sin(pi * f),
            y + (546 - y) * f * f - 31 * sin(pi * f),
          ],
          z,
          c,
          1.15,
          0.4,
        )
        const a = 1 - s(abs(1 - z) / 0.64)
        glow(to, 549, 83, 85, c, a * 0.7)
        ring(to, 549, 42 + 12 * a, 42 + 12 * a, c, a, 2)
      }),
    )
  }
  function fireworks() {
    const C = '#ff8434',
      R = '#ff4377',
      Y = 275
    plus(() => {
      shoot(
        (f) => [source + (296 - source) * f + 95 * sin(f * tau), 546 - 288 * f + 69 * sin(f * tau)],
        t / 0.32,
        C,
        1.38,
        0.37,
      )
    })
    function bloom(
      x: number,
      y: number,
      radius: number,
      start: number,
      color: string,
      count: number,
      drift: number,
    ) {
      const z = (t - start) / 0.51
      if (z <= 0 || z >= 1) return
      const e = 1 - (1 - z) ** 3
      faded(1 - s((z - 0.6) / 0.4), () => {
        plus(() => {
          glow(x, y, 1.22 * radius, 1.12 * radius, color, 0.7)
          for (let i = 0; i < count; i++) {
            const a = (i * tau) / count,
              d = radius * (0.79 + r(i) * 0.23) * (i % 2 ? 1 : 0.8)
            const curve = (f: number): Point => [
              x + cos(a) * d * f + drift * f * f,
              y + sin(a) * d * 0.85 * f + radius * 0.15 * f * f + z * z * 75,
            ]
            const col = i % 4 === 1 ? cream : i % 2 ? color : sun
            const p = arc((f) => curve(e * (1 - f * (0.94 - z * 0.75))), 13)
            streak(p, 4.8, col, 0.28)
            streak(p, 2, col, 0.97)
            streak(p, 0.8, cream, 0.93)
            const tip = curve(e)
            glow(...tip, 13, 13, col, 1)
            if (i % 4 === 1) star(...tip, 10 + sin(i + t * 15) * 4, 0.93)
            else disc(...tip, 1.9, cream)
            for (let b = 1; b <= 4; b++) {
              const u = e * (1 - r(i * b) * 0.67)
              const [m, n] = curve(u)
              disc(m + r(b) * 4, n + b * 2, 0.5 + r(i + b), col)
            }
          }
        })
      })
    }
    bloom(296, Y, 224, 0.32, R, 62, 0)
    bloom(120, 179, 101, 0.394, aqua, 21, 10)
    bloom(477, 183, 102, 0.442, '#ae92ff', 23, -12)
    const q = phase(0.326, 0.477)
    faded(visible(0.32, 0.4, 0.62, 0.8), () => {
      glow(296, Y, 120, 120, sun, 0.96)
      at(296, Y, 0.69 * (1 - q) + 0.3 * (t - 0.49), q, () => {
        for (let i = 0; i < 10; i++)
          at(0, 0, (tau * i) / 10, 1, () => {
            const h = i % 2 ? 119 : 158
            shape(
              `M0 -52 Q-19 -112 0 -${h} Q19 -112 0 -52`,
              grad(-150, 80, cream, '#ffb038', '#ff504499'),
              1.5,
              cream,
            )
          })
        faceted(0, 0, 87)
      })
    })
    punch(296, Y, cream, 0.32)
    send(296, Y, sun, 0.647)
  }
  function crescent() {
    const q = phase(0.04, 0.48),
      y = 416 - 158 * q,
      a = 0.54 - 0.76 * q,
      out = phase(0.63, 0.79)
    const Moon =
      'M-177 -42 Q-126 86 0 65 Q102 60 157 -92 C168 27 113 148 0 158 C-116 171 -186 84 -177 -42Z'
    faded(visible(0.02, 0.19, 0.663, 0.805), () => {
      plus(() => {
        glow(296, y + 90, 252, 163, lav, 0.71)
        glitter(296, y + 58, 455, 290, 58, gold, 0.85)
      })
      at(296, y + 50 * out, a, 0.45 + 0.55 * q, () => {
        shape(Moon, grad(-87, 240, '#fffddc', '#fbe583', '#d58c33', '#a54c21', '#ffcd77'), 5, umber)
        shape(Moon, null, 2.1, cream)
        shape('M-168 -8 Q-94 170 57 105 Q116 79 152 -61 Q101 80 4 73 Q-103 91 -168 -8', '#fff1a7')
        shape(
          'M-151 47 Q-69 177 59 120 Q104 99 135 44 Q92 160 -35 142 Q-109 130 -151 47',
          '#632b55',
          2,
          '#ffeaa1',
        )
        for (let i = -6; i <= 6; i++) {
          const a = i * 0.145,
            x = 157 * sin(a),
            z = 124 - 94 * (1 - cos(a)) - x * 0.12
          if (i % 2) star(x, z, 10, 0.87)
          else disc(x, z, 3.5, cream, 1.3, sun)
        }
        star(157, -92, 43, 0.93)
        star(-177, -42, 21, 0.9)
      })
      for (let i = -2; i <= 2; i++) {
        const x = 296 + i * 112 * (1 - q),
          z = 442 - 242 * q - 47 * sin(q * pi) * cos(i)
        if (q < 1)
          thread(
            arc((f) => [x + i * 36 * f, z + 55 * f * f]),
            aqua,
            q,
            0.72,
          )
        faceted(x, z, 24 + q * 11, pi * q * 2 + i * (1 - q))
      }
    })
    const p = phase(0.406, 0.567)
    faded(visible(0.4, 0.494, 0.662, 0.8), () => {
      plus(() => {
        glow(296, 209, 142, 149, sun, 0.96)
        glitter(296, 215, 270, 197, 48, gold, 0.88)
      })
      faceted(296, 211 - 12 * p, 94 * p + 0.01, 0.4 * p - 0.53)
    })
    punch(296, 208, cream, 0.47)
    send(296, 194, gold, 0.658)
  }
  function compassStar() {
    const q = phase(0.09, 0.29),
      tip = phase(0.4, 0.53),
      out = phase(0.65, 0.81),
      Y = 286 + 118 * (1 - q)
    const a = pi * (phase(0.04, 0.31) * 1.5 + phase(0.356, 0.473) * 0.5)
    plus(() => shoot((f) => [source + (296 - source) * f, 546 - 276 * f], t / 0.21, aqua, 1.4))
    faded(visible(0.09, 0.245, 0.65, 0.8), () => {
      plus(() => {
        glow(296, Y, 266, 204, aqua, 0.7)
        glitter(296, Y, 425, 328, 68, ice, 0.82)
      })
      at(296, Y, -0.21 + 0.22 * q, 0.58 + 0.42 * q + 0.12 * out, () => {
        const w = max(0.035, abs(cos(a)))
        for (const side of [-1, 1])
          at(0, 0, side * 0.78, tip, () => {
            shape(
              'M-19 -59L-32 -150L-21 -180L0 -232L21 -180L32 -150L19 -59Z',
              grad(-229, 174, '#fefce3', '#83d6ff', '#e9fcff', '#5165a3'),
              4,
              ink,
            )
            shape(
              'M0 -232L21 -180L32 -150L19 -59L0 -59Z',
              grad(-220, 157, cream, '#646ebb', '#375098'),
              2,
              cream,
            )
            shape('M-3 -184L-14 -162L-9 -111L-3 -99Z', cream)
            star(0, -232, 29, 1)
          })
        for (let i = -11; i <= 11; i += 2)
          tr(i * abs(sin(a)), 0, 0, w, 1, () =>
            disc(0, 0, 141, metal(-141, 282), 2, i % 4 === -1 ? umber : '#e7984b'),
          )
        tr(11 * abs(sin(a)), 0, 0, w, 1, () => {
          disc(0, 0, 138, metal(-139, 278), 2, cream)
          disc(0, 0, 126, grad(-115, 260, '#1e355c', '#3d7cae', '#122b69'), 4, umber)
          for (let i = 0; i < 40; i++)
            at(0, 0, (i * pi) / 20, 0.95, () => {
              if (i % 4 === 0)
                polygon(
                  [
                    [0, -112],
                    [-6, -124],
                    [0, -133],
                    [6, -124],
                  ],
                  i % 8 ? ice : sun,
                  1.4,
                  cream,
                )
              else
                path(
                  [
                    [0, -123],
                    [0, -131],
                  ],
                  2,
                  cream,
                  0.8,
                )
            })
          for (let j = 0; j < 48; j++)
            at(0, 0, (j * tau) / 48, 1, () => {
              polygon(
                [
                  [0, -118],
                  [-5, -109],
                  [0, -83],
                  [5, -109],
                ],
                j % 2 ? '#ffb1436e' : '#adf7ff75',
                0.75,
                cream,
              )
              path(
                [
                  [0, -113],
                  [0, -94],
                ],
                1.3,
                cream,
                0.67,
              )
            })
          ring(0, 0, 117, 117, sun, 1, 2)
          ring(0, 0, 107, 107, umber, 1, 3)
          ring(0, 0, 108, 108, gold, 1, 2)
          for (let j = 0; j < 5; j++)
            streak(
              arc((f) => vec(122 + j * 3, 4 * t + f * 0.64)),
              1.7,
              cream,
              0.93,
            )
          for (let j = 0; j < 150; j++) {
            const radius = 99 * Math.sqrt(r(j)),
              a = j * 47
            path([vec(radius, a), vec(radius + 7, a + 0.03)], 1, cream, 0.22)
          }
          if (cos(a) < 0)
            shape(
              'M-74 -66 Q0 -97 74 -66 Q89 41 0 92 Q-89 41 -74 -66',
              grad(-70, 164, aqua, '#276bed', ink),
              4,
              cream,
            )
          faceted(0, 0, cos(a) < 0 ? 64 : 111, -0.42 * (1 - tip))
        })
      })
    })
    punch(296, Y, aqua, 0.476)
    send(296, Y, gold, 0.667)
  }

  function parry() {
    const q = phase(0.11, 0.4),
      out = phase(0.66, 0.82),
      k = phase(0.396, 0.63)
    const x = 296 - 328 * (1 - q) + 170 * out,
      y = 324 + 101 * (1 - q) + 97 * out + 11 * sin(k * tau)
    const angle = 0.96 * (1 - q) + 0.09 * k - 0.36 * out
    const swipe = (f: number): Point => [x - 111 + 339 * f, y + 14 - 204 * f * f + 17 * sin(pi * f)]
    plus(() => {
      shoot(
        (f) => [source - 128 * sin(pi * f) + (296 - source) * f, 547 - 218 * f],
        t / 0.3,
        ice,
        1.6,
      )
      shoot((f) => [177 + 101 * f, 40 + 269 * f], (t - 0.235) / 0.163, red, 2.96, 0.63)
      for (let i = 0; i < 5; i++)
        thread(
          arc((f) => [x - 255 + f * 455, y + 44 + 8 * i - 207 * f ** 3]),
          aqua,
          amp * 0.53,
          0.67,
        )
    })
    faded(visible(0.089, 0.265, 0.67, 0.8), () => {
      at(x, y, angle, 1, () => {
        plus(() => {
          glow(88, -89, 186, 124, aqua, 0.52)
          glitter(0, -23, 411, 287, 36, aqua, 0.87)
        })
        const B = 'M-105 13 C79 26 155 -99 207 -211 Q170 -36 32 30 Q-35 59 -105 54Z'
        shape(
          B,
          grad(-177, 235, '#fffdf8', '#80dffd', '#2571bf', '#abfaff', '#557fb3', '#304a7a'),
          5,
          ink,
        )
        shape(B, null, 2.4, cream)
        shape(
          'M-106 53 Q97 63 198 -180 Q84 30 -105 31',
          grad(-157, 222, '#d2fcff', '#fffde8', '#69d8fa', '#fdfffd'),
        )
        shape('M-99 43 C48 39 131 -45 182 -143', null, 1.6, ink)
        const H =
          'M-114 1 Q-156 -12 -155 -42 Q-124 -9 -95 -11 L-74 70 Q-86 94 -133 89 Q-107 81 -106 65Z'
        for (let j = 0; j < 8; j++)
          at(-91 + j * 19, 34 - j * j * 1.1, -0.077 * j, 1, () =>
            polygon(
              [
                [0, -7],
                [7, 0],
                [0, 6],
                [-7, 0],
              ],
              gold,
              1,
              cream,
            ),
          )
        at(-110, 39, -0.24, 1, () => {
          box(-126, -13, 136, 29, 6, grad(-14, 28, '#619194', ink, '#462349'), 4, umber)
          for (let i = 0; i < 7; i++) {
            const h = -125 + i * 17
            path(
              [
                [h, -11],
                [h + 13, 12],
              ],
              5,
              '#f3aa49',
              1,
            )
            path(
              [
                [h, 13],
                [h + 13, -11],
              ],
              3,
              cream,
              1,
            )
          }
          box(-130, -16, 17, 35, 5, metal(-14, 32), 2, ink)
        })
        shape(H, metal(-40, 131), 3, umber)
        shape(H, null, 1.2, cream)
        disc(-102, 32, 24, metal(8, 51), 2, cream)
        disc(-102, 32, 16, grad(17, 31, '#f5ffff', aqua, '#4155ab', ink), 2, umber)
        star(-110, 26, 13, 0.92)
        star(207, -211, 28, 1)
      })
    })
    plus(() => {
      shoot(swipe, (t - 0.35) / 0.288, sun, 2, 0.35)
      for (let i = 0; i < 19; i++) {
        const z = clamp(k + r(i) * 0.43 - 0.09)
        const [cx, cy] = swipe(z)
        const power = r(i + 38),
          aa = sin(z * pi)
        streak(
          [
            [cx, cy],
            [cx + 17, cy - power * 46],
            [cx + 54, cy - power * 77],
          ],
          1.6,
          cream,
          aa,
        )
        glow(cx + 54, cy - power * 77, 6, 6, sun, aa)
      }
    })
    punch(279, 314, sun, 0.395, 1.22)
    send(471, 165, sun, 0.673, [source])
  }
  function wreath() {
    const inq = phase(0.05, 0.41),
      out = phase(0.635, 0.825),
      q = phase(0.419, 0.68)
    const Y = 317 + 134 * (1 - inq) + 157 * out,
      rx = 203 + 8 * q,
      ry = 134 - 68 * out
    const p = (a: number, k: number): Point => [rx * sin(a), -ry * cos(a) + k]
    const braid = (i: number, f: number): Point => {
      const a = f * tau,
        w = (i * tau) / 3 + a * 17,
        d = 16 * sin(w)
      return [(rx + d) * sin(a), -(ry + d) * cos(a) + 4 * cos(w)]
    }
    faded(visible(0.02, 0.18, 0.7, 0.89), () => {
      at(296 - 61 * out, Y, 0.79 * (1 - inq), 0.4 + 0.6 * inq, () => {
        plus(() => {
          glow(0, 0, 276, 194, '#7d47fc', 0.51)
          glitter(0, 0, 480, 289, 42, gold, 0.72)
        })
        const hues: [string, string, string][] = [
          ['#552543', '#c86932', '#ffe49c'],
          ['#533323', '#f09332', '#fff6c2'],
          ['#142439', '#299590', '#88ffdb'],
        ]
        for (let b = 0; b < 102; b++) {
          if (b / 102 > inq) break
          for (const i of [b % 3, (b + 1) % 3, (b + 2) % 3]) {
            const c = arc((f) => braid(i, min(inq, (b + 1.2 * f) / 102)), 5)
            path(c, 20, pick(hues, i)[0], 1)
            path(c, 15, pick(hues, i)[1], 1)
            path(
              c.map(([x, y]) => [x - 1.7, y - 3.1]),
              4,
              pick(hues, i)[2],
              0.97,
            )
          }
        }
        for (let i = 0; i < 3; i++) star(...braid(i, inq), 27, 1 - inq)
        for (let i = 0; i < 6; i++)
          if (inq > i / 6)
            at(...p((i * pi) / 3, 0), (i * pi) / 3, 1, () => {
              box(-17, -29, 34, 58, 8, metal(-29, 58), 3, umber)
              box(-10, -26, 20, 52, 7, '#613849', 1.1, cream)
              polygon(
                [
                  [0, -19],
                  [12, 0],
                  [0, 19],
                  [-12, 0],
                ],
                grad(-19, 38, cream, ice, '#263e83'),
                1.7,
                gold,
              )
              star(-4, -7, 9, 0.9)
            })
        if (q > 0)
          plus(() => {
            for (const dir of [-1, 1]) shoot((f) => p(f * dir * pi, 0), q, '#79ffdc', 2.1, 0.41)
          })
      })
    })
    plus(() => shoot((f) => [322 - 26 * f, 51 + 130 * f], (t - 0.197) / 0.225, red, 1.95, 0.73))
    punch(296, 183, cream, 0.42, 0.73)
    send(235, 423, '#73ffda', 0.655)
  }
  function parasol() {
    const q = phase(0.124, 0.387),
      fall = phase(0.435, 0.54),
      l = phase(0.661, 0.834)
    const y = 141 + 139 * (1 - q) + 34 * sin(fall * pi) + 196 * l,
      R = (0.095 + 0.905 * q) * (1 - l * 0.54),
      H = 1.1 - 0.11 * q - 0.16 * sin(fall * pi)
    faded(visible(0.03, 0.171, 0.678, 0.834), () => {
      at(296, y, 0.47 * (1 - q) - 0.058 + 0.05 * sin(9 * t), 1, () => {
        glow(0, 166, 298, 209, '#fb732e', 0.53)
        box(-8, -18, 16, 335, 7, metal(0, 300), 3, umber)
        for (const i of [82, 172, 249, 293]) box(-10, i, 20, 11, 4, '#8f4226', 1, gold)
        box(-13, 257, 26, 64, 9, grad(255, 70, '#651e3c', '#d6292a', '#6b1524'), 2, cream)
        for (let i = 0; i < 7; i++)
          path(
            [
              [-11, 267 + i * 7],
              [11, 262 + i * 7],
            ],
            2,
            sun,
            0.93,
          )
        tr(0, 0, 0, R, H, () => {
          const end = (a: number): Point => [244 * sin(a), 152 + 63 * cos(a)]
          const panel = (a: number, b: number, sag = 8) => {
            const [x1, y1] = end(a),
              [x2, y2] = end(b)
            return (
              'M0 0Q' +
              x1 * 0.74 +
              ' ' +
              y1 * 0.15 +
              ' ' +
              x1 +
              ' ' +
              y1 +
              ' Q' +
              (x1 + x2) * 0.5 +
              ' ' +
              ((y1 + y2) * 0.5 - sag) +
              ' ' +
              x2 +
              ' ' +
              y2 +
              'Q' +
              x2 * 0.74 +
              ' ' +
              y2 * 0.15 +
              ' 0 0Z'
            )
          }
          for (let i = 0; i < 24; i++) {
            const a = (tau * i) / 24,
              b = a + tau / 24
            shape(panel(a, b), grad(65, 151, '#21192e', '#7d1727', '#321225'), 3, umber)
            path([[0, 198], end(a)], 3, '#d88636', 1)
          }
          for (let i = -6; i < 6; i++) {
            const a = (i * pi) / 12,
              b = a + pi / 12
            shape(
              panel(a, b),
              grad(
                -5,
                220,
                ...(i % 2
                  ? ['#ffde8a', '#ec3a27', '#9e1231', '#630f29']
                  : ['#ffe3a1', '#ff7044', '#d82426', '#a80c27']),
              ),
              2,
              umber,
            )
            for (const j of [0.67, 0.71, 0.9, 0.92, 0.96]) {
              const [x, y] = end(a),
                [xx, yy] = end(b)
              const k = 1.48 * sqrt(j) - 0.48 * j
              path(
                [
                  [x * k, y * j],
                  [0.5 * (x + xx) * k, 0.5 * (y + yy) * j - 4],
                  [xx * k, yy * j],
                ],
                j === 0.71 ? 4 : 2,
                j === 0.9 ? umber : cream,
                0.95,
              )
            }
            const [x, h] = end(a + 0.13)
            at(x * 0.876, h * 0.81, -0.31 * a, 1, () => {
              for (let j = 0; j < 5; j++)
                at(0, 0, (j * tau) / 5, 1, () => shape('M0 0 Q-8 -9 0 -12 Q7 -9 0 0', cream))
              disc(0, 0, 3, red)
            })
            const [sx, sy] = end(a)
            shape(`M0 0Q${sx * 0.74} ${sy * 0.15} ${sx} ${sy}`, null, 2.5, '#ffd789')
            disc(sx, sy, 4.8, cream, 1.2, umber)
          }
          box(-23, -6, 46, 17, 7, metal(-6, 17), 2, umber)
          disc(0, -13, 11, red, 2, cream)
          star(-3, -17, 17, 1)
        })
      })
    })
    plus(() => {
      for (let j = 0; j < 70; j++) {
        const z = (t * 2.96 + r(j)) % 1,
          x = 47 + r(j * 3) * 480,
          end = 167 + 145 * abs((x - 296) / 247)
        const a = sin(z * pi) * visible(0.254, 0.437, 0.582, 0.704)
        streak(
          [
            [x + 13, 115 + z * (end - 145)],
            [x, 115 + z * (end - 107)],
            [x - 5, 127 + z * (end - 108)],
          ],
          1.55,
          aqua,
          a,
        )
      }
      for (let j = 0; j < 51; j++) {
        const z = clamp((t - 0.395 - 0.147 * r(j)) / 0.309),
          side = j % 2 ? 1 : -1
        const x = 296 + side * (173 + r(j) * 61 + 59 * z),
          yy = 298 + z * z * 167 - (39 + 92 * r(j - 7)) * sin(pi * z)
        const a = sin(z * pi)
        glow(x, yy, 8, 10, aqua, a * 0.93)
        faded(a, () => disc(x, yy, 1 + r(j + 127) * 3, cream))
      }
    })
    send(296, 335, gold, 0.668)
  }

  function roots() {
    const ent = phase(0.068, 0.382),
      st = phase(0.244, 0.533),
      out = phase(0.677, 0.845)
    const C = '#80e66e',
      y = 465 + 64 * (1 - ent) + 97 * out
    function leaf(x: number, z: number, a: number, k: number) {
      at(x, z, a, k, () => {
        shape(
          'M0 0 Q-20 -26 4 -52 Q28 -20 0 0',
          grad(-52, 52, '#fffbc3', '#8dc449', '#237055'),
          1.5,
          '#352e20',
        )
        shape('M0 0Q-1 -39 4 -52 Q27 -20 0 0', '#1c644766')
        shape('M0 0Q-1 -28 4 -50', null, 1.15, '#fff4a7')
        for (let i = 1; i <= 3; i++)
          path(
            [
              [-7, -12 * i - 5],
              [0, -12 * i],
              [8, -12 * i - 4],
            ],
            1,
            '#feffaf',
            0.67,
          )
      })
    }
    faded(visible(0.032, 0.196, 0.716, 0.883), () => {
      plus(() => {
        glow(296, 296, 275, 218, C, 0.62)
        glitter(296, 308, 399, 362, 49, C, 0.92)
      })
      for (let i = 0; i < 29; i++) {
        const a = r(i) * tau,
          j = clamp((t - 0.1 - r(3 * i) * 0.18) * 2)
        const x = 296 + (r(i + 12) - 0.5) * (145 + 370 * j)
        const v = 502 - (33 + r(i) * 125) * sin(pi * j)
        faded(sin(pi * j), () =>
          at(x, v, a + j * 5.3, 0.4 + r(i + 34) * 0.71, () => {
            polygon(
              [
                [-17, 0],
                [0, -15],
                [21, -6],
                [16, 12],
                [-10, 11],
              ],
              '#645044',
              2,
              umber,
            )
            polygon(
              [
                [-17, 0],
                [0, -15],
                [21, -6],
                [0, 3],
              ],
              '#d5b985',
            )
          }),
        )
      }
      at(296, y, 0, 0.1 + 0.83 * ent, () => {
        const branch = (fn: (z: number) => Point, w: number, z: number) => {
          if (z < 0.01) return
          const pts = arc((f) => fn(z * f), 25)
          for (const [k, c] of [
            [1.05, '#4b241f'],
            [0.9, '#995331'],
            [0.69, '#c27d3b'],
            [0.5, '#763819'],
          ] as const)
            streak(pts, w * k, c, 1)
          for (let b = -2; b <= 2; b++) {
            const q = pts.map<Point>(([x, y], i) => [
              x + w * 0.32 * b * sin((i * pi) / 25) + 2 * sin(i * 0.7),
              y + 3 * b,
            ])
            streak(q, w * 0.07, b === 1 ? '#ffe78c' : '#dd9a4f', 0.84)
          }
        }
        for (let i = -3; i <= 3; i++) {
          const a = i * 0.41
          const limb = (z: number): Point => [
            sin(a) * (186 + 27 * r(i)) * z + 16 * sin(9 * z),
            -104 - (154 + 19 * r(i)) * cos(a * 0.7) * z + 21 * sin(z * 9 + i),
          ]
          branch(limb, 24 - abs(i) * 3, st)
          for (let j = 0; j < 6; j++) {
            const q = 0.51 + j * 0.095
            const [x, h] = limb(q)
            const len = 43 + 23 * r(j + i),
              b = a + (j % 2 ? 1 : -1) * (0.73 + r(j) * 0.39)
            const twig = (f: number): Point => [
              x + sin(b) * len * f,
              h - cos(b) * len * f - 20 * f * f,
            ]
            branch(twig, 6, s((st - q + 0.19) / 0.19))
            const k = s((st - q + 0.19) / 0.24) * (1 + 0.06 * sin(t * 19 + i))
            leaf(...twig(1), b + 0.26 * sin(i + t * 13), k)
            leaf(...twig(1), b - 0.94, k * 0.82)
            leaf(...twig(1), b + 0.72, k * 0.64)
          }
        }
        for (let i = -4; i <= 4; i++) {
          const h = 43 * i
          const limb = (z: number): Point => [
            h * z + sin(i * 14 + z * 11) * 17,
            -111 + 147 * z + 14 * sin(i + z * 12) - 50 * z ** 6,
          ]
          branch(limb, 22, phase(0.04, 0.27))
          const p = limb(0.91)
          leaf(...p, 0.7 * i + 0.3, st * 0.65)
        }
        shape(
          'M-100 6 Q-12 -30 -53 -102 Q-80 -129 -88 -150 Q-24 -123 -12 -175 L19 -220 Q6 -150 78 -176 Q0 -114 57 -32 L110 3 Q31 -21 9 0 L-5 22 Q-28 -12 -100 6',
          grad(-235, 251, '#814627', '#edc066', '#874124', '#602f25', '#b87735'),
          3,
          umber,
        )
        for (let i = -4; i <= 4; i++) {
          const v = arc((z) => [
            i * (9 - 4 * sin(pi * z)) + 14 * sin(i * 0.65 + z * 7) - 7 * sin(z * pi),
            -6 - z * (117 + 34 * r(i)),
          ])
          streak(v, i % 2 ? 4.3 : 2, i % 2 ? '#492326' : '#ffca67', 0.77)
        }
        const heart = 'M0 -64 C-69 -102 -29 -151 0 -124 C29 -151 69 -102 0 -64'
        shape(heart, grad(-130, 71, '#ffbe54', '#e4231b', '#670f26'), 3, cream)
        glow(0, -96, 64, 59, sun, 0.66)
        star(-12, -120, 15, 0.9)
      })
    })
    punch(296, 419, gold, 0.27, 0.84)
    send(296, 365, C, 0.665)
  }
  function frostHeart() {
    const z = phase(0.108, 0.361),
      pulse =
        1 +
        0.075 * (Math.exp(-((t - 0.382) ** 2) * 1140) + 0.78 * Math.exp(-((t - 0.527) ** 2) * 1400))
    const scale = z * pulse * (1 - 0.48 * phase(0.694, 0.813)),
      y = 280 + 150 * (1 - z)
    function frost(x: number, y: number, a: number, size: number) {
      at(x, y, a, size / 53, () => {
        for (let i = 0; i < 6; i++)
          at(0, 0, (i * tau) / 6, 1, () => {
            path(
              [
                [0, 0],
                [0, -49],
              ],
              3,
              cream,
              0.97,
            )
            for (const j of [20, 30])
              path(
                [
                  [-11, -j - 10],
                  [0, -j],
                  [11, -j - 10],
                ],
                2.6,
                '#c2f8ff',
                0.94,
              )
            polygon(
              [
                [0, -42],
                [-4, -47],
                [0, -54],
                [4, -47],
              ],
              ice,
              1,
              cream,
            )
          })
        disc(0, 0, 6, cream)
      })
    }
    plus(() => {
      for (const d of [-1, 1])
        shoot(
          (q) => [
            source + (296 - source) * q + sin(pi * q) * d * 239,
            548 - 265 * q - 148 * sin(pi * q),
          ],
          t / 0.37,
          aqua,
          1.78,
        )
    })
    faded(visible(0.095, 0.287, 0.665, 0.846), () => {
      glow(296, y, 268, 228, aqua, 0.77)
      for (let i = 0; i < 31; i++) {
        const p = (r(i) + t * 0.76) % 1
        faded(sin(pi * p), () =>
          frost(71 + 444 * r(i + 91) + 19 * sin(t * 9 + i), 122 + p * 326, p * 2, 5 + r(i) * 13),
        )
      }
      at(296, y, 0.41 * (1 - z), scale, () => {
        const rim: Point[] = [
          [0, -92],
          [49, -139],
          [126, -137],
          [175, -97],
          [190, -18],
          [154, 39],
          [94, 96],
          [0, 178],
          [-94, 96],
          [-154, 39],
          [-190, -18],
          [-175, -97],
          [-126, -137],
          [-49, -139],
        ]
        const inner = rim.map<Point>(([x, y]) => [x * 0.76, y * 0.72])
        polygon(rim, '#16418b', 6, ink)
        const colors = ['#3279d6', '#92ffff', '#4558ab', '#2398d6', '#396dd8', '#94fdff', '#50b8ea']
        for (let i = 0; i < 14; i++) {
          const j = (i + 1) % 14,
            a = pick(rim, i),
            b = pick(rim, j),
            c = pick(inner, i),
            d = pick(inner, j)
          const col = pick(colors, i % 7)
          polygon(
            [a, b, c],
            grad(pick(a, 1), pick(b, 1) - pick(a, 1) || 1, cream, col),
            1,
            '#cffbff',
          )
          polygon([b, c, d], pick(colors, (i + 3) % 7), 1, '#c8ffff')
          polygon(
            [[0, -1], c, d],
            grad(-100, 225, pick(colors, (i + 5) % 7), '#3562bb', '#42dafa'),
            0.8,
            '#93e6fc',
          )
        }
        path([...rim, pick(rim, 0)], 3, '#e6ffff', 1)
        plus(() => {
          glow(0, -12, 124, 127, ice, 0.81)
          glitter(0, -1, 260, 180, 42, ice, 0.84)
        })
        for (let i = 0; i < 14; i++) {
          const zz = s((t - 0.28 - i * 0.013) / 0.11)
          const [x, h] = pick(inner, i)
          path(
            arc((z) => [x * z * zz + sin(z * 9) * 7, h * z * zz], 8),
            1.7,
            cream,
            zz * 0.87,
          )
          if (i % 2) star(x, h, 16, zz)
        }
        const v = phase(0.286, 0.539)
        frost(0, -1, 1.53 * (1 - v), 92 * v)
        star(-114, -116, 26, 1)
        star(0, 168, 27, 0.87)
      })
    })
    punch(296, y, aqua, 0.349, 0.84)
    faded(visible(0.57, 0.636, 0.748, 0.873), () => {
      const q = phase(0.558, 0.88)
      glow(371 + 149 * q, 204 + 218 * q * q, 51, 55, ice, 0.86)
      frost(371 + 149 * q, 204 + 218 * q * q, q * 3.3, 37 + q * 8)
    })
    send(296, y, ice, 0.689)
  }

  const drawings = {
    星火: fireworks,
    星拾い: crescent,
    星の守り: compassStar,
    受け流し: parry,
    守りの輪: wreath,
    大きな傘: parasol,
    踏ん張り: roots,
    氷の心: frostHeart,
  }
  drawings[skill]()
}
