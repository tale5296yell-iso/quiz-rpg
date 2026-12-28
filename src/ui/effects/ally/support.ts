import { at as pick } from '../../../game/array.ts'
import type { Point } from '../isoBrush.ts'
import type { AllyBrush, Color } from './brush.ts'

// 紙の繊維は毎フレーム描き直さず、全ての巻物で再利用する。
let fibre: HTMLCanvasElement | undefined
const pi = Math.PI,
  tau = pi * 2
const { sin, cos, max, abs } = Math
export function drawSupport(
  brush: AllyBrush,
  skill:
    | '早読み'
    | '傘のしずく'
    | '聞き耳'
    | '応援'
    | 'もう一押し'
    | '知恵の教え'
    | '追い風'
    | '湯けむり'
    | '起こす',
) {
  const {
    X,
    skillX,
    recipientIndices,
    source,
    gold,
    ice,
    pale,
    fire,
    steel,
    ruby,
    mint,
    brass,
    pearl,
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
    s,
    r,
  } = brush
  const ink = '#402237',
    lake = '#15bfb2',
    sea = '#142e57',
    rose = '#ff83a7'
  const clock = (a: number, b: number) => s((t - a) / (b - a))
  function local(x: number, y: number, angle: number, k: number, fn: () => void, ky = k) {
    paint(() => {
      g.translate(x, y)
      g.rotate(angle)
      g.scale(k, ky)
      fn()
    })
  }
  function shape(d: string, col: Color, line = ink, w = 2.8) {
    const p = new Path2D(d)
    g.fillStyle = col
    g.fill(p)
    if (w) {
      g.lineWidth = w
      g.strokeStyle = line
      g.stroke(p)
    }
    return p
  }
  function hgrad(x: number, w: number, ...cols: string[]) {
    const a = g.createLinearGradient(x, 0, w + x, 0)
    cols.forEach((c, i) => {
      a.addColorStop(i / (cols.length - 1), c)
    })
    return a
  }
  const metal = (x: number, w: number) =>
    hgrad(x, w, '#82401b', '#ffb731', '#fffac3', '#ed9338', '#813521', '#ffdc64', '#9d4a23')
  function el(x: number, y: number, w: number, h: number, c: Color, edge = ink, l = 2) {
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, tau)
    g.fillStyle = c
    g.fill()
    if (l) {
      g.strokeStyle = edge
      g.lineWidth = l
      g.stroke()
    }
  }
  function show(
    color: string,
    draw: (rise: number, fade: number, opacity: number) => void,
    start = 0.085,
    end = 0.76,
  ) {
    const a = clock(start, start + 0.169),
      b = clock(end - 0.16, end),
      d = a * (1 - b)
    plus(() => {
      shoot(
        (f) => [source + (296 - source) * f + 63 * sin(f * 6.28), 551 - 253 * f],
        t / 0.2,
        color,
        1.3,
      )
      glitter(296, 301, 480, 372, 81, color, d, 2)
      glow(296, 285, 270, 202, color, 0.42 * d)
    })
    if (d > 0)
      paint(() => {
        g.globalAlpha *= d
        draw(a, b, d)
      })
  }
  function ringGem(x: number, y: number, d: number, col: string) {
    disc(x, y, d, shine(y - d, d * 2), 2.3, ink)
    disc(x, y, d * 0.72, sea, 1.3, pale)
    gem(x, y, d * 0.65, col)
    star(x - d * 0.5, y - d * 0.57, d * 0.53, 0.99)
  }
  function send(x: number, y: number, color: string, when = 0.772) {
    // 空配列は回復・短縮した仲間なし。盾以外だけを早めた場合など。
    const indices = [...recipientIndices]
    if (brush.spellBoost) indices.push(3)
    indices.forEach((j, i) => {
      gift(x, y, j === 3 ? skillX : pick(X, j), when + i * 0.026, color, (j - 1) * 67)
    })
  }

  function paper(x: number, y: number, w: number, h: number, strength = 1) {
    if (!fibre) {
      fibre = document.createElement('canvas')
      fibre.width = 476
      fibre.height = 328
      const c = fibre.getContext('2d'),
        rnd = (i: number) => r(i * 21.379 + 31)
      if (!c) return
      for (let i = 0; i < 14200; i++) {
        const x = rnd(i) * 476,
          y = rnd(i + 17456) * 328,
          u = rnd(i + 28400),
          color = i % 3 ? '#662513' : '#fffbed'
        if (i < 500) {
          const size = u * 25 + 3,
            d = c.createRadialGradient(x, y, 0, x, y, size)
          d.addColorStop(0, `${color}41`)
          d.addColorStop(1, `${color}00`)
          c.fillStyle = d
          c.fillRect(x - size, y - size, 2 * size, 2 * size)
        } else {
          c.globalAlpha = 0.1 + 0.28 * rnd(i + 11400)
          c.fillStyle = color
          c.fillRect(x, y, 1 + u * u * (i % 11 ? 1.85 : 16), 0.55 + 1.45 * rnd(i + 22045))
        }
      }
    }
    const paperSurface = fibre
    paint(() => {
      g.globalAlpha *= strength
      g.drawImage(paperSurface, x, y, w, h)
    })
  }
  function sweep(x: number, y: number, w: number, h: number, angle = 0.3) {
    local(x, y, angle, 1, () => {
      box(
        -w,
        -h,
        w * 2,
        h * 2,
        0,
        hgrad(-w, 2 * w, '#fff7d000', '#fffadb40', '#fffeeaa9', '#fff9e32e', '#fffbd800'),
      )
      path(
        [
          [-w * 0.8, -h],
          [-w * 0.8, h],
        ],
        1.65,
        pale,
        0.55,
      )
    })
  }
  function curl(x: number, y: number, d: number, sz: number) {
    local(
      x,
      y,
      0,
      d * sz,
      () => {
        const vine = arc((z) => [
          cos(z * 8 - 1.55) * (18 - 16 * z),
          sin(z * 8 - 1.55) * (18 - 16 * z),
        ])
        path(vine, 3.2, brass, 0.91)
        path(
          vine.map(([x, y]) => [x - 0.5, y + 1.1]),
          1.45,
          pale,
          1,
        )
        for (let j = 0; j < 3; j++)
          local(-21 - j * 8, -13 + j * 8, 0.42 * j, 1, () => {
            shape('M0 0 Q-8 -19 -22 -9 Q-15 -1 0 0Z', shine(-13, 13), brass, 1.2)
          })
      },
      sz,
    )
  }
  function scroll() {
    const f = clock(0.225, 0.62),
      line = (u: number): Point => [
        92 + 381 * u + 29 * sin(tau * u * 2),
        338 + sin(5 * pi * u) * 29 - 37 * u + 27 * sin(u * 10 * pi),
      ]
    const [x, y] = line(f)
    show('#9ae8ff', (a) => {
      for (let i = 0; i < 4; i++)
        local(
          290,
          331 - 15 * i + 83 * (1 - a),
          -0.115 + 0.042 * i + 0.24 * (1 - a),
          0.55 + 0.45 * a,
          () => {
            const paperPath = shape(
              'M-188 -73 Q-132 -105 -11 -78 Q84 -58 183 -100 L193 91 Q95 122 0 92 Q-91 61 -192 100 Z',
              grad(-91, 200, '#fbcb76', '#fff3d6', '#f2d898', '#bc7638'),
            )
            g.clip(paperPath)
            box(
              -192,
              -105,
              385,
              230,
              0,
              hgrad(
                -192,
                385,
                '#612616a1',
                '#fdd4922e',
                '#fffcdc54',
                '#d382332b',
                '#56210992',
                '#e2a05442',
                '#9a54154d',
              ),
            )
            paper(-196, -119, 401, 235, i === 3 ? 0.57 : 0.4)
            if (i === 3) {
              for (const d of [-1, 1])
                local(
                  d * 171,
                  0,
                  0,
                  d,
                  () => {
                    path(
                      [
                        [0, -101],
                        [0, 100],
                      ],
                      3,
                      brass,
                      0.85,
                    )
                    for (const j of [-1, 1])
                      local(
                        -11,
                        j * 51,
                        0,
                        1,
                        () => {
                          curl(0, 0, 1, 0.72)
                          gem(9, 4, 6, steel)
                        },
                        j,
                      )
                  },
                  1,
                )
              for (let j = 0; j < 8; j++) {
                const y = -61 + j * 18
                for (let i = 0; i < 6; i++) {
                  const x = -147 + i * 50
                  path(
                    arc(
                      (u) => [
                        x + u * (16 + r(i + j * 41) * 24),
                        y -
                          10 * sin(((x + u * 26) / 331) * tau + pi) +
                          2.2 * sin(u * 17 + i) +
                          1.7 * cos(u * 23 + j),
                      ],
                      18,
                    ),
                    2.25,
                    '#682524',
                    0.34,
                  )
                }
              }
              sweep(-201 + 500 * f, 0, 31, 130, -0.07)
              glow(x - 273, (y - 289) * 1.5, 74, 66, '#61331a', 0.33)
            }
            for (let j = 0; j < 8; j++)
              path(
                arc((p) => [-165 + 331 * p, -62 + 18 * j - 10 * sin(p * tau)]),
                1.6,
                '#905524',
                0.28,
              )
            for (const d of [-1, 1])
              path(
                arc((p) => [-180 + 356 * p, d * 77 - 11 * sin(p * tau)]),
                3,
                brass,
                0.8,
              )
          },
          0.25 + 0.43 * a,
        )
      const pts = arc((u) => line(u * f), 150)
      streak(pts, 5.4, '#313976', 1)
      thread(pts, '#318fea', 0.85, 0.76)
      local(
        x,
        y,
        0.31 + 0.32 * cos(f * 9) - 0.2 * f,
        0.37 + 0.43 * a - 0.145 * clock(0.52, 0.612),
        () => {
          shape('M0 0 L-10 -25 L-6 -42 L6 -42 L10 -25 Z', metal(-10, 20))
          path(
            [
              [0, -3],
              [0, -23],
            ],
            2,
            ink,
            1,
          )
          disc(0, -21, 2, ink)
          const plume = shape(
            'M-4 -32 Q-68 -91 -38 -155 L-25 -149 Q-42 -181 5 -228 Q47 -257 33 -295 Q106 -252 70 -170 L54 -161 L68 -158 Q62 -112 30 -87 L43 -91 Q31 -42 0 -30Z',
            grad(-291, 249, pearl, '#c7ffff', '#58caff', '#215fbc', '#29306a'),
            ink,
            3.5,
          )
          paint(() => {
            g.clip(plume)
            box(
              -65,
              -304,
              164,
              287,
              0,
              hgrad(
                -54,
                137,
                '#24398e78',
                '#c0f6ff49',
                '#2c0c4e9d',
                '#173d9640',
                '#f1fcb633',
                '#0d266d70',
              ),
            )
            paper(-54, -298, 145, 284, 0.48)
            for (let j = 0; j < 67; j++) {
              const z = j / 67,
                xx = 49 * z * z
              for (const d of [-1, 1]) {
                const pts = arc(
                  (u) => [
                    xx + d * (73 * u + 7 * u * u),
                    -49 - z * 203 - u * (48 + 16 * r(j)) - 20 * u * u,
                  ],
                  12,
                )
                streak(
                  pts,
                  0.75 + r(j + 1) * 1.4,
                  j % 3 === 0 ? '#0e2373' : pearl,
                  j % 3 === 0 ? 0.42 : 0.6,
                )
              }
            }
            sweep(24, -300 + f * 298, 23, 125, 1.34)
          })
          shape('M0 -42 Q-4 -163 44 -256 Q3 -152 0 -42Z', pale, pearl, 1)
          for (let j = 0; j < 13; j++) {
            const w = sin(((j + 0.65) * pi) / 14),
              z = j / 12,
              xx = 34 * z * z
            for (const d of [-1, 1])
              streak(
                arc((u) => [xx + d * w * u * 36, -58 - z * 181 - 43 * w * (u + u * u * 0.36)]),
                2.2,
                d > 0 ? pearl : '#204496',
                0.8,
              )
          }
          shape(
            'M0 -42 Q-35 -63 -26 -99 L-8 -75 L0 -104 L14 -75 L33 -92 Q13 -45 0 -42Z',
            shine(-110, 75),
            ink,
            1.8,
          )
          for (let j = 0; j < 3; j++)
            box(-12 - j * 2, -38 - j * 8, 24 + 4 * j, 11, 3, shine(-38 - j * 8, 10), 1.5, ink)
          ringGem(0, -52, 12, ice)
        },
      )
      plus(() => {
        star(x, y, 28, 1)
        glow(x, y, 53, 45, ice, 0.6)
        for (let i = 0; i < 11; i++) star(...line(f * r(i + 23)), 6 + 7 * sin(34 * t + i), 0.85)
      })
    })
    send(x, y, ice)
  }
  function jellyfish() {
    const fall = clock(0.323, 0.66),
      yy = 232 + 204 * fall
    show('#5ddfff', (a) => {
      const open = (0.45 + 0.55 * a) * (1 - 0.22 * sin(pi * clock(0.21, 0.47)) + 0.09 * sin(14 * t))
      local(296, 242 + 66 * (1 - a) + 11 * sin(19 * t), 0, open, () => {
        for (let j = -3; j < 4; j++) {
          const tail = arc((f) => [
            j * 48 * (1 - 0.12 * f) + 20 * sin(9 * f + 18 * t + j) * f,
            8 + f * (189 - 25 * abs(j)),
          ])
          path(tail, 6, steel, 0.78)
          path(tail, 1.6, pale, 0.95)
          disc(...pick(tail, tail.length - 1), 6, '#6bdaf5', 1.5, pale)
        }
        el(0, 12, 167, 49, grad(-23, 77, '#26437d', '#6ee5fd', '#b77ed3'), pearl, 2)
        const hood =
          'M-178 17 C-168 -160 157 -158 178 17 Q145 61 115 22 Q87 63 58 22 Q29 65 0 22 Q-29 65 -58 22 Q-87 63 -115 22 Q-145 61 -178 17 Z'
        const crest = shape(
          hood,
          grad(-118, 160, '#f5ffff', '#8eedff', '#319dd4', '#818ded', '#fcbbec'),
          sea,
          4,
        )
        paint(() => {
          g.clip(crest)
          box(
            -181,
            -119,
            362,
            175,
            0,
            hgrad(-182, 364, '#0b204eae', '#54fff942', '#ffffff25', '#0b306980', '#553d83a4'),
          )
          for (let i = -3; i < 3; i++) {
            const seg = (p: number): Point => [
              (i + 0.5) * 57 * sin(p * pi * 0.5),
              22 - 137 * cos(p * pi * 0.5),
            ]
            streak(arc(seg), 18, '#e7ffff', 0.22)
            for (let j = 0; j < 4; j++) {
              const scallop = arc((z) => [(i + z) * 54, 5 - j * 6 + 18 * sin(z * pi)])
              path(scallop, j % 2 ? 1.1 : 2.4, pale, 0.76 - 0.14 * j)
            }
          }
          for (let j = 0; j < 95; j++)
            disc(r(j + 600) * 360 - 180, 152 * r(j + 83) - 118, 0.4 + r(j + 11) * 1.5, '#d3ffffac')
          sweep(-162 + 291 * clock(0.22, 0.57), -35, 32, 150, 0.56)
        })
        for (let j = -3; j <= 3; j++) {
          const arcPts = arc((f) => [j * 57 * sin(f * pi * 0.5), 22 - 137 * cos(f * pi * 0.5)])
          path(arcPts, 3, pale, 0.77)
          gem(j * 57, 22, 7, '#cd70ec')
        }
        el(-45, -83, 37, 10, '#ffffffb9', pale, 0)
        el(-92, -63, 13, 6, pearl, pale, 0)
        for (let j = 0; j < 19; j++)
          disc((r(j) - 0.5) * 244, -11 - r(j + 1) * 39, 2 + 5 * r(j + 10), '#ecfcffaa', 1, pale)
      })
      local(296, yy, 0, 0.4 + 0.61 * clock(0.18, 0.41), () => {
        const drop = shape(
          'M0 -119 C-19 -61 -83 -28 -83 16 A83 83 0 1 0 83 16 C83 -28 19 -61 0 -119Z',
          grad(-111, 200, '#cdfdfa', '#3673bb', '#42b8e8', '#2b66ac', '#82fbff'),
          pearl,
          4,
        )
        paint(() => {
          g.clip(drop)
          g.globalAlpha *= 0.5
          g.scale(-1, -1)
          g.drawImage(g.canvas, 0, 0, g.canvas.width, g.canvas.height, -114, -106, 228, 208)
        })
        paint(() => {
          g.clip(drop)
          box(
            -89,
            -124,
            179,
            234,
            0,
            hgrad(-83, 166, '#c5f7ff', '#1a86c888', '#a2f2ff11', '#07307988', '#75edff'),
          )
          for (let i = 0; i < 5; i++) {
            const line = arc((f) => [
              -88 + 183 * f,
              36 + i * 6 + 16 * sin(f * 7 + t * 14 + i * 0.7),
            ])
            streak(line, 1.7, pearl, 0.37)
          }
          for (let i = 0; i < 18; i++)
            ring(
              -68 + r(i) * 135,
              -21 + r(i + 3) * 83,
              1.6 + 3 * r(i + 6),
              2.2 + 3 * r(i + 6),
              pale,
              0.53,
              1.3,
            )
        })
        shape('M-9 -79 C-40 -35 -83 -3 -64 34 Q-54 -26 -9 -79 Z', pearl, pale, 0)
        shape('M-62 48 Q0 115 67 24 Q24 140 -62 48Z', '#c8ffff', pale, 0)
        el(51, 14, 6, 12, pale, pale, 0)
        star(-55, -18, 27, 1)
      })
      plus(() => {
        for (let j = 0; j < 17; j++) {
          const z = (r(j) + t * 1.72) % 1
          ring(80 + r(j + 2) * 430, 450 - 280 * z, 8, 8, ice, sin(pi * z), 2)
        }
      })
    })
    flash(296, 426, 0.63, 0.24, ice, 0.69)
    send(296, 406, ice, 0.797)
  }
  function conch() {
    const tone = '#ffa8cb'
    for (let j = 0; j < 6; j++) {
      const z = (t - 0.11 - 0.062 * j) / 0.37
      if (z <= 0 || z >= 1) continue
      plus(() => {
        const d = j < 2 ? 1 - z : z
        ring(296, 289, 111 + 185 * d, 75 + 135 * d, tone, sin(pi * z), 3.7)
        ring(296, 289, 106 + 185 * d, 70 + 135 * d, pale, sin(pi * z), 1.2)
      })
    }
    show(tone, (a, b) => {
      local(
        269,
        312 + 95 * (1 - a),
        0.24 * sin(11 * t) - 0.35 * (1 - a),
        0.93 * a * (1 - 0.14 * b),
        () => {
          const spiral = (f: number, k = 1): Point => {
            const theta = f * 12.7 - 0.83,
              d = 14 * Math.exp(2.46 * f) * k
            return [cos(theta) * d, sin(theta) * d]
          }
          for (let i = 0; i < 47; i++) {
            const u = i / 47,
              [x, y] = spiral(u),
              m = 10 + 69 * u * u
            local(x, y, u * 12.7 - 0.83, 1, () => {
              el(
                0,
                0,
                m,
                m * 0.73,
                grad(-m * 0.72, m * 1.45, '#7f3557', '#d65d5c', '#fbab6e', '#fff1c3', '#9a2843'),
                '#71323f',
                1.7,
              )
              if (i > 12)
                paint(() => {
                  g.clip()
                  box(
                    -m,
                    -m,
                    2 * m,
                    2 * m,
                    0,
                    hgrad(
                      -m,
                      2 * m,
                      '#3e132baf',
                      '#ffb37856',
                      '#ffeeca70',
                      '#ea6f4350',
                      '#79153d8b',
                    ),
                  )
                  for (let j = 0; j < 6; j++) {
                    const l = arc((f) => [
                      m * cos((f + 0.48) * pi),
                      m * 0.68 * sin((f + 0.48) * pi) - m * j * 0.058,
                    ])
                    path(l, j === 1 ? 2.4 : 1.3, j % 2 ? pale : '#9b293d', 0.67)
                  }
                  for (let j = 0; j < 8; j++)
                    disc(
                      (j - 4) * m * 0.19,
                      -m * (0.3 + 0.17 * cos((j - 4) * 0.52)),
                      m * 0.033,
                      '#8d2c45cd',
                    )
                  el(-m * 0.47, -m * 0.21, m * 0.21, m * 0.095, '#ffffd59c', pale, 0)
                })
              path(
                arc((f) => [m * cos(f * pi), m * 0.5 * sin(f * pi) + m * 0.08]),
                2,
                pale,
                0.8,
              )
            })
          }
          const lip = shape(
            'M72 -117 Q185 -158 212 -45 Q251 71 127 132 Q66 175 17 147 Q122 93 72 -117Z',
            grad(-128, 292, pale, '#ed884f', '#fff1c6', '#faad58', '#ae394c'),
            ink,
          )
          paint(() => {
            g.clip(lip)
            for (let j = 0; j < 56; j++) {
              path(
                arc((f) => [
                  72 + 85 * f + 84 * sin((pi * j) / 56),
                  -145 + 5.4 * j + 0.77 * (j - 26) * f + sin(f * 7 + j * 0.65) * 2,
                ]),
                1.2,
                j % 2 ? pale : '#ad4851',
                0.48,
              )
            }
            sweep(143 + 35 * sin(t * 11), 5, 24, 198, 0.36)
          })
          shape(
            'M108 -87 C209 -137 247 63 97 106 Q163 42 108 -87Z',
            grad(-99, 188, '#7b2647', '#370f31', '#d45479', '#ff9e81'),
            pale,
            4,
          )
          for (let j = 0; j < 8; j++)
            disc(
              119 + 56 * sin((pi * j) / 7),
              -66 + j * 23,
              6,
              j < 2 + clock(0.34, 0.57) * 6 ? gold : '#632737',
              1,
              pale,
            )
          thread(
            arc((f) => spiral(f, 0.66), 107),
            pale,
            0.8,
            0.83,
          )
          ringGem(0, 0, 19, ruby)
          star(156, 53, 31, 0.8)
        },
      )
    })
    flash(412, 298, 0.519, 0.22, tone, 0.69)
    send(422, 301, tone)
  }
  function peacock() {
    const fan = clock(0.11, 0.42),
      close = clock(0.56, 0.752),
      swish = sin(pi * clock(0.43, 0.684))
    show(lake, (a) => {
      local(296, 404 - 30 * sin(12 * t), -0.084 * cos(13 * t), 0.96 * a, () => {
        for (const pass of [0, 1])
          for (let i = -6 + pass; i <= 6 - pass; i++) {
            const dist = i / 6,
              h = (309 - 72 * dist ** 2) * (pass ? 0.66 : 1),
              w = pass ? 29 : 36
            const turn = dist * (0.095 + 1.18 * fan - 0.93 * close) + 0.05 * sin(20 * t + i * 0.8)
            local(
              0,
              0,
              turn,
              w / 36,
              () => {
                const jade = grad(-305, 298, '#a7ffd2', '#129780', '#084c72', '#11305a', '#0f2454')
                shape(
                  'M0 0 C-20 -162 -57 -254 -16 -300 Q0 -320 16 -300 C57 -254 20 -162 0 0 Z',
                  jade,
                  '#fde392',
                  1.75,
                )
                path(
                  [
                    [0, 0],
                    [0, -255],
                  ],
                  2.5,
                  gold,
                  0.94,
                )
                for (let j = 0; j < 12; j++)
                  for (const d of [-1, 1]) {
                    const k = 5 + 2 * j
                    streak(
                      arc((p) => [d * k * p, -52 - j * 14 - 28 * p * p]),
                      1.45,
                      j % 3 === 0 ? '#81efad' : '#43b3c5',
                      0.8,
                    )
                  }
                el(0, -258, 26, 42, shine(-297, 78), pale, 1.7)
                el(0, -260, 22, 33, '#2ca7b6', ink, 1.2)
                el(0, -265, 16, 24, grad(-284, 46, '#6c92ff', '#0c2762', '#181037'), mint, 2)
                el(-4, -275, 5, 7, pearl, ink, 0)
                plus(() => star(9, -282, 11 + 7 * sin(25 * t + i), 0.9))
              },
              (h / 310) * (1 - 0.215 * swish),
            )
          }
        for (const d of [-1, 1])
          local(
            0,
            0,
            0,
            d,
            () => {
              shape('M0 0 Q65 -2 123 -48 Q80 20 29 14 Q58 25 81 24 Q38 49 0 20Z', shine(-20, 64))
            },
            1,
          )
        ringGem(0, 0, 42, lake)
      })
    })
    for (const d of [-1, 1])
      plus(() =>
        shoot(
          (q) => [296 + d * 257 * sin(q * 1.5), 105 + 196 * (1 - cos(q * 1.5))],
          (t - 0.149) / 0.258,
          ice,
          1.28,
        ),
      )
    flash(296, 373, 0.54, 0.224, mint, 0.65)
    send(296, 372, mint)
  }
  function spring() {
    const loaded = clock(0.235, 0.43),
      fly = clock(0.428, 0.536),
      jolt = sin(57 * (t - 0.47)) * Math.exp(-8 * max(0, t - 0.47)) * fly
    const top = -149 + 131 * loaded - 159 * fly + 28 * jolt
    show('#f99a35', (a, b) => {
      local(296, 311 + (1 - a) * 92, 0.21 * sin(11 * t) - 0.15 * (1 - a), a, () => {
        for (const d of [-1, 1])
          local(
            0,
            0,
            0,
            d,
            () => {
              box(45, top + 23, 17, 101 - top, 5, metal(45, 17), 2, ink)
              box(39, 38, 29, 96, 7, metal(39, 29), 2, ink)
            },
            1,
          )
        const coil = (f: number): Point => [
          93 * cos(11 * pi * f),
          126 + (top - 104) * f + 19 * sin(11 * pi * f),
        ]
        for (let i = 0; i < 11; i++) {
          const pts = arc((u) => coil((i + u) / 11))
          path(pts, 23, ink, 1)
          path(pts, 19, metal(-96, 192), 1)
          if (i % 2) path(pts, 19, '#471421', 0.55)
          path(
            pts.map(([x, y]) => [x, y - 3]),
            10,
            i % 2 ? '#d38736' : '#ffe36b',
            1,
          )
          path(
            pts.map(([x, y]) => [x, y - 6]),
            3,
            pale,
            0.95,
          )
          for (let j = 0; j < 8; j++) {
            const [x, y] = pick(pts, 2 + 4 * j)
            path(
              [
                [x - 1, y + 4],
                [x + 1, y + 8],
              ],
              1.6,
              '#73281e',
              0.67,
            )
          }
          if (!(i % 2)) star(...pick(pts, 12 + Math.floor(8 * sin(t * 18 + i))), 7 + i * 0.5, 0.85)
        }
        for (const d of [-1, 1])
          local(0, d < 0 ? top : 125, 0, 1, () => {
            box(-125, -9, 250, 40, 9, metal(-125, 250), 3, ink)
            el(0, -8, 124, 22, grad(-29, 42, pale, gold, brass), ink, 3)
            el(0, -8, 111, 16, grad(-24, 33, '#7a2423', '#ae1d31', '#d94c30'), pale, 2)
            for (let i = -2; i <= 2; i++) ringGem(i * 48, 14, 9, ruby)
          })
        for (const d of [-1, 1])
          local(
            d * 120,
            114,
            d * (fly * 1.025 - 0.08),
            d,
            () => {
              shape(
                'M-22 0 L-17 -116 L-47 -116 L-30 -143 L8 -143 L23 -31 L23 1Z',
                grad(-145, 161, steel, sea, '#a3cbe3', '#254269'),
              )
              path(
                [
                  [-16, -123],
                  [-3, -136],
                  [5, -126],
                  [11, -19],
                ],
                2.4,
                ice,
                0.97,
              )
              path(
                [
                  [-6, -104],
                  [-4, -30],
                ],
                3,
                pale,
                0.7,
              )
              for (let i = 0; i < 5; i++) disc(3, -104 + i * 15, 2.5, ink, 1.4, pale)
              ringGem(0, 0, 24, ruby)
            },
            1,
          )
        if (fly > 0)
          plus(() => {
            for (const d of [-1, 1])
              for (let j = 0; j < 3; j++) {
                const x = d * (130 + j * 26)
                streak(
                  [
                    [x, -17],
                    [x, -123],
                    [x, -254 + j * 39],
                  ],
                  4 - j,
                  gold,
                  1 - b,
                )
              }
          })
      })
    })
    flash(296, 132, 0.528, 0.273, gold, 1)
    send(296, 146, gold, 0.763)
  }
  function tapestry() {
    const f = clock(0.129, 0.423),
      seal = clock(0.307, 0.493)
    show(gold, (a) => {
      local(296, 292 + 41 * (1 - a), -0.075 + 0.084 * sin(7 * t), 1, () => {
        const w = 14 + 190 * f
        paint(() => {
          box(
            -w,
            -104,
            w * 2,
            208,
            1,
            grad(-105, 210, '#df9f42', '#fff6d7', '#f4d89c', '#fff9da', '#cf8c42'),
            2,
            ink,
          )
          g.clip()
          box(
            -w,
            -104,
            w * 2,
            208,
            0,
            hgrad(
              -w,
              2 * w,
              '#401500da',
              '#dc8d3756',
              '#ffe2a900',
              '#4a220f62',
              '#e0aa6005',
              '#c5874066',
              '#391309d9',
            ),
          )
          paper(-230, -160, 460, 320, 0.73)
          for (const j of [-1, 1]) {
            box(
              -w,
              j * 95 - 8,
              2 * w,
              16,
              1,
              grad(j * 95 - 8, 16, '#8b3723', '#21636b', '#0a3746', '#4d281a'),
            )
            for (let i = -7; i <= 7; i++) {
              const v = i * 26
              path(
                [
                  [v - 13, j * 95],
                  [v, j * 101],
                  [v + 13, j * 95],
                  [v, j * 89],
                  [v - 13, j * 95],
                ],
                1.5,
                gold,
                0.93,
              )
              disc(v, j * 95, 2.2, pale)
            }
            for (const d of [-1, 1])
              local(
                j * 157,
                d * 61,
                0,
                j,
                () => {
                  curl(0, 0, 1, 1.03)
                  path(
                    [
                      [-38, 20],
                      [22, 20],
                      [22, -23],
                    ],
                    2,
                    brass,
                    0.85,
                  )
                },
                -d,
              )
          }
          for (const d of [-1, 1])
            for (const j of [84, 89])
              path(
                [
                  [-w, d * j],
                  [w, d * j],
                ],
                2,
                brass,
                0.83,
              )
          for (const d of [-1, 1]) {
            const spin = (z: number): Point => [
              d * (65 + 209 * z - 38 * sin(4 * pi * z)),
              52 * sin(z * 4 * pi) - 29 * sin(5 * pi * z),
            ]
            streak(
              arc((z) => spin(z * clock(0.224, 0.535)), 100),
              7,
              ink,
              0.91,
            )
            thread(
              arc((z) => spin(z * clock(0.27, 0.55)), 100),
              fire,
              0.9,
              0.68,
            )
            for (let j = 0; j < 15; j++)
              disc(d * (84 + 116 * r(j)), 140 * r(j + 8) - 70, 1.8 * r(j + 20) + 0.5, ink)
          }
        })
        for (const d of [-1, 1])
          local(w * d, 0, 0, 1, () => {
            box(-17, -137, 34, 274, 9, metal(-17, 34), 3, ink)
            box(
              -18,
              -109,
              36,
              218,
              4,
              hgrad(-18, 36, '#72331b', '#fbb560', '#fff9cd', '#dfab5b', '#894524'),
              1.8,
              ink,
            )
            box(
              -14,
              -102,
              28,
              204,
              4,
              hgrad(-14, 28, '#110417a5', '#a44233ae', '#311027b5', '#1a0814e8', '#6a2b255a'),
              2,
              brass,
            )
            for (let j = -6; j < 7; j++) {
              path(
                [
                  [-14, j * 14 - 8],
                  [0, j * 14 + 2],
                  [14, j * 14 - 8],
                ],
                1.7,
                gold,
                0.86,
              )
              disc(0, j * 14 - 4, 1.9, pale)
            }
            sweep(-6 + 5 * cos(t * 20), 0, 4, 104, 0)
            for (const y of [-117, 117]) {
              box(-22, y - 8, 44, 16, 3, shine(y - 8, 16), 2, ink)
              ringGem(0, y, 10, ruby)
            }
          })
        local(0, 0, -0.96 * (1 - seal), seal * (1 + 0.14 * sin(seal * pi)), () => {
          glow(6, 7, 147, 152, '#51170d', 0.92)
          disc(0, 0, 95, shine(-92, 177), 3, ink)
          disc(0, 0, 87, '#b53728', 3, pale)
          for (let j = 0; j < 20; j++)
            local(0, 0, (j * pi) / 10, 1, () => {
              shape(
                'M-18 -40 Q-17 -65 0 -83 Q17 -66 18 -40Z',
                grad(-82, 42, '#ffd56f', '#e8892c', '#b53123'),
                '#a42a23',
                1.8,
              )
            })
          for (const d of [-1, 1])
            local(
              0,
              0,
              0,
              d,
              () => {
                disc(39, -33, 17, '#eea140', 3, ink)
                disc(39, -33, 10, ink)
              },
              1,
            )
          shape(
            'M-48 -20 Q-44 -58 0 -53 Q44 -58 48 -20 L37 32 L0 62 L-37 32 Z',
            grad(-49, 112, '#fff3a0', '#ee8b34', '#fff5b0'),
            ink,
            3,
          )
          for (const d of [-1, 1])
            local(
              0,
              0,
              0,
              d,
              () => {
                shape('M9 -3 L37 -16 Q27 13 9 1Z', ink)
                shape('M3 -6 Q18 -11 36 -26 L39 -19 Q28 -9 9 -4Z', shine(-26, 22), ink, 1.3)
                disc(21, -6, 2.5, pale)
                el(14, 24, 20, 17, grad(8, 34, '#fff9cb', pale, '#c77630'), ink, 2)
                for (let j = 0; j < 3; j++) {
                  disc(18 + j * 3, 18 + j * 6, 1.4, ink)
                  path(
                    [
                      [21 + j * 3, 18 + j * 6],
                      [51, 15 + j * 11],
                    ],
                    1.4,
                    ink,
                    0.9,
                  )
                }
              },
              1,
            )
          shape('M-14 9 Q0 6 14 9 L0 21Z', ink)
          gem(0, -30, 11, ruby)
        })
      })
    })
    flash(296, 294, 0.435, 0.147, gold, 0.55)
    send(296, 293, gold)
  }
  function blueBird() {
    const fly = clock(0.125, 0.78),
      flap = sin(34 * t),
      x = 230 + 126 * fly + 218 * clock(0.55, 0.75),
      y = 381 - 185 * fly - 86 * clock(0.56, 0.75)
    show(
      mint,
      (a, b) => {
        for (const j of [-1, 0, 1]) {
          const wind = (z: number): Point => [
            x - 422 + 420 * z,
            y + 206 - 134 * z + (58 + 19 * j) * sin(z * 7 + 7 * t + j),
          ]
          plus(() => thread(arc(wind, 77), mint, 0.82, 1.9))
          streak(arc(wind, 77), 5, ice, 0.28)
        }
        local(x, y, -0.51 - 0.16 * sin(t * 10), a * (1 - 0.63 * b), () => {
          for (const d of [-1, 1])
            local(
              0,
              0,
              d * -0.07,
              1,
              () => {
                shape(
                  'M-54 -8 Q-101 -4 -213 -63 Q-163 -8 -88 7 L-52 12Z',
                  grad(-52, 70, steel, '#213670', sea),
                  ink,
                  2.4,
                )
              },
              d,
            )
          const wing = (side: number) =>
            local(
              0,
              -17,
              side === 1 ? -0.11 : 0.5,
              0.96,
              () => {
                for (let i = 0; i < 7; i++) {
                  local(-46 + i * 11, -26 + i * 3, 0.14 * i, 0.95 - 0.075 * i, () => {
                    shape(
                      'M0 0 Q-11 -56 -75 -177 Q36 -91 42 0 Z',
                      grad(-168, 183, '#25285c', '#2676c9', steel, '#3864bc'),
                      ink,
                      2.4,
                    )
                    streak(
                      [
                        [7, -26],
                        [-4, -74],
                        [-65, -164],
                      ],
                      1.5,
                      pale,
                      0.9,
                    )
                  })
                }
                const plume = shape(
                  'M-74 21 Q-123 -14 -121 -194 Q-30 -131 8 -87 Q62 -37 50 25Z',
                  grad(-186, 194, '#102655', '#255ba3', '#102856'),
                  ink,
                  3,
                )
                paint(() => {
                  g.clip(plume)
                  for (let j = 0; j < 8; j++)
                    for (let i = 0; i < 7; i++)
                      local(-95 + 23 * i, -148 + 25 * j, -0.64, 1, () => {
                        shape(
                          'M0 -22 Q-17 -2 0 21 Q17 -6 0 -22Z',
                          grad(-19, 42, '#0962ab', '#112b5d', '#3b96c2'),
                          '#123b6c',
                          1.25,
                        )
                        streak(
                          [
                            [0, -9],
                            [-2, 6],
                            [0, 17],
                          ],
                          1.2,
                          steel,
                          0.59,
                        )
                      })
                  sweep(-128 + t * 288, -90, 16, 210, -0.39)
                })
                for (let j = 0; j < 4; j++)
                  streak(
                    arc((f) => [-103 + 126 * f, -151 + 23 * j + 116 * f * f]),
                    4,
                    steel,
                    0.6,
                  )
              },
              side === 1 ? 0.27 + 0.68 * flap : 0.73 + 0.33 * flap,
            )
          wing(-1)
          shape(
            'M-111 0 Q-70 -32 21 -41 C84 -80 113 -39 126 -7 Q-3 93 -111 0 Z',
            grad(-52, 99, '#3091e1', '#19284d', '#172450', '#2e5695'),
            ink,
          )
          shape(
            'M-86 0 Q-32 54 46 17 Q65 21 99 0 Q5 76 -86 0Z',
            grad(-8, 55, pale, '#eafaff', '#7ca7ce'),
            ink,
            2,
          )
          shape(
            'M29 -14 Q87 -6 112 -24 Q85 12 53 14Z',
            grad(-25, 42, '#ff8840', '#cc332d'),
            ink,
            1.8,
          )
          disc(83, -29, 10, '#081925', 2.3, pale)
          disc(86, -32, 4, pearl)
          polygon(
            [
              [108, -26],
              [156, -19],
              [113, -8],
            ],
            gold,
            2,
            ink,
          )
          wing(1)
        })
        for (let j = 0; j < 32; j++) {
          const z = (r(j) + t * 1.66) % 1
          local(
            15 + 560 * z,
            471 - z * 256 - r(j + 83) * 127 + 31 * sin(11 * z + j),
            -1.7 + z * 5 + j,
            0.38 + r(j - 1) * 0.58,
            () => {
              shape(
                'M-22 0 Q0 -19 23 0 Q0 16 -22 0Z',
                grad(-10, 18, gold, '#91c35c', '#038b69'),
                '#2f6c5e',
                1.6,
              )
              path(
                [
                  [-20, 0],
                  [15, 0],
                ],
                1.2,
                pearl,
                0.9,
              )
            },
            cos(j + t * 12),
          )
        }
      },
      0.06,
      0.73,
    )
    send(302, 285, mint, 0.73)
  }
  function bath() {
    const pour = clock(0.28, 0.604),
      d = clock(0.22, 0.55)
    show('#ffac8d', (a) => {
      local(315, 307 + 47 * (1 - a), -0.45 * pour + 0.16, a, () => {
        const bucket = shape(
          'M-141 -41 L-111 99 Q0 153 111 99 L141 -41Z',
          hgrad(-144, 288, '#a85431', '#ffe69a', '#db8e3c', '#79391b', '#c07839'),
          ink,
          3,
        )
        paint(() => {
          g.clip(bucket)
          for (let j = -6; j <= 6; j++) {
            path(
              [
                [24 * j, -42],
                [19 * j, 116],
              ],
              2.6,
              '#662d1e',
              1,
            )
            for (let k = 1; k < 4; k++)
              path(
                arc((f) => [(24 - 5 * f) * j + 4 * k + sin(f * 14 + j), -35 + 153 * f]),
                1.2,
                brass,
                0.53,
              )
          }
          paper(-146, -41, 292, 180, 0.64)
          for (let j = -5; j < 6; j++) {
            const x = j * 21 + 10,
              y = 38 + 14 * sin(j * 5)
            for (let i = 1; i <= 3; i++) ring(x, y, i * 2.4, i * 6, ink, 0.52, 1.1)
            for (let i = 0; i < 5; i++)
              streak(
                arc((z) => [x + 5 * sin(z * 5 + j + i) + 4 * i - 8, -25 + 153 * z]),
                0.61,
                pale,
                0.43,
              )
          }
          for (const h of [-11, 73]) {
            const line = arc((f) => [300 * f - 150, h + 31 * sin(pi * f)])
            path(line, 17, ink, 1)
            path(line, 13, metal(-145, 290), 1)
            path(
              line.map(([x, y]) => [x, y - 4.3]),
              1.8,
              pale,
              0.84,
            )
            for (let j = 1; j <= 6; j++)
              disc(-148 + 43 * j, h + 31 * sin((pi * j) / 7), 3, ink, 1, pale)
          }
        })
        el(0, -41, 141, 49, shine(-94, 109), ink, 3)
        el(0, -41, 126, 38, grad(-83, 81, '#375374', '#78ddff', '#cdfbff'), ink, 2)
        for (let j = 0; j < 4; j++) ring(0, -40, 45 + j * 19, 11 + j * 5, pearl, 0.66, 1.3)
        if (pour > 0)
          paint(() => {
            g.globalAlpha *= pour
            shape(
              'M-55 -27 Q-139 -36 -137 54 Q-136 111 -201 113 Q-184 111 -175 12 Q-158 -57 -62 -50Z',
              grad(-51, 165, ice, '#61a8e5', '#b5f6ff'),
              pale,
              2,
            )
          })
      })
      for (let i = 0; i < 7; i++) {
        const a = (t * 1.28 + r(i)) % 1
        const steam = (q: number): Point => [
          160 + i * 45 + 23 * sin(q * 8 + 13 * t + i),
          272 - 202 * q,
        ]
        streak(arc(steam), 11 + 9 * sin(i + t * 10), pearl, 0.32)
        glow(...steam(a), 43, 73, pale, 0.37 * sin(a * pi))
      }
      local(313, 224 + 24 * sin(9 * t), t * 0.85, d, () => {
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 5; i++)
            local(0, 0, (tau * (i + 0.5 * j)) / 5, 1 - j * 0.36, () => {
              shape(
                'M0 0 C-86 -40 -41 -121 0 -94 C45 -124 75 -27 0 0Z',
                grad(-99, 93, pearl, j ? '#ff82ac' : '#ffb6c2', '#c03453'),
                '#a54631',
                2,
              )
              for (let k = -4; k < 5; k++) {
                streak(
                  arc((f) => [6.5 * k * sin(f * 2.3) - 4 * sin(f * 4), -18 - 67 * f]),
                  0.95 + r(k + 2) * 1.1,
                  k % 2 ? pearl : '#b82f54',
                  0.28,
                )
              }
              streak(
                [
                  [0, -14],
                  [-13, -50],
                  [-9, -78],
                ],
                3,
                pearl,
                0.8,
              )
            })
        ringGem(0, 0, 24, gold)
      })
      for (let j = 0; j < 22; j++) {
        const z = (r(j) + t * 1.84) % 1
        local(62 + 440 * r(j * 3), 425 - 311 * z, z * 7 + j, 0.15 + 0.44 * sin(pi * z), () => {
          el(0, 0, 13, 23, grad(-23, 48, pale, rose), pale, 1.4)
        })
      }
    })
    send(164, 332, rose, 0.735)
    send(370, 211, ice, 0.787)
  }
  function bell() {
    const swing = sin((t - 0.4) * 13) * (0.81 - 0.56 * clock(0.3, 0.65))
    show('#ffc151', (a) => {
      const sun = clock(0.28, 0.55),
        sy = 416 - 109 * sun
      plus(() => {
        glow(299, sy, 232, 186, gold, 0.94 * sun)
        for (let j = 0; j < 27; j++) {
          const angle = (j * tau) / 27 + t * 0.45
          polygon(
            [
              [296, sy],
              [296 + 248 * cos(angle), sy + 181 * sin(angle)],
              [296 + 240 * cos(angle + 0.1), sy + 184 * sin(angle + 0.1)],
            ],
            '#ffcc5e77',
          )
        }
        disc(296, sy, 89 * sun, '#ffe7a3')
      })
      local(296, 179 + 60 * (1 - a), swing, 0.88 * a, () => {
        el(0, -22, 29, 44, shine(-62, 87), ink, 3)
        el(0, -29, 16, 20, sea, ink, 3)
        const bell = shape(
          'M-166 185 C-82 149 -140 0 0 -18 C140 0 82 149 166 185Z',
          metal(-153, 306),
          ink,
          3,
        )
        paint(() => {
          g.clip(bell)
          paper(-165, -25, 330, 224, 0.48)
          box(
            -166,
            -24,
            332,
            216,
            0,
            grad(
              -24,
              216,
              '#fffbd5a5',
              '#a96d2221',
              '#83311568',
              '#ffdc4033',
              '#610c0177',
              '#ffe79357',
            ),
          )
          for (let j = -7; j <= 7; j++) {
            const x = j * 18
            const line = arc((z) => [x * (0.66 + 0.7 * z * z), -5 + 200 * z])
            path(line, 1.4, ink, 0.35)
            path(
              line.map(([x, y]) => [x + 1.9, y]),
              1.4,
              pale,
              0.58,
            )
          }
          for (const side of [-1, 1]) curl(side * 98, 112, side, 0.74)
          sweep(-15 - 84 * sin(t * 15), 74, 28, 206, -0.16)
        })
        for (const [y, w] of [
          [163, 133],
          [53, 92],
          [37, 85],
        ] as const) {
          const line = arc((f) => [(2 * f - 1) * w, y - 17 * sin(pi * f)])
          path(line, 11, ink, 1)
          path(line, 7, shine(y - 22, 29), 1)
        }
        for (const d of [-1, 1])
          local(
            0,
            0,
            0,
            d,
            () => {
              for (let j = 0; j < 5; j++) gem(17 + j * 18, 122 + j * j * 0.76, 6, '#85471f')
              shape(
                'M0 81 Q40 104 79 59 Q76 92 53 99 L66 101 Q48 122 0 104Z',
                shine(61, 61),
                ink,
                1.6,
              )
            },
            1,
          )
        ringGem(0, 82, 35, ruby)
        el(0, 185, 165, 37, shine(141, 78), ink, 4)
        el(0, 186, 147, 25, grad(161, 52, '#402237', '#86402d', '#e2984a'), ink, 3)
        local(0, 183, -swing * 1.82, 1, () => {
          box(-9, -6, 18, 69, 4, metal(-9, 18), 2, ink)
          ringGem(0, 63, 24, gold)
        })
      })
      for (const d of [-1, 1])
        for (let j = 0; j < 3; j++) {
          const q = clock(0.224 + j * 0.078, 0.645 + j * 0.052)
          plus(() =>
            thread(
              arc((f) => [
                296 + d * (137 + 116 * q) * cos((f - 0.5) * 1.83),
                322 + 193 * sin((f - 0.5) * 1.83),
              ]),
              gold,
              sin(pi * q),
              1.6,
            ),
          )
        }
    })
    flash(290, 329, 0.506, 0.27, gold, 0.87)
    send(298, 333, gold, 0.74)
    plus(() => {
      const a = clock(0.6, 0.756) * (1 - clock(0.78, 0.98))
      for (const i of recipientIndices) {
        glitter(pick(X, i), 505, 139, 214, 62, gold, a, 2.4)
        glow(pick(X, i), 594, 64, 74, pale, a * 0.65)
      }
    })
  }

  const drawings = {
    早読み: scroll,
    傘のしずく: jellyfish,
    聞き耳: conch,
    応援: peacock,
    もう一押し: spring,
    知恵の教え: tapestry,
    追い風: blueBird,
    湯けむり: bath,
    起こす: bell,
  }
  drawings[skill]()
}
