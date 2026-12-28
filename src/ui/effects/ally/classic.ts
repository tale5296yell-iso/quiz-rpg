import { at as pick } from '../../../game/array.ts'
import type { Point } from '../isoBrush.ts'
import type { AllyBrush, Color } from './brush.ts'

const pi = Math.PI,
  tau = pi * 2
const { sin, cos } = Math
export function drawClassic(brush: AllyBrush, skill: '2倍' | '星上げ' | 'かばう') {
  const {
    targets,
    source,
    gold,
    ice,
    pale,
    fire,
    steel,
    ruby,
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
  } = brush
  function duo() {
    const y = 301,
      h = s(t / 0.25),
      a = s((t - 0.09) / 0.15) * (1 - s((t - 0.505) / 0.15)),
      knock = t > 0.34 ? 17 * sin(134 * (t - 0.34)) * Math.exp(-(t - 0.34) * 22) : 0
    plus(() => {
      shoot(
        (f) => [source + (296 - source) * f - 46 * sin(pi * f), 551 - 250 * f],
        t / 0.22,
        cl,
        1.68,
      )
      glitter(295, 321, 383, 318, 90, fire, a)
      for (const d of [-1, 1])
        shoot(
          (u) => [296 + d * 189 * sin(pi * u), 320 - 153 * sin(tau * u)],
          (t - 0.086) / 0.4,
          fire,
          1.12,
          0.31,
        )
    })
    halo(296, y, 136 + knock, fire, a * 0.96)
    for (const d of [-1, 1])
      paint(() => {
        g.globalAlpha *= a
        const z = 0.48 * s((t - 0.14) / 0.09) - 1.32 * s((t - 0.23) / 0.11) + knock * 0.003
        g.translate(296 + d * (119 * (1 - s((t - 0.13) / 0.21))), y + 97 * (1 - h) + knock)
        g.rotate(-z * d)
        glow(0, -19, 89, 218, '#ff7d25', 0.81)
        const blade: Point[] = [
          [0, -178],
          [19, -130],
          [14, 30],
          [21, 55],
          [0, 74],
          [-21, 55],
          [-14, 30],
          [-19, -130],
        ]
        polygon(blade, grad(-178, 246, pearl, '#ffe8b8', '#fcc349', fire), 3.6, shadow)
        polygon(
          [
            [0, -178],
            [18, -130],
            [13, 30],
            [20, 55],
            [0, 74],
          ],
          grad(-178, 249, '#ffd772', '#f87826', '#8a2124', '#c7220f'),
          1.4,
          pearl,
        )
        polygon(
          [
            [0, -139],
            [4, -108],
            [4, 41],
            [0, 54],
            [-4, 41],
            [-4, -108],
          ],
          '#fffbd2',
        )
        path(
          [
            [0, -178],
            [-19, -130],
            [-14, 30],
            [-21, 55],
          ],
          3.3,
          pearl,
          1,
        )
        box(-9, 68, 18, 66, 3, grad(68, 66, '#b8362b', '#3c1727'), 3, shadow)
        for (let j = 0; j < 5; j++)
          path(
            [
              [-8, 77 + 11 * j],
              [8, 84 + 11 * j],
            ],
            3.5,
            gold,
            0.91,
          )
        disc(0, 139, 12, shine(127, 22), 2.4, shadow)
        gem(0, 139, 8, ruby)
        for (const k of [-1, 1])
          paint(() => {
            g.scale(k, 1)
            polygon(
              [
                [0, 44],
                [25, 53],
                [57, 30],
                [50, 57],
                [34, 60],
                [45, 72],
                [16, 69],
                [0, 85],
              ],
              shine(32, 55),
              2.6,
              shadow,
            )
            path(
              [
                [11, 62],
                [32, 57],
                [47, 48],
              ],
              2.1,
              pale,
              0.94,
            )
          })
        disc(0, 60, 21, shine(41, 45), 2, shadow)
        disc(0, 60, 15, '#571326', 1, pearl)
        gem(0, 60, 14, ruby)
        plus(() => {
          star(0, -178, 20 + 11 * sin(19 * t + d), 0.9)
          glow(0, -48, 34, 167, fire, 0.4)
          const z = s((t - 0.33) / 0.19)
          star(4, 40 - 203 * z, 23, sin(pi * z))
        })
      })
    flash(296, 304, 0.334, 0.31, fire, 1.07)
    targets.forEach((x, i) => {
      gift(296, 302, x, 0.665 + i * 0.026, '#ffd472', (i - 1) * 65)
    })
  }
  const shellShape = () => {
    g.beginPath()
    g.moveTo(0, -115)
    g.bezierCurveTo(25, -89, 76, -86, 103, -86)
    g.bezierCurveTo(101, 3, 109, 55, 0, 124)
    g.bezierCurveTo(-109, 55, -101, 3, -103, -86)
    g.bezierCurveTo(-76, -86, -25, -89, 0, -115)
    g.closePath()
  }
  function shield() {
    const a = s((t - 0.08) / 0.17) * (1 - s((t - 0.57) / 0.12)),
      k = s((t - 0.104) / 0.21),
      z = 1 + 0.084 * sin(24 * t) * s(t / 0.16),
      x = 235 + 43 * sin(pi * t)
    plus(() => {
      for (const d of [-1, 1])
        shoot(
          (f) => [source + d * 94 * sin(pi * f) + (271 - source) * f, 551 - 216 * f],
          t / 0.23,
          ice,
          1.35,
        )
      glitter(x, 332, 443, 284, 92, ice, a)
    })
    halo(x, 349, 164, ice, a * 0.72, 0.61)
    paint(() => {
      g.globalAlpha *= a
      g.translate(x, 345 + 99 * (1 - k))
      g.scale(0.18 + 0.82 * k, z * 0.93)
      g.rotate(-0.38 * (1 - k))
      glow(0, 5, 225, 184, steel, 0.82)
      for (const d of [-1, 1])
        paint(() => {
          g.scale(d, 1)
          g.translate(64, 0)
          g.rotate((1 - s((t - 0.21) / 0.17)) * 1.45)
          for (let j = 3; j >= 0; j--)
            paint(() => {
              const len = 157 - 20 * j
              g.translate(-3 * j, j * 22)
              g.rotate(-0.53 + j * 0.19)
              g.beginPath()
              g.moveTo(0, -25)
              g.quadraticCurveTo(len * 0.36, -6, len, -42)
              g.quadraticCurveTo(len * 0.7, 15, 0, 23)
              g.closePath()
              g.fillStyle = grad(-27, 50, pearl, '#a0e0ef', '#187acc', '#344a70')
              g.fill()
              g.lineWidth = 2
              g.strokeStyle = pale
              g.stroke()
              streak(
                [
                  [0, 8],
                  [len * 0.52, -5],
                  [len, -42],
                ],
                3,
                pearl,
                0.9,
              )
              plus(() => {
                star(len, -41, 12 + 7 * sin(t * 25 + j), 0.86)
              })
            })
        })
      function layer(k: number, col: Color, edge: string, width: number) {
        paint(() => {
          g.scale(k, k)
          shellShape()
          g.fillStyle = col
          g.fill()
          g.lineWidth = width
          g.strokeStyle = edge
          g.stroke()
        })
      }
      layer(1.04, shine(-115, 230), shadow, 3)
      layer(0.91, '#161634', '#ffeca7', 3)
      layer(0.83, grad(-110, 225, ice, '#2478ae', '#102353', '#005497'), gold, 1.5)
      paint(() => {
        g.scale(0.82, 0.82)
        shellShape()
        g.clip()
        for (let q = -4; q <= 4; q++)
          for (let j = -4; j <= 4; j++)
            path(
              arc(
                (f) => [
                  q * 30 + 15 * (j % 2) + cos(f * tau + pi / 6) * 17.3,
                  j * 26 + 17.3 * sin(f * tau + pi / 6),
                ],
                6,
              ),
              1,
              ice,
              0.25,
            )
        polygon(
          [
            [0, -115],
            [103, -86],
            [105, 116],
            [0, 124],
          ],
          '#04052b58',
        )
        plus(() => {
          const p = 370 * s((t - 0.23) / 0.245) - 180
          streak(
            [
              [p + 65, -203],
              [p, 0],
              [p - 65, 180],
            ],
            33,
            pearl,
            0.52,
          )
        })
      })
      for (const d of [-1, 1])
        paint(() => {
          g.scale(d, 1)
          for (let j = 0; j < 4; j++) disc(94 - j * j * 3.4, -77 + j * 43, 3.7, pale, 1, brass)
          polygon(
            [
              [6, -26],
              [54, -47],
              [47, -20],
              [27, -12],
              [45, -11],
              [39, 7],
              [28, 8],
              [37, 14],
              [0, 69],
            ],
            shine(-45, 108),
            1.8,
            '#663219',
          )
        })
      disc(0, -9, 37, shine(-50, 78), 2, shadow)
      disc(0, -9, 30, '#113157', 2, pale)
      gem(0, -9, 29, ice)
      plus(() => {
        glow(0, -9, 55, 55, ice, 0.62)
        star(-17, -27, 27, 0.9)
        star(0, -115, 28, 0.72)
      })
    })
    flash(x, 335, 0.332, 0.272, ice, 0.7)
    gift(272, 331, source, 0.715, ice, 18)
  }
  function starlift() {
    const rise = s((t - 0.055) / 0.225),
      a = rise * (1 - s((t - 0.49) / 0.19))
    const x = 295,
      y = 301 + (1 - rise) * 141 - 14 * sin(11 * t)
    plus(() => {
      shoot(
        (f) => [source + (295 - source) * f + 83 * sin(pi * f), 551 - 252 * f],
        t / 0.22,
        cl,
        1.65,
      )
      for (let j = 0; j < 3; j++)
        shoot(
          (f) => [
            296 + (1 - f) * 195 * cos(5 * f + (j * tau) / 3),
            y + 156 * (1 - f) * sin(5 * f + (j * tau) / 3),
          ],
          (t - 0.074) / 0.223,
          j === 0 ? ice : '#dd97d6',
          1.19,
          0.41,
        )
      glitter(296, 316, 417, 263, 108, pale, a, 1.78)
    })
    paint(() => {
      g.translate(x, y)
      g.globalAlpha *= a
      for (let i = 0; i < 3; i++)
        paint(() => {
          g.rotate(i * 1.1 + t * 1.2)
          plus(() => {
            const c = i === 0 ? '#ffea88' : '#efacfb'
            ring(0, 0, 195, 82, c, 0.71, 2.3)
            thread(
              arc((f) => [196 * cos(f * 3 + 10 * t), 82 * sin(f * 3 + 10 * t)]),
              c,
              1,
              0.77,
            )
            star(196 * cos(3 + 10 * t), 82 * sin(3 + 10 * t), 18, 0.9)
          })
        })
      glow(0, 0, 206, 217, '#9568bf', 0.72)
      g.scale(0.63 + 0.37 * rise, 0.63 + 0.37 * rise)
      g.rotate((1 - rise) * pi * 1.28 + 0.14 * sin(t * 12))
      const R = 111 + 14 * sin(pi * s((t - 0.284) / 0.2))
      const edge = Array.from({ length: 10 }, (_, i) =>
        P(-pi * 0.5 + (pi * i) / 5, R * (i % 2 ? 0.45 : 1)),
      )
      polygon(edge, '#c26021', 8, shadow)
      polygon(edge, '#fad05a', 3.4, pearl)
      const colors = [
        pearl,
        '#f08f23',
        '#ffbf24',
        '#ffe95a',
        '#ec8127',
        '#fff379',
        '#fdab2d',
        '#ffeba9',
        '#ffb92c',
        '#fff290',
      ]
      for (let i = 0; i < 10; i++) {
        const pt = (j: number, f = 0.86): Point => {
          const [x, y] = pick(edge, j % 10)
          return [x * f, y * f]
        }
        polygon([[0, 0], pt(i), pt(i + 1)], pick(colors, i))
        if (i % 2 === 0) gem(...pt(i, 0.86 * 0.8), 6, pearl)
      }
      disc(0, 0, 29, shine(-25, 50), 2, shadow)
      disc(0, 0, 24, '#36156f', 1.3, pale)
      gem(0, 0, 24, '#af6dce')
      plus(() => {
        glow(0, 0, 53, 53, '#b165ff', 0.6)
        for (let i = 0; i < 5; i++) star(...pick(edge, i * 2), 15 + 9 * cos(t * 21 + i), 0.81)
      })
    })
    flash(x, y, 0.27, 0.244, gold, 0.94)
    for (const [j, z] of targets.entries()) {
      gift(x, y, z, 0.68 + 0.019 * j, '#ffe685', (j - 1) * 79)
      plus(() => {
        const a = (t - 0.47 - 0.019 * j) / 0.21
        if (a < 0 || a > 1) return
        const p = x + (z - x) * a + (j - 1) * 79 * sin(pi * a),
          q = y + (544 - y) * a * a - 42 * sin(pi * a)
        five(p, q, 20, pale, 5 * a)
        glow(p, q, 43, 43, '#ffc22a', 0.8)
      })
    }
  }

  const drawings = { '2倍': duo, 星上げ: starlift, かばう: shield }
  drawings[skill]()
}
