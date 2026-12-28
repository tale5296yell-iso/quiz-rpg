import { at as pick } from '../../../game/array.ts'
import type { Point } from '../isoBrush.ts'
import type { AllyBrush, Color } from './brush.ts'

const pi = Math.PI,
  tau = pi * 2
const { sin, cos, max } = Math
export function drawTools(brush: AllyBrush, skill: '開く本' | '直し屋') {
  const {
    skillX,
    gold,
    ice,
    pale,
    cl,
    t,
    g,
    plus,
    paint,
    grad,
    polygon,
    disc,
    ring,
    glitter,
    star,
    shoot,
    arc,
    path,
    streak,
    glow,
    s,
    r,
  } = brush
  function openbook() {
    const rise = s(t / 0.19),
      open = s((t - 0.105) / 0.205),
      vanish = s((t - 0.56) / 0.185),
      magic = s((t - 0.23) / 0.16)
    const y = 315 + 84 * (1 - rise) - 14 * sin(t * 11) - 36 * vanish
    const amber = '#ef972f',
      ink = '#71322b'
    function glyph(x: number, y: number, d: number, i: number, a: number) {
      paint(() => {
        g.translate(x, y)
        g.rotate(0.24 * sin(i + 9 * t))
        g.globalAlpha *= a
        glow(0, 0, d * 1.9, d * 1.9, cl, 0.62)
        const lines: Point[][] = [
          [
            [0, -1],
            [0.58, 0],
            [0, 1],
            [-0.58, 0],
            [0, -1],
          ],
          [
            [0.55, -1],
            [-0.5, -0.45],
            [0.5, 0.3],
            [-0.4, 0.95],
          ],
          [
            [-0.55, -0.5],
            [0, -1],
            [0.5, -0.47],
            [0, 0.12],
            [-0.56, 0.46],
            [0, 0.89],
            [0.48, 0.52],
          ],
          [
            [0, 1],
            [0, -0.95],
            [-0.5, -0.4],
            [0.5, 0.4],
            [0.55, -0.7],
          ],
        ]
        const glyphLines: Point[][] = [
          pick(lines, i % 4),
          i % 2
            ? [
                [-0.7, 0.16],
                [0.58, -0.21],
              ]
            : [
                [0, -1.25],
                [0, 1.25],
              ],
        ]
        for (const line of glyphLines) {
          const p = line.map<Point>(([x, y]) => [x * d, y * d])
          path(p, 3, cl, 0.85)
          path(p, 1.55, '#fffce2', 1)
        }
      })
    }
    if (t > 0 && t < 0.75)
      paint(() => {
        g.globalAlpha *= s(t / 0.11) * (1 - vanish)
        g.translate(296 - (1 - open) * 77, y)
        g.rotate(-0.32 * (1 - open) - 0.067 * cos(t * 9))
        const k = 0.59 + 0.45 * rise - 0.04 * open - 0.26 * vanish
        g.scale(k, k)
        glow(0, -30, 290, 230, '#170c28', 0.8)
        plus(() => {
          glow(0, -20, 268, 207, cl, 0.33)
          glow(0, 0, 190, 140, amber, 0.4)
        })
        g.lineJoin = 'round'
        const a = 0.138 + 2.88 * (1 - open) + 0.025 * sin(20 * t)
        function leaf(
          side: number,
          ang: number,
          thick: number,
          cover: boolean,
          id: number,
          turned = 0,
        ) {
          const c = cos(ang),
            sn = sin(ang)
          function project(u: number, v: number, h = thick): Point {
            const l = u * (cover ? 160 : 149),
              curl = cover ? 0 : sin(pi * u) * ((18 + 19 * turned) * open + 4)
            const x = side * (l * c - (h + curl) * sn),
              z = l * sn + (h + curl) * c
            const b = v * (cover ? 117 : 108),
              q = 1 + b * 0.0011 + z * 0.0005
            return [x * q + 0.06 * z, (b * 0.704 - z * 0.716) * q]
          }
          function edge(v: number, h = thick, x = 0, end = 1) {
            return arc((f) => project(x + (end - x) * f, v, h), 18)
          }
          const pts = edge(-1).concat(edge(1).reverse())
          if (thick < 0) {
            const depth = cover ? 9 : 18
            const lower = edge(1, thick - depth)
            polygon(
              edge(1).concat(lower.reverse()),
              cover ? '#472034' : '#b87c42',
              1.6,
              cover ? '#2c101c' : '#754120',
            )
            polygon(
              [
                project(1, -1),
                project(1, 1),
                project(1, 1, thick - depth),
                project(1, -1, thick - depth),
              ],
              cover ? '#581a25' : '#e1aa5b',
              1.3,
              '#4b241e',
            )
            for (let j = 2; j < depth; j += 3)
              path(edge(1, thick - j), 1, cover ? gold : '#ffe8a6', 0.85)
          }
          const d = g.createLinearGradient(...project(0, 0), ...project(1, 0))
          const palette = cover
            ? ['#2a1124', '#5d203a', '#902d38', '#420f20']
            : ['#9c6136', '#e7bd78', '#fff3c6', '#ffe6a2', '#dca353']
          palette.forEach((c, i) => {
            d.addColorStop(i / (palette.length - 1), c)
          })
          polygon(pts, d, cover ? 3 : 1.1, cover ? '#edac48' : '#af773b')
          const line = (p: Point[], l: number, col: string, op = 1) =>
            path(
              p.map(([x, y]) => project(x, y)),
              l,
              col,
              op,
            )
          const rim = (w: number, l: number, col: string) =>
            path(
              [
                ...edge(-1 + w * 1.4, thick, w, 1 - w),
                ...edge(1 - w * 1.4, thick, w, 1 - w).reverse(),
                project(w, -1 + w * 1.4),
              ],
              l,
              col,
              1,
            )
          if (cover) {
            rim(0.034, 3, gold)
            rim(0.08, 1, '#ffde7e')
            for (const v of [-1, 1])
              for (const u of [0, 1]) {
                const b = u ? -0.25 : 0.25
                polygon(
                  [
                    project(u, v),
                    project(u + b, v),
                    project(u + b * 0.46, v * 0.87),
                    project(u, v * 0.65),
                  ],
                  grad(-80, 160, '#fff3b5', '#b16618', '#ffcf76'),
                  1.6,
                  '#fff5ce',
                )
                disc(...project(u + b * 0.3, v * 0.91), 3, '#72301f', 1, gold)
              }
            for (let i = 0; i < 4; i++)
              line(
                arc(
                  (f) => [
                    0.52 + (0.28 - 0.03 * i) * cos(tau * f),
                    (0.41 - 0.04 * i) * sin(tau * f),
                  ],
                  60,
                ),
                i % 2 ? 1 : 2,
                gold,
              )
            for (let j = 0; j < 8; j++)
              line(
                [
                  [0.52, 0],
                  [0.52 + 0.29 * cos((j * pi) / 4), 0.42 * sin((j * pi) / 4)],
                ],
                1.2,
                gold,
              )
            polygon(
              [project(0.52, -0.58), project(0.64, 0), project(0.52, 0.58), project(0.4, 0)],
              '#3e0d23',
              3,
              gold,
            )
            disc(...project(0.52, 0), 13, '#114666', 3, gold)
            glow(...project(0.52, 0), 12, 12, ice, 0.83)
            star(...project(0.5, -0.052), 15, 0.85)
            return
          }
          rim(0.064, 1.1, '#bb702a')
          rim(0.083, 0.7, '#af532b')
          for (let j = 0; j < 13; j++) {
            const v = -0.69 + j * 0.116
            if (id === 1 && j < 8) continue
            for (let f = 0.135; f < 0.805; ) {
              const h = r(31 * j + id + Math.floor(100 * f))
              path(edge(v, thick, f, f + 0.03 + h * 0.075), j % 4 === 0 ? 2.7 : 1.8, ink, 0.73)
              f += 0.067 + h * 0.075
            }
          }
          if (id === 1) {
            for (const z of [0.31, 0.286, 0.23])
              line(
                arc((f) => [0.5 + z * cos(f * tau), -0.28 + z * 1.32 * sin(f * tau)]),
                1.7,
                ink,
              )
            line(
              arc((f) => [0.5 + 0.28 * cos(f * tau * 3), -0.28 + 0.37 * sin(f * tau * 3)], 7),
              1.6,
              ink,
            )
            glow(...project(0.5, -0.28), 28, 20, cl, 0.53)
          }
          for (const v of [-0.78, 0.78])
            for (const x of [0.13, 0.87])
              polygon(
                [
                  project(x, v - 0.08),
                  project(x + 0.04, v),
                  project(x, v + 0.08),
                  project(x - 0.04, v),
                ],
                ink,
              )
        }
        leaf(1, 0.14, -20, true, 0)
        leaf(1, 0.14, -1, false, 1)
        if (a < pi * 0.5) leaf(-1, a, -20, true, 0)
        leaf(-1, a, -1, false, 2)
        if (a >= pi * 0.5) leaf(-1, a, -20, true, 0)
        for (let j = 0; j < 5; j++) {
          const z = (t - 0.205 - j * 0.057) / 0.177
          if (z > 0 && z < 1) leaf(1, 0.14 + 2.86 * s(z), 0, false, 3 + j, sin(pi * z))
        }
        plus(() => {
          glow(0, -38, 120, 145, cl, 0.43 * magic)
          glow(0, 2, 18, 106, gold, 0.46 * magic)
          for (let i = 0; i < 13; i++) {
            const x = (r(2 * i) - 0.5) * 360,
              h = 85 + 140 * r(i + 12)
            streak(
              [
                [x * 0.37, 28],
                [x * 0.6, -h * 0.48],
                [x, -h],
              ],
              5 + 10 * r(i + 5),
              cl,
              magic * (0.06 + 0.09 * cos(14 * t + i) ** 2),
            )
          }
        })
      })
    for (let i = 0; i < 28; i++) {
      const z = (t - 0.22 - 0.315 * r(i + 30)) / 0.28
      if (z > 0 && z < 1) {
        const x = (r(i) - 0.5) * 220
        glyph(
          296 + x * (1 + 0.69 * z) + 21 * sin(z * 6 + i),
          y - 5 - z * (114 + 132 * r(i + 70)),
          5 + 6 * r(i + 12),
          i,
          sin(z * pi),
        )
      }
    }
    plus(() => glitter(296, 232, 380, 287, 47, cl, magic * (1 - s((t - 0.55) / 0.25))))
    for (let i = 0; i < 2; i++) {
      const impact = 0.72 + i * 0.08,
        z = (t - impact) / 0.28 + 1,
        h = i ? 1075 : 950,
        d = i ? 1 : -1
      function flight(f: number): Point {
        if (f < 0.49) {
          const u = f / 0.49
          return [296 + d * (57 + 221 * (1 - (1 - u) ** 2)), 270 + 355 * u * u - 45 * sin(u * pi)]
        }
        const u = (f - 0.49) / 0.51
        return [296 + d * (278 - 130 * u ** 5), 625 + (h - 625) * sin((u * pi) / 2)]
      }
      plus(() => {
        shoot(flight, z, cl, 2.1, 0.36)
        shoot(
          (f) => {
            const [x, y] = flight(f)
            return [x + 12 * sin(f * 18) * sin(pi * f), y + 8 * cos(18 * f) * sin(pi * f)]
          },
          z,
          gold,
          0.72,
          0.43,
        )
        const w = (t - impact) / 0.18
        if (w >= 0 && w < 1) {
          const [x, y] = flight(1)
          glow(x, y, 142, 66, cl, 0.51 * (1 - w))
          star(x, y, 45, 1 - w)
          ring(x, y, 18 + 147 * s(w), 9 + 60 * s(w), gold, 1 - w, 2)
          glitter(x, y, 240, 96, 28, gold, 1 - w, 2)
        }
      })
    }
  }
  function repair() {
    const alpha = s(t / 0.105) * (1 - s((t - 0.62) / 0.15)),
      lock = s((t - 0.075) / 0.137),
      spin = 2.1 * t + 4.42 * s((t - 0.2) / 0.47)
    const brass = '#f4a132',
      deep = '#241218'
    function gear(x: number, y: number, m: number, angle: number, steel: boolean) {
      paint(() => {
        g.translate(x, y)
        const R = m * 5,
          rc = R - 7
        const polar = (a: number, d: number): Point => [cos(a) * d, sin(a) * d]
        const bright = steel ? '#e4ffff' : '#fff7b6',
          metal = steel ? '#758fa3' : '#bb6624',
          shade = steel ? '#162236' : '#532414'
        function shine(a: number) {
          const d = g.createLinearGradient(...polar(a, -R), ...polar(a, R))
          ;[metal, bright, metal, shade, metal, bright, metal, shade, metal].forEach((c, i) => {
            d.addColorStop(i / 8, c)
          })
          return d
        }
        const face = shine(1.03),
          inset = shine(-0.86)
        const teeth: Point[] = [],
          spokes = m === 20 ? 8 : 6
        for (let j = 0; j < m; j++)
          for (const [z, q] of [
            [-0.5, -6.2],
            [-0.27, -6.2],
            [-0.17, 5.1],
            [-0.135, 5.75],
            [0.135, 5.75],
            [0.17, 5.1],
            [0.27, -6.2],
          ] as const)
            teeth.push(polar(angle + ((j + z) * tau) / m, R + q))
        const holes = Array.from({ length: spokes }, (_, j) => {
          const project = (u: number, d: number) => polar(angle + ((j + 0.5 + u) * tau) / spokes, d)
          return [
            ...arc((f) => project((f - 0.5) * 0.76, R * 0.74 - 4), 8),
            ...arc((f) => project((0.5 - f) * 0.49, R * 0.38), 6),
          ]
        })
        function metalLayer(d: number, col: Color, edge: string, w: number) {
          g.beginPath()
          for (const pts of [teeth, ...holes]) {
            g.moveTo(pick(pts, 0)[0], pick(pts, 0)[1] + d)
            for (const p of pts) g.lineTo(pick(p, 0), pick(p, 1) + d)
            g.closePath()
          }
          g.fillStyle = col
          g.fill('evenodd')
          g.strokeStyle = edge
          g.lineWidth = w
          g.stroke()
        }
        g.lineJoin = 'round'
        metalLayer(7, shade, '#110f18', 3)
        metalLayer(4, inset, shade, 2)
        metalLayer(2, metal, shade, 2)
        metalLayer(0, face, bright, 1.15)
        for (const [d, l, c] of [
          [rc - 3, 2, shade],
          [rc - 4, 1, bright],
          [R * 0.74, 2, shade],
          [R * 0.74 + 2, 1, bright],
        ] as const)
          ring(0, 0, d, d, c, 1, l)
        for (let j = 0; j < m * 2; j++) {
          const a = angle + (tau * j) / (m * 2)
          path([polar(a, R * 0.74 + 3), polar(a, rc - 5)], 1.2, shade, 0.74)
        }
        for (let j = 0; j < spokes; j++) {
          const a = angle + (j * tau) / spokes
          path([polar(a, R * 0.28), polar(a, R * 0.7 - 4)], 3, shade, 0.72)
          path([polar(a, R * 0.28), polar(a, R * 0.7 - 4)], 1, bright, 0.9)
          const [x, y] = polar(a, R * 0.79)
          disc(x, y, 3.5, inset, 1, shade)
          path(
            [
              [x - 1.4, y + 1],
              [x + 1.4, y - 1],
            ],
            1.1,
            deep,
            1,
          )
        }
        disc(0, 0, R * 0.34, inset, 2, shade)
        disc(0, 0, R * 0.29, face, 1, bright)
        disc(0, 0, R * 0.215, deep, 2, shade)
        polygon(
          arc((f) => polar(f * tau + angle, R * 0.163), 6),
          inset,
          1,
          bright,
        )
        disc(0, 0, R * 0.094, '#102d42', 1.5, shade)
        plus(() => {
          glow(0, 0, R * 0.17, R * 0.17, ice, lock * 0.88)
          glow(0, 0, R * 0.44, R * 0.44, cl, s((t - 0.35) / 0.24) * 0.66)
          star(
            ...polar(angle + (Math.round(((4.21 - angle) * m) / tau) * tau) / m, R + 3),
            17,
            0.44 + 0.42 * sin(27 * t + m),
          )
        })
      })
    }
    if (alpha > 0)
      paint(() => {
        g.globalAlpha *= alpha
        g.translate(283, 291 + 17 * (1 - lock))
        g.rotate(0.11 - 0.35 * t)
        const k = 0.69 + 0.31 * s(t / 0.17) - 0.32 * s((t - 0.57) / 0.19)
        g.scale(k, k)
        glow(0, 0, 266, 231, '#111021', 0.92)
        plus(() => {
          ring(0, 0, 178, 178, brass, 0.5, 2)
          ring(0, 0, 182, 182, brass, 0.4)
          for (let i = 0; i < 80; i++) {
            const a = (i * tau) / 80 - spin * 0.33
            path(
              [
                [183 * cos(a), 183 * sin(a)],
                [(i % 5 ? 188 : 198) * cos(a), (i % 5 ? 188 : 198) * sin(a)],
              ],
              i % 5 ? 1 : 2,
              gold,
              0.6,
            )
          }
        })
        gear(0, 0, 20, spin, false)
        for (const [phi, m, steel] of [
          [-0.81, 12, true],
          [2.65, 14, true],
          [0.64, 10, false],
        ] as const) {
          const d = 100 + 5 * m + 100 * (1 - lock) - 1.3 * Math.exp(-((t - 0.21) ** 2) / 0.0002)
          gear(cos(phi) * d, sin(phi) * d, m, phi + pi + (pi + (phi - spin) * 20) / m, steel)
          if (t > 0.184)
            plus(() => {
              const x = cos(phi) * 100,
                y = sin(phi) * 100
              glow(x, y, 40, 40, brass, 0.62)
              star(x, y, 29, 0.67 + 0.31 * sin(78 * t + phi))
              for (let i = 0; i < 26; i++) {
                const z = (t * 6 + r(i)) % 1
                if (z > (t - 0.184) * 6) continue
                const a = phi + 1.57 + 0.91 * (r(i + 28) - 0.5) + (i % 6 ? 0 : pi),
                  l = 45 + 103 * r(i + 13)
                const project = (v: number): Point => [
                  x + l * v * cos(a),
                  y + l * v * sin(a) + 52 * v * v,
                ]
                streak(
                  arc((f) => project(max(0, z - 0.136 * f)), 5),
                  1.75,
                  brass,
                  1 - z,
                )
                streak(
                  arc((f) => project(max(0, z - 0.105 * f)), 5),
                  0.81,
                  pale,
                  1 - z,
                )
                glow(...project(z), 5, 5, brass, 1 - z)
              }
            })
        }
      })
    plus(() => {
      for (let j = 0; j < 10; j++)
        shoot(
          (f) => {
            const a = (tau * j) / 10 + 2.5 * f,
              d = (1 - f) * 193
            return [283 + d * cos(a), 291 + d * sin(a)]
          },
          (t - 0.34 - 0.09 * r(j)) / 0.174,
          j % 2 ? ice : brass,
          0.87,
          0.43,
        )
      const z = (t - 0.575) / 0.175
      glow(283, 291, 96, 93, ice, 0.53 * s((t - 0.467) / 0.11) * (1 - s(z * 3)))
      star(283, 291, 62, s((t - 0.47) / 0.108) * (1 - s(z * 3)))
      for (let j = -1; j <= 1; j++)
        shoot(
          (f) => [
            283 + (skillX - 283) * sin(f * pi * 0.5) + j * 16 * sin(f * 14) * sin(f * pi),
            291 + 279 * f * f + j * 22 * sin(f * pi),
          ],
          z,
          j ? brass : ice,
          j ? 0.89 : 2.74,
          0.45,
        )
      const w = (t - 0.75) / 0.237
      if (w >= 0 && w < 1) {
        glow(skillX, 570, 91, 90, ice, 0.68 * (1 - w))
        star(skillX, 570, 62, (1 - w) ** 3)
        for (let j = 0; j < 2; j++) {
          const d = 45 + 41 * s(w * 1.37) + j * 6
          ring(skillX, 570, d, d, j ? gold : ice, 1 - w, 2)
        }
        for (let j = 0; j < 16; j++) {
          const a = (j * tau) / 16 + w,
            d = 43 + 48 * s(w)
          streak(
            arc((f) => [skillX + cos(a) * (d + f * 14), 570 + sin(a) * (d + f * 14)], 6),
            2.3,
            pale,
            1 - w,
          )
        }
        glitter(skillX, 563, 140, 166, 21, ice, 1 - w, 2)
      }
    })
  }

  const drawings = { 開く本: openbook, 直し屋: repair }
  drawings[skill]()
}
