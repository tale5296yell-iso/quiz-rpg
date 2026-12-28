import { at as pick } from '../../../game/array.ts'
import type { Point } from '../isoBrush.ts'
import type { AllyBrush } from './brush.ts'

const pi = Math.PI,
  tau = pi * 2
const { sin, cos, min, max, abs } = Math
export function drawWater(brush: AllyBrush, skill: '波の壁' | '雪の砦') {
  const {
    t,
    g,
    paint,
    grad,
    polygon,
    disc,
    ring,
    glitter,
    star,
    arc,
    path,
    streak,
    glow,
    s,
    r,
    clamp,
  } = brush
  function fort() {
    const x = 235,
      y = 507,
      burst = t - 0.61,
      grow = s((t - 0.035) / 0.19),
      live = grow * (1 - s((t - 0.62) / 0.16)),
      cold = '#91f5ff',
      white = '#eaffff'
    paint(() => {
      g.beginPath()
      g.rect(0, 0, 592, 657)
      g.clip()
      g.lineJoin = 'round'
      g.lineCap = 'round'
      glow(x, y, 158, 44, '#208eff', live)
      for (let k = 0; k < 3; k++)
        ring(x, y, 114 * grow - k * 5, 21 * grow - k, cold, 0.65 * live, 1 + (k % 2))
      for (let i = 0; i < 55; i++) {
        const z = (r(i) + t * 0.95) % 1,
          px = x + sin(i * 12) * 114 * (0.7 + 0.4 * z),
          py = y - z * 209
        glow(px, py, 3, 4, cold, live * sin(z * pi))
        if (i % 4 === 1) flake(px, py, 3 + 6 * r(i + 33), live * sin(z * pi), z * 2 + i)
      }
      function flake(px: number, py: number, d: number, a: number, spin: number) {
        paint(() => {
          g.translate(px, py)
          g.rotate(spin)
          g.scale(d, d)
          g.globalAlpha *= clamp(a)
          for (let j = 0; j < 6; j++) {
            g.rotate(pi / 3)
            for (const points of [
              [
                [0, 0],
                [0, -1],
              ],
              [
                [-0.24, -0.82],
                [0, -0.59],
                [0.24, -0.82],
              ],
              [
                [-0.2, -0.34],
                [0, -0.19],
                [0.2, -0.34],
              ],
            ] satisfies Point[][]) {
              path(points, 0.125, '#086dbe', 0.45)
              path(points, 0.069, white, 1)
            }
          }
        })
      }
      function pillar(
        j: number,
        dx: number,
        dy: number,
        w: number,
        h: number,
        angle: number,
        delay: number,
      ) {
        const p = s((t - delay) / 0.148),
          z = clamp((burst - 0.015 - (0.029 * abs(dx)) / 85) / 0.115)
        if (!p || z >= 1) return
        paint(() => {
          g.translate(x + dx, y + dy)
          g.rotate(angle)
          g.scale(0.5 + 0.5 * p, p * (1 - 0.55 * z * z))
          g.globalAlpha *= 1 - s(z)
          const A: Point = [-w, -0.76 * h],
            B: Point = [-w * 0.17, -h],
            C: Point = [w, -0.81 * h],
            D: Point = [w * 0.91, -9],
            E: Point = [w * 0.24, 0],
            F: Point = [-w * 0.93, -5],
            M: Point = [w * 0.13, -h * 0.69],
            N: Point = [-w * 0.4, -0.31 * h]
          const outline = [A, B, C, D, E, F]
          glow(0, -h * 0.6, w * 2, h * 0.8, '#459fff', 0.43)
          polygon(
            outline,
            grad(-h, h, '#ecffff', '#69daffed', '#315dcad4', '#83eaffed'),
            2.3,
            white,
          )
          polygon([A, B, M], '#fcffffdf')
          polygon([C, B, M], '#44a9e9b5')
          polygon([M, C, D, E], grad(-h, h, '#d7ffffcc', '#1d4ea3df', '#2ecdf3ca'))
          polygon([A, M, E, F], grad(-h, h, '#419fff9c', '#81f3ffd4', '#1856bb88', '#d9ffffd4'))
          polygon([A, N, F], '#207ade84')
          polygon([M, D, C], '#96fdff55')
          polygon([M, E, N], '#0e58be43')
          polygon([C, N, [w * 0.98, -h * 0.46]], '#85ecff7a')
          polygon([A, M, N], '#e3ffff64')
          polygon([D, N, E], '#afffff77')
          polygon([C, [w * 0.72, -0.62 * h], D], '#e4ffffb5')
          paint(() => {
            polygon(outline, 'transparent')
            g.clip()
            for (let k = 0; k < 4; k++) {
              const b = -h * (1.23 - ((t * 1.9 + 0.18 * k + j * 0.05) % 1) * 1.8)
              polygon(
                [
                  [-w, b],
                  [w, b - w * 1.58],
                  [w, b - w * 1.58 + w * 0.19],
                  [-w, b + w * 0.19],
                ],
                '#ffffff45',
              )
            }
            for (let k = 0; k < 29; k++) {
              const q = r(j * 100 + k) * h,
                px = w * (r(k + j * 120) - 0.5) * 2
              polygon(
                [
                  [px, -q],
                  [px + 1, -q - 2],
                  [px - 2, -q - 7 * r(k + 11)],
                ],
                '#eeffffab',
              )
            }
          })
          path([A, M, C], 1.6, white, 0.84)
          path([B, M, E], 1.4, white, 0.84)
          path([A, B, C, D], 1.45, white, 0.94)
          glow(pick(B, 0), pick(B, 1), 18, 19, cold, 0.74)
          if (!j) {
            flake(5, -h * 0.41, 31, 0.9, 0)
            ring(5, -h * 0.41, 34, 34, white, 0.7, 1)
            ring(5, -h * 0.41, 37, 37, white, 0.54, 1)
          }
          for (let i = 0; i < 6; i++) {
            const a = sin(t * 21 + i * 31 + j * 6) ** 6,
              px = w * (r(i + 44 * j) * 2 - 1),
              py = -h * (0.12 + 0.65 * r(i + 17 * j))
            path(
              [
                [px - 10 * a, py],
                [px + 10 * a, py],
              ],
              1,
              white,
              a,
            )
            path(
              [
                [px, py - 15 * a],
                [px, py + 15 * a],
              ],
              1,
              white,
              a,
            )
            glow(px, py, 10, 10, white, a)
          }
        })
      }
      pillar(1, -53, -10, 29, 139, -0.21, 0.15)
      pillar(2, 55, -8, 30, 124, 0.23, 0.162)
      pillar(0, 0, 0, 47, 180, -0.044, 0.095)
      pillar(3, -64, 4, 20, 87, -0.37, 0.192)
      pillar(4, 57, 4, 21, 84, 0.39, 0.216)
      pillar(5, -33, 12, 14, 61, -0.26, 0.23)
      pillar(6, 30, 10, 15, 54, 0.27, 0.25)
      glow(x, y, 132, 20, cold, live * 0.78)
      if (burst > 0 && burst < 0.125)
        for (let i = 0; i < 16; i++) {
          const a = (i * tau) / 16
          const p = arc(
            (f) => [x + cos(a) * f * 84 + sin(i * 6 + f * 15) * 6, 399 + sin(a) * f * 74],
            8,
          )
          path(p, 2.7, '#064c9d', 0.75 * (1 - s(burst / 0.11)))
          path(p, 1.2, white, 1 - s(burst / 0.115))
        }
      bolt(x, 394)
      if (burst > 0)
        for (let i = 0; i < 157; i++) {
          const z = (burst - r(i + 8) * 0.043) / (0.225 + r(i + 22) * 0.112)
          if (z < 0 || z > 1) continue
          const side = r(i * 3 + 28) * 2 - 1,
            px = x + side * (59 + 210 * z),
            py = 411 + 129 * (r(i + 12) - 0.48) - z * (70 + 435 * r(i + 55)) + z * z * 427
          const d = (i < 52 ? 7 + 13 * r(i + 180) : 2 + 5 * r(i + 180)) * (1 - 0.45 * z)
          paint(() => {
            g.globalAlpha *= s(18 * z) * (1 - s((z - 0.52) / 0.48))
            g.translate(px, py)
            g.rotate(i + side * z * 13)
            g.scale(0.5 + 0.5 * abs(cos(i + z * 7)), 1)
            const a: Point = [0, -1.4 * d],
              b: Point = [d * 0.65, -d * 0.2],
              c: Point = [-0.23 * d, d],
              e: Point = [-0.63 * d, -d * 0.29]
            polygon([a, b, c, e], grad(-d, 2 * d, '#faffff', '#50cffa', '#2046aa'), 1, cold)
            polygon([a, b, [0, 0]], white)
            polygon([c, e, [0, 0]], '#e7ffff9c')
            glow(0, 0, 1.5 * d, 2 * d, cold, 0.31)
          })
        }
      glitter(x, 424, 301, 259, 65, cold, s(burst / 0.03) * (1 - s((burst - 0.12) / 0.22)), 2)
    })
  }
  function bolt(x: number, y: number) {
    const q = clamp((t - 0.46) / 0.15),
      a = s((t - 0.36) / 0.103) * (1 - s((t - 0.61) / 0.044)),
      flash = s((t - 0.59) / 0.024) * (1 - s((t - 0.615) / 0.105))
    if (a > 0) {
      const pos = (h: number): Point => [
        296 + (x - 296) * h + 37 * sin(pi * h),
        272 + (y - 272) * h - 37 * sin(pi * h),
      ]
      const [px, py] = pos(q)
      for (let k = 0; k < 3; k++) {
        const pts = arc((f) => pos(max(0, q - (1 - f) * 0.67)))
        streak(
          pts,
          pick([27, 14, 6], k),
          pick(['#9e1739', '#ff6224', '#fff3ad'], k),
          a * pick([0.69, 0.98, 1], k),
        )
      }
      glow(px, py, 78, 71, '#ff3a1a', a)
      for (let i = 0; i < 34; i++) {
        const z = (t * 4.4 + r(i * 13)) % 1,
          b = i * 7 + t * 7,
          [p, h] = pos(max(0, q - z * 0.56)),
          d = q ? 0.43 : 1 - z
        const m = p + d * 64 * cos(b),
          n = h + d * 56 * sin(b)
        path(
          [
            [m, n],
            [m - 9 * sin(b), n + 8 * cos(b)],
          ],
          2,
          '#ffcd72',
          a * (1 - z),
        )
      }
      star(px, py, 47 * a, a)
      glow(px, py, 16, 16, '#ffffcc', a)
    }
    if (flash > 0) {
      const z = clamp((t - 0.6) / 0.12)
      glow(x, y, 140, 66, '#e3fdff', flash * 0.92)
      ring(x, y, z * 134, z * 72, '#fff4cf', flash, 3 * (1 - z) + 0.4)
      for (let j = 0; j < 17; j++) {
        const b = j * 2.4,
          d = 34 + 78 * r(j)
        streak(
          arc((f) => [x + cos(b) * d * (z + 0.63 * f), y + sin(b) * d * (z + 0.63 * f) * 0.77], 6),
          2.3,
          '#fff7d7',
          flash,
        )
      }
      star(x, y, 90, flash)
    }
  }
  function wave() {
    const x = 235,
      y = 508,
      hit = t - 0.61,
      w = 213,
      raise = s((t - 0.057) / 0.248),
      fall = s((t - 0.744) / 0.206),
      live = s(t / 0.14) * (1 - s((t - 0.819) / 0.143)),
      white = '#eeffff',
      surf = '#8bfff9'
    if (live <= 0) return
    const swell = raise * (1 - fall),
      pulse = s(hit / 0.04) * (1 - s((hit - 0.042) / 0.148))
    function top(u: number, l = 0) {
      const d = abs(u - x),
        q = d - 1130 * hit
      const dent = (39 * Math.exp((-d * d) / 2570) - 31 * Math.exp((-q * q) / 2370)) * pulse
      return (
        y -
        swell *
          (115 +
            10 * sin(u * 0.039 + t * 24 + l * 5) +
            5 * cos(u * 0.068 - t * 32 + l * 7) +
            3 * sin(u * 0.12 + t * 44) -
            dent -
            32 * ((u - x) / w) ** 2)
      )
    }
    function bottom(u: number) {
      return y + 8 * cos(((u - x) / w) * 1.67) + 4 * sin(u * 0.065 - 31 * t)
    }
    function bubble(px: number, py: number, d: number, a: number) {
      paint(() => {
        g.globalAlpha *= clamp(a)
        disc(px, py, d, '#59ddff45', min(0.9, d * 0.46), surf)
        disc(px - 0.33 * d, py - 0.36 * d, 0.29 * d, white)
        if (d > 3)
          path(
            arc((f) => [px + 0.74 * d * cos(f * 1.3 + 0.4), py + 0.74 * d * sin(f * 1.3 + 0.4)], 6),
            0.88,
            white,
            0.81,
          )
      })
    }
    paint(() => {
      g.beginPath()
      g.rect(0, 0, 592, 655)
      g.clip()
      g.globalAlpha *= live
      g.lineCap = 'round'
      g.lineJoin = 'round'
      glow(x, y, 295, 57, '#16c8ff', 0.79)
      for (let i = 0; i < 4; i++) {
        const q = (t * 3.7 + i * 0.25) % 1
        ring(x, y, 255 * q, 28 * q, surf, sin(pi * q) * 0.81, 1.6)
      }
      if (swell > 0.001) {
        paint(() => {
          g.translate(x, 0)
          g.scale(0.32 + 0.68 * raise, 1)
          g.translate(-x, 0)
          const span = (f: number) => x + (2 * f - 1) * w
          const crest = arc((f) => [span(f), top(span(f))], 137)
          const base = arc((f) => [span(f), bottom(span(f))], 120)
          polygon(
            crest.concat(base.slice().reverse()),
            grad(
              y - 134 * swell,
              148 * swell,
              '#eaffffe6',
              '#32ecffdf',
              '#0e99ded7',
              '#08328fce',
              '#47d5fccc',
            ),
          )
          path(crest, 7, '#94fffa', 0.62)
          path(crest, 2.4, white, 0.99)
          path(base, 2, surf, 0.88)
          for (let i = 0; i < 11; i++) {
            const b = (i / 11 + t * 0.89) % 1
            const band = arc((f) => {
              const u = span(f)
              return [u, top(u, b) * (1 - b) + bottom(u) * b + 3 * sin(u * 0.18 + 40 * t + b * 9)]
            }, 101)
            streak(band, 3 + 4 * sin(b * 10) ** 2, i % 2 ? surf : '#024baf', 0.28 * sin(pi * b))
            path(band, 1.25, white, 0.33 * sin(pi * b))
          }
          for (let i = 0; i < 160; i++) {
            const k = r(i + 5),
              z = (r(i * 2 + 12) + t * (1.4 + r(i + 17))) % 1,
              px = span(k) + 6 * sin(i + z * 7),
              py = bottom(px) * (1 - z) + top(px) * z
            bubble(px, py, 0.7 + 4.2 * r(i * 8) ** 3, 0.85 * sin(pi * z))
          }
          for (let i = 0; i < 188; i++) {
            const u = span((i / 188 + t * 0.21) % 1),
              v = top(u) + sin(i) * 4
            disc(
              u,
              v,
              (1 + r(i) * 4) * (0.71 + 0.29 * sin(i + 38 * t)),
              i % 4 ? '#f1ffffee' : '#a2fffbee',
            )
            if (i % 2 === 0) {
              const q = (t * 3 + r(i * 15)) % 1
              bubble(
                u + q * 19,
                v - sin(pi * q) * swell * (12 + 38 * r(i + 6)),
                1.2 + r(i + 54) * 2.4,
                sin(pi * q),
              )
            }
          }
        })
        for (const side of [-1, 1])
          paint(() => {
            const a = s((t - 0.105) / 0.221) * (1 - 0.83 * fall),
              motion = sin(t * 17 + side)
            g.translate(x + side * (158 + 9 * motion - 20 * pulse), y)
            g.scale(-side * 0.83 * a, (1 + 0.048 * motion + 0.094 * pulse) * a)
            const rot = 0.36 * motion + 0.53 * pulse
            function curl(f: number, k = 0): Point {
              const theta = -pi + f * (tau * 1.03 + rot)
              const R = 91 * (1 - f) ** 1.18 + 5 - k * (1 - f)
              return [R * cos(theta), -96 + R * sin(theta)]
            }
            function sweep(f: number, k: number): Point {
              const z = (f - 0.32) / 0.68
              if (z >= 0) return curl(z, k)
              const v = 1 - f / 0.32
              return [
                -96 + k - 19 * v + (239 - k) * v * v,
                -96 + (218 - 1.7 * k) * v - (119 - 1.7 * k) * v * v,
              ]
            }
            const outer = arc((f) => sweep(f, 0), 128),
              inner = arc((f) => sweep(f, 39), 128)
            polygon(
              [...outer, ...inner.slice().reverse()],
              grad(-180, 184, '#afffffea', '#21e1ffe6', '#0c95edec', '#083ba3ec', '#2dd2eee3'),
              1.4,
              surf,
            )
            for (let j = 0; j < 8; j++) {
              const line = arc((f) => sweep(f, 5 * j + 2), 110)
              streak(line, 3, j % 2 ? '#b0ffff' : '#0054d5', 0.41)
              path(line, 1.4, j % 2 ? '#f1ffff' : '#30fff9', 0.75)
            }
            path(outer, 4.5, white, 0.94)
            path(inner, 2.3, surf, 0.9)
            for (let j = 0; j < 110; j++) {
              const f = (r(j) + t * 0.45) % 1,
                [p, h] = sweep(f, 0),
                d = 1.25 + 6 * r(j * 15) * (1 - f)
              disc(p + cos(j) * 3, h + sin(j * 3) * 3, d, j % 3 ? '#edffffec' : '#b8fbffef')
              const z = (r(j + 48) + t * 2.6) % 1
              if (j % 2)
                bubble(
                  p + z * 57,
                  h - (23 + 61 * r(j + 78)) * z + 64 * z * z,
                  1.1 + 3 * r(j),
                  sin(pi * z),
                )
            }
            for (let j = 0; j < 14; j++) {
              const z = (t * 1.94 + r(j)) % 1
              streak(
                arc((f) => sweep((z + f * 0.19) * 0.83, 7 + 23 * r(j + 91))),
                1.85,
                white,
                0.92 * sin(pi * z),
              )
            }
          })
      }
      bolt(x, 401)
      if (hit > 0) {
        const front = clamp(hit / 0.244)
        for (let i = 0; i < 4; i++) {
          const z = clamp(front - 0.057 * i)
          ring(x, 401, 252 * z, 93 * z, surf, 0.83 * sin(pi * z), 3 - 2 * z)
        }
        for (let i = 0; i < 140; i++) {
          const z = (hit - r(i) * 0.045) / (0.205 + r(i + 60) * 0.15)
          if (z <= 0 || z > 1) continue
          const vx = (r(i + 23) - 0.5) * 650,
            vy = 178 + r(i + 12) * 515
          const fn = (q: number): Point => [x + vx * (0.035 + q), 401 - vy * q + 641 * q * q]
          const [px, py] = fn(z),
            d = 0.74 + 5 * r(i + 55) ** 2
          if (i % 3 === 0)
            streak(
              arc((f) => fn(z - 0.1 * f), 9),
              d,
              '#a2fff7',
              0.77 * sin(pi * z),
            )
          bubble(px, py, d, sin(pi * z) ** 0.5)
        }
      }
    })
  }

  const drawings = { 波の壁: wave, 雪の砦: fort }
  drawings[skill]()
}
