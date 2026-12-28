import { at as pick } from '../../../game/array.ts'
import type { Point } from '../isoBrush.ts'
import type { AllyBrush } from './brush.ts'

const pi = Math.PI,
  tau = pi * 2
const { sin, cos, abs } = Math
export function drawSky(brush: AllyBrush, skill: '星読み' | '闇隠れ') {
  const {
    targets,
    gold,
    pale,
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
    thread,
    arc,
    path,
    streak,
    glow,
    five,
    s,
    r,
    clamp,
  } = brush
  function starmap() {
    const blue = '#479fff',
      aqua = '#a0f6ff',
      amber = '#ffba46',
      ivory = '#fff9cb'
    const night = s(t / 0.21) * s((0.91 - t) / 0.36),
      appear = s((t - 0.04) / 0.21),
      fade = s((0.75 - t) / 0.24)
    const cx = 296,
      cy = 263 - 25 * s((t - 0.36) / 0.32),
      rad = 185 * (0.17 + 0.83 * appear) * (1 + 0.12 * (1 - fade))
    const phase = t * 0.71 - 1.45 * (1 - appear) ** 2
    paint(() => {
      g.globalAlpha *= night
      g.fillStyle = grad(0, 553, '#03072822', '#051035e9', '#031238fb', '#041535e4', '#0e1d4f00')
      g.fillRect(0, 0, 592, 553)
      for (let i = 0; i < 28; i++) {
        const a = i * 0.247 + t * 0.2
        glow(
          296 + 251 * cos(a),
          249 + 112 * sin(a) - 75 * cos(a),
          85 + 73 * r(i),
          54 + r(i + 2) * 61,
          i % 3 ? '#095bb4' : '#614ed2',
          0.3,
        )
      }
    })
    plus(() => {
      for (let i = 0; i < 228; i++) {
        const h = r(i + 737) * 477 + 11,
          x = r(i + 32) * 592,
          y = h - 17 * t * (1 + r(i)),
          z = night * (0.51 + 0.49 * sin(i + t * 24)) * s(y / 85)
        if (i % 13 === 0) star(x, y, 5 + 6 * r(i + 827), z)
        else glow(x, y, 1 + r(i + 7) * 2, 1 + r(i + 7) * 2, i % 5 ? aqua : ivory, z)
      }
    })
    function gem(x: number, y: number, d: number, ang: number) {
      paint(() => {
        g.translate(x, y)
        g.rotate(ang)
        glow(0, 0, d * 1.7, d * 1.7, amber, 0.63)
        five(0, 0, d, '#a26118')
        for (let j = 0; j < 5; j++) {
          polygon(
            [
              [0, 0],
              [0, -d],
              [d * 0.275, -d * 0.377],
            ],
            j % 2 ? ivory : '#ffea89',
          )
          polygon(
            [
              [0, 0],
              [0, -d],
              [-d * 0.275, -d * 0.377],
            ],
            '#ffb42b',
          )
          g.rotate(tau / 5)
        }
        disc(0, 0, d * 0.14, ivory)
      })
    }
    paint(() => {
      g.translate(cx, cy)
      g.scale(rad / 185, rad / 185)
      g.globalAlpha *= appear * fade
      const pol = (d: number, a: number): Point => [d * cos(a), d * sin(a)]
      glow(0, 0, 249, 249, '#03163f', 1)
      disc(0, 0, 185, '#061c3ac9', 2, '#be863a')
      disc(0, 0, 160, '#042252', 1.6, gold)
      glow(0, 0, 166, 166, '#1076bb', 0.52)
      for (let j = 0; j < 8; j++) {
        const a = phase + (j * pi) / 8
        const globe = arc((f) => [155 * cos(a) * cos(f * tau), 155 * sin(f * tau)], 90)
        path(globe, 1, aqua, 0.21)
      }
      for (let j = -3; j <= 3; j++)
        ring(0, j * 38, Math.sqrt(155 ** 2 - (j * 38) ** 2), 7, aqua, 0.22)
      for (const [d, w] of [
        [191, 0.9],
        [182, 2],
        [165, 0.85],
        [154, 1],
        [136, 0.6],
      ] as const)
        ring(0, 0, d, d, d < 160 ? aqua : gold, 0.85, w)
      for (let j = 0; j < 144; j++) {
        const a = phase + (j * tau) / 144
        if (j % 12 === 0) {
          const [x, y] = pol(174, a)
          disc(x, y, 11, '#052448', 1, gold)
          if (j % 3 === 0) gem(x, y, 9, a)
          else {
            disc(x, y, 6, gold)
            disc(x + 2.2, y - 1.4, 5, '#052448')
          }
        } else path([pol(j % 3 ? 177 : 169, a), pol(181, a)], j % 3 ? 1 : 1.7, gold, 0.93)
      }
      for (let j = 0; j < 3; j++)
        paint(() => {
          g.rotate(-0.48 + j * 1.05 + 0.22 * sin(4 * t))
          const w = 239 - j * 17,
            h = 41 + 12 * j + 20 * sin(j + t * 6)
          ring(0, 0, w, h, j === 0 ? gold : aqua, 0.72, 1.3)
          ring(0, 0, w + 4, h + 4, j === 0 ? gold : blue, 0.48, 0.8)
          const a = j * 2.1 + t * 5
          thread(
            arc((f) => [(w + 2) * cos(a - 0.83 + f * 0.83), (h + 2) * sin(a - 0.83 + f * 0.83)]),
            j ? blue : gold,
            0.8,
            1.1,
          )
          const x = (w + 2) * cos(a),
            y = (h + 2) * sin(a)
          glow(x, y, 25, 25, j ? blue : gold, 0.93)
          star(x, y, 15, 1)
        })
      paint(() => {
        g.rotate(-0.13 + t * 0.27)

        const stars: Point[] = [
          [-128, 0],
          [-95, -37],
          [-54, -41],
          [-9, -27],
          [71, -66],
          [105, -13],
          [25, 23],
          [-9, -27],
        ]
        for (let i = 1; i < stars.length; i++) {
          const [x, y] = pick(stars, i - 1),
            [p, q] = pick(stars, i),
            z = s((t - 0.105 - 0.035 * i) / 0.065)
          if (z > 0) {
            const line = arc((f) => [x + (p - x) * z * f, y + (q - y) * z * f], 14)
            path(line, 2, ivory, z)
            thread(line, blue, 0.84, 1.7)
          }
        }
        stars.slice(0, -1).forEach(([x, y], i) => {
          const z = s((t - 0.085 - 0.035 * i) / 0.05)
          paint(() => {
            g.globalAlpha *= z
            glow(x, y, 27, 27, blue, 1)
            disc(x, y, 7, '#123072', 1.2, ivory)
            star(x, y, (15 + 4 * sin(t * 23 + i)) * z, 1)
          })
        })
      })
      const z = s((t - 0.24) / 0.19)
      paint(() => {
        g.translate(0, 64)
        g.scale(z + 0.001, z + 0.001)
        glow(0, 0, 74, 74, blue, 1)
        for (let j = 0; j < 8; j++) {
          const d = j % 2 ? 24 : 41
          polygon(
            [
              [0, -d],
              [-6, -7],
              [0, 0],
            ],
            gold,
          )
          polygon(
            [
              [0, -d],
              [6, -7],
              [0, 0],
            ],
            ivory,
          )
          g.rotate(pi / 4)
        }
        star(0, 0, 22, 1)
      })
    })
    plus(() => {
      const p = Math.exp(-(((t - 0.437) / 0.054) ** 2))
      glow(cx, cy + 61, 247, 20, gold, 0.71 * p)
      glow(cx, cy + 61, 100, 99, aqua, p)
    })
    targets.forEach((x, i) => {
      for (const j of [-1, 1]) {
        const z = (t - 0.426 - (j + 1) * 0.012) / 0.282
        const xy = (f: number): Point => {
          const a = sin(pi * f),
            h = 1 - (1 - f) ** 1.32
          return [
            296 + (x - 296) * h + ((i - 1) * 93 + j * 30 + 45) * a + 16 * j * f,
            321 + 233 * f * f - 199 * a + (i - 1) * 36 * a + j * 19 * a,
          ]
        }
        if (z > 0 && z < 1.31) {
          const pts = arc((f) => xy(clamp(z - (1 - f) * 0.34)), 42)
          plus(() => {
            thread(pts, j < 0 ? blue : amber, s(z * 9) * s((1.31 - z) * 3.8), 2.4)
            for (let k = 0; k < 28; k++) {
              const f = r(k + 17),
                [p, q] = xy(clamp(z - 0.31 * f)),
                d = f * (r(k) - 0.5) * 53
              glow(p + d, q + d * cos(k), 3, 3, ivory, s((1.23 - z) * 6) * s(z * 8) * (1 - f))
            }
          })
          const [p, q] = xy(clamp(z))
          gem(p, q, 18 * s(z * 9) * s((1.1 - z) * 9), z * 4 * j)
        }
      }
      const z = (t - 0.702) / 0.28
      if (z > 0 && z < 1)
        plus(() => {
          const a = s(z * 13) * (1 - z)
          glow(x, 554, 72, 86, amber, 0.61 * a)
          ring(x, 554, 13 + 59 * s(z * 1.68), 12 + 58 * s(z * 1.68), gold, a * 1.2, 2)
          glitter(x, 527 - z * 57, 128, 114, 26, gold, a)
          for (const j of [-1, 1]) star(x + 17 * j, 552 - 61 * s(z * 1.44), 25 * a, a)
        })
    })
  }
  function shadowhide() {
    const iris = '#f5b3ff',
      violet = '#a654ff',
      ink = '#09051d',
      lilac = '#7956df'
    const deep = s(t / 0.26) * s((0.93 - t) / 0.29),
      veil = s((t - 0.09) / 0.27) * s((0.81 - t) / 0.21),
      gaze = s((t - 0.255) / 0.094) * s((0.621 - t) / 0.086)
    function feather(
      x: number,
      y: number,
      len: number,
      w: number,
      angle: number,
      a: number,
      k: number,
    ) {
      paint(() => {
        g.translate(x, y)
        g.rotate(angle)
        g.scale(len / 100, w / 100)
        g.globalAlpha *= a
        const shaft = (f: number): Point => [100 * f - 45, 32 * f * (1 - f)]
        for (const d of [-1, 1]) {
          const edge = (f: number): Point => {
            const [p, q] = shaft(f)
            const b = sin(pi * f) ** 0.67 * (d === 1 ? 11 : 14)
            return [p + b * 0.58, q + d * b]
          }
          polygon(
            [...arc(shaft, 24), ...arc((f) => edge(1 - f), 24)],
            grad(-9, 29, '#8563ca', '#301d56', '#130d2c', '#070420'),
            0.65,
            '#7547b5',
          )
          for (let j = 0; j < 12; j++) {
            const f = 0.06 + j * 0.074
            path([shaft(f), edge(f + 0.1)], 0.75, '#cd95ff', 0.1 + r(k + j) * 0.27)
            if (r(k + j) > 0.75) polygon([edge(f), shaft(f - 0.06), edge(f + 0.046)], ink)
          }
        }
        path(arc(shaft, 16), 1, '#c991ff', 0.72)
        path(
          [
            [-55, -4],
            [-45, 0],
          ],
          1.5,
          '#c991ff',
          0.65,
        )
      })
    }
    paint(() => {
      g.globalAlpha *= deep
      g.fillStyle = grad(0, 551, '#10052144', '#0a031fc7', '#040412ef', '#05011dd8', '#05031700')
      g.fillRect(0, 0, 592, 551)
      glow(296, 276, 367, 245, ink, 1)
      for (let i = 0; i < 74; i++) {
        const z = r(i + 170) * tau + 1.9 * t,
          x = 296 + (202 + r(i) * 117) * cos(z),
          y = 272 + 149 * sin(z) + 49 * (r(i + 1) - 0.5)
        glow(x, y, 83 + r(i) * 90, 42 + r(i + 3) * 38, i % 3 ? '#6137ba' : '#322168', 0.29)
      }
    })
    for (let i = 0; i < 15; i++) {
      const q = i * 2.4 + 4.3 * t,
        d = 127 + 133 * r(i)
      const trail = arc((f) => [
        296 + cos(q + f * 2.3) * (d + 56 * f),
        273 + sin(q + f * 2.3) * (d + 56 * f) * 0.62 + 14 * sin(q + f * 6),
      ])
      streak(trail, 17 + 21 * r(i + 29), ink, veil * 0.86)
      streak(trail, 1.8, i % 2 ? lilac : violet, veil * 0.51)
    }
    for (const d of [-1, 1])
      paint(() => {
        g.translate(296, 275)
        g.scale(d, 1)
        g.globalAlpha *= veil
        for (let j = 0; j < 13; j++) {
          const h = j / 12,
            b =
              95 * (1 - s((t - 0.13 - h * 0.074) / 0.25)) + 154 * s((t - 0.535 - h * 0.067) / 0.233)
          const x = 92 + h * 137 + b,
            y = 20 + 118 * h - 45 * sin(pi * h) + 0.3 * b
          feather(x, y, 208 + 82 * h, 212, -1.83 + 0.54 * h + 0.003 * b, 1, j)
        }
      })
    paint(() => {
      g.globalAlpha *= veil
      for (let i = 0; i < 4; i++) glow(296, 273, 228 + i * 27, 171 + i * 12, '#050214', 0.95)
      g.translate(296, 261 - 12 * veil)
      g.scale(0.83 + 0.17 * veil, 0.83 + 0.17 * veil)
      for (const d of [-1, 1])
        paint(() => {
          g.scale(d, 1)

          for (let j = 0; j < 7; j++) {
            const pts = arc((f) => [
              16 + f * (114 + j * 9),
              15 - 64 * f - 47 * f ** 3 + 12 * j * f + 5 * j,
            ])
            streak(pts, 10, '#291749', 0.86)
            streak(pts, 2, j % 2 ? lilac : violet, 0.62)
          }
          for (let j = 0; j < 5; j++) {
            const pts = arc((f) => [
              17 + f * (105 + 9 * j),
              43 + 8 * j + 17 * sin(pi * f) - 47 * f ** 3,
            ])
            streak(pts, 5, '#412163', 0.81)
            streak(pts, 1, iris, 0.52)
          }
          polygon(
            [
              [0, 21],
              [17, 40],
              [0, 85],
            ],
            d > 0 ? '#35204d' : '#784595',
          )
          if (gaze <= 0) return
          glow(70, 14, 87, 53, violet, 0.87 * gaze)
          paint(() => {
            g.translate(70, 7)
            g.rotate(-0.31)
            g.scale(1, gaze)
            g.beginPath()
            g.moveTo(-44, -4)
            g.quadraticCurveTo(-8, -30, 52, -20)
            g.quadraticCurveTo(26, 64, -44, -4)
            g.closePath()
            g.lineWidth = 3
            g.strokeStyle = iris
            g.stroke()
            g.clip()
            g.fillStyle = grad(-23, 57, '#a93675', '#ff912e', '#fffabb')
            g.fillRect(-52, -33, 113, 75)
            disc(0, 0, 26, '#fbab22', 2, '#fff397')
            for (let j = 0; j < 42; j++) {
              const a = (j * tau) / 42
              path(
                [
                  [13 * cos(a), 13 * sin(a)],
                  [25 * cos(a), 25 * sin(a)],
                ],
                1,
                '#ffffdb',
                r(j) * 0.84,
              )
            }
            disc(0, -2, 15, ink, 1, '#8a3209')
            disc(-6, -9, 4, pale)
            disc(8, 5, 2, pale)
          })
          plus(() => {
            glow(70, 10, 100, 5, '#ffb335', gaze * 0.42)
            star(83, -4, 21, gaze * 0.78)
          })
        })
      for (let j = 0; j < 3; j++)
        polygon(
          [
            [0, -12 - j * 19],
            [7, -23 - j * 19],
            [0, -36 - j * 19],
            [-7, -23 - j * 19],
          ],
          j === 0 ? gold : lilac,
        )
    })
    plus(() => {
      for (let i = 0; i < 95; i++) {
        const a = t * 2.6 + r(i + 2) * tau,
          d = 128 + 224 * r(i + 8)
        glow(
          296 + d * cos(a),
          269 + d * 0.58 * sin(a),
          3,
          4,
          i % 4 ? iris : gold,
          deep * (0.6 + 0.4 * sin(t * 17 + i)),
        )
      }
      const z = clamp((t - 0.533) / 0.235)
      if (z > 0 && z < 1) {
        const a = sin(pi * z)
        glow(296, 254, 333, 20, violet, a)
        glow(296, 254, 226, 3, iris, a)
        ring(296, 254, 33 + 374 * z, 5 + 129 * z, lilac, a, 2.5)
      }
    })
    for (let i = 0; i < 29; i++) {
      const z = (t - 0.35 * r(i + 100)) / (0.55 + 0.16 * r(i + 34))
      if (z <= 0 || z >= 1) continue
      const a = r(i) * tau + 4.1 * z,
        d = 170 + 163 * r(i + 47),
        h = 0.28 + 0.73 * r(i + 44)
      const x = 296 + d * cos(a) + 13 * sin(23 * z + i),
        y = 142 + 250 * z + 149 * sin(a)
      feather(
        x,
        y,
        87 * h,
        100 * h * (0.36 + 0.64 * abs(cos(11 * z + i))),
        a + 1.57 + 0.77 * sin(i + 13 * z),
        s(z * 5) * s((1 - z) * 4),
        i,
      )
    }
  }

  const drawings = { 星読み: starmap, 闇隠れ: shadowhide }
  drawings[skill]()
}
