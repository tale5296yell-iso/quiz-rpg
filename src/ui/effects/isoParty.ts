import type { IsoBrush, Point } from './isoBrush.ts'

const { sin, cos, PI: pi } = Math
const gold = '#ffcf65'
const pale = '#fff6d5'
const ice = '#7bfbff'

export function paintParty(b: IsoBrush) {
  const first = b.targets[0]
  if (!first) return
  switch (b.spell) {
    case 'iyashi':
      return heal(b)
    case 'attakasupu':
      return soup(b, first)
    case 'koutai':
      return swap(b, first)
    case 'wakeai':
      return share(b, first)
    case 'shionoaizu':
      return tide(b, first)
  }
}

function heal(b: IsoBrush) {
  const { t, cl, s, clamp, plus, glow, thread, arc, ring, glitter, path } = b
  plus(() => {
    for (const [i, [x, y]] of b.targets.entries()) {
      const q = clamp((t - 0.06 * i) * 1.19)
      const a = s(q * 5) * (1 - s((q - 0.66) * 3))
      if (a === 0) continue
      glow(x, y + 21, 78, 110, cl, 0.53 * a)
      for (let j = 0; j < 4; j++) {
        const phi = j * 1.57 + q * 4
        thread(
          arc((f) => [
            x + sin(phi + 5.3 * f) * (60 - f * 19),
            y + 53 - 149 * f + 7 * cos(phi + 5.3 * f),
          ]),
          cl,
          a * 0.75,
          1.1,
        )
      }
      for (let j = 0; j < 3; j++)
        ring(x, y + 48 - 113 * q + j * 7, 55, 10, cl, a * (0.84 - j * 0.25), 1.5)
      glitter(x, y - 20, 109, 155, 36, cl, a)
      for (let j = 0; j < 4; j++) {
        const z = (q + 0.25 * j) % 1
        const xx = x + 44 * cos(j * 14)
        const yy = y + 42 - 152 * z
        const alpha = a * sin(pi * z)
        path(
          [
            [xx - 6, yy],
            [xx + 6, yy],
          ],
          3.6,
          '#acffff',
          alpha,
        )
        path(
          [
            [xx, yy - 6],
            [xx, yy + 6],
          ],
          3.6,
          '#acffff',
          alpha,
        )
      }
    }
  })
}

function soup(b: IsoBrush, [x, y]: Point) {
  const {
    g,
    t,
    amp,
    cl,
    r,
    plus,
    paint,
    glow,
    glitter,
    arc,
    streak,
    box,
    grad,
    disc,
    path,
    shoot,
  } = b
  plus(() => {
    glow(x, y - 38, 102, 135, cl, amp * 0.55)
    glitter(x, y - 97, 156, 196, 47, gold, amp)
  })
  paint(() => {
    g.translate(x, y - 104 + 35 * (1 - amp))
    g.scale(amp, amp)
    for (let j = 0; j < 3; j++) {
      const xx = (j - 1) * 31
      const p = arc((f) => [
        xx + sin(f * 7 - t * 7 + j * 3) * (8 + 17 * f),
        -13 - f * (80 + j * 20),
      ])
      plus(() => {
        streak(p, 11, '#ffae55', 0.17)
        streak(p, 4, '#fff7da', 0.53)
      })
    }
    g.shadowBlur = 13
    g.shadowColor = '#f86a20'
    box(-28, 33, 56, 14, 5, '#934317', 3, gold)
    g.beginPath()
    g.moveTo(-68, -5)
    g.bezierCurveTo(-57, 60, 57, 60, 68, -5)
    g.fillStyle = grad(0, 42, '#ffce6d', '#bd4e17', '#632208')
    g.fill()
    g.beginPath()
    g.ellipse(0, -6, 67, 19, 0, 0, 2 * pi)
    g.fillStyle = grad(-21, 29, '#d94c13', '#ffc24e')
    g.fill()
    g.strokeStyle = pale
    g.lineWidth = 4
    g.stroke()
    for (let j = 0; j < 14; j++) {
      const color = j % 3 === 0 ? '#ffed96' : j % 3 === 1 ? '#8ec22b' : '#f77919'
      disc((r(j + 9) - 0.5) * 91, (r(j) - 0.5) * 14 - 5, 2 + 3 * r(j + 2), color)
    }
    path(
      arc((f) => [f * 115 - 57, 11 + 11 * sin(pi * f)]),
      3,
      gold,
      1,
    )
  })
  plus(() => {
    glow(x, y + 47, 76, 25, gold, amp)
    for (let j = 0; j < 18; j++) {
      shoot(
        (f) => [x + 50 * cos(j * 9) * sin(f * pi), y - 67 + 114 * f],
        (t - 0.26 - r(j) * 0.19) * 2.7,
        cl,
        0.29,
        0.25,
      )
    }
  })
}

function swap(b: IsoBrush, [x, y]: Point) {
  const { t, s, plus, shoot, ring, glow, glitter, cl, amp } = b
  const turn = s((t - 0.26) / 0.46)
  plus(() => {
    for (let j = 0; j < 2; j++) {
      shoot(
        (f) => [x + 89 * cos(f * pi + j * pi), y + 71 * sin(f * pi + j * pi)],
        t * 1.53,
        j ? cl : gold,
        1.9,
        0.62,
      )
    }
    for (let j = 0; j < 3; j++) ring(x, y - 2, 52 + 7 * j, 52 + 7 * j, cl, amp * 0.65, 1.5)
    glow(x, y - 2, 90, 96, cl, sin(pi * turn) * 0.89)
    glitter(x, y - 1, 180, 143, 63, cl, amp)
  })
}

function share(b: IsoBrush, from: Point) {
  if (b.targets.length < 2) return
  const { g, t, s, cl, amp, plus, paint, shoot, ring, glow, glitter, grad, star } = b
  const z = s((t - 0.16) / 0.56)
  const light = ([x, y]: Point, p: number) => {
    ring(x, y - 1, 56, 56, cl, p * amp, 2.4)
    glow(x, y - 3, 89, 80, cl, p * amp * 0.68)
    glitter(x, y + 3, 104, 122, 46, cl, amp * p)
  }
  plus(() => light(from, 1 - z))
  for (const to of b.targets.slice(1)) {
    const position = (f: number, j: number): Point => [
      from[0] + (to[0] - from[0]) * f,
      from[1] + (to[1] - from[1]) * f + 1 - 178 * sin(f * pi) + j * 19 * sin(4 * pi * f),
    ]
    plus(() => {
      for (let j = -1; j <= 1; j++)
        shoot((f) => position(f, j), (t - 0.11 - 0.06 * j) * 1.91, cl, 1.1, 0.33)
      light(to, z)
    })
    paint(() => {
      const [x, y] = position(z, 0)
      g.translate(x, y)
      g.globalAlpha *= amp
      g.shadowColor = cl
      g.shadowBlur = 20
      g.beginPath()
      g.moveTo(0, 21)
      g.bezierCurveTo(-5, 14, -31, 0, -22, -15)
      g.quadraticCurveTo(-13, -27, 0, -14)
      g.quadraticCurveTo(13, -27, 22, -15)
      g.bezierCurveTo(31, 0, 5, 14, 0, 21)
      g.fillStyle = grad(-22, 44, '#ffe3ec', '#ff628b', '#e11e66')
      g.fill()
      g.strokeStyle = pale
      g.lineWidth = 2
      g.stroke()
      star(-10, -11, 9, 1)
    })
  }
}

function tide(b: IsoBrush, [, y]: Point) {
  const { g, t, u, amp, cl, r, clamp, plus, paint, ring, glow, star, arc, polygon, grad, thread } =
    b
  // 波は仲間の列全体を通り、スキルがたまる仲間のところだけ光る。
  const centers = (b.members.length ? b.members : b.targets).map(([cx]) => cx)
  const left = Math.min(...centers) - 75
  const right = Math.max(...centers) + 70
  const x = right + 119 - (right - left + 278) * clamp((t - 0.06) * 1.24)
  plus(() => {
    for (const [cx, cy] of b.targets) {
      const q = Math.exp(-(((x - cx) / 80) ** 2))
      ring(cx - 54, cy - 25, 22 + 6 * q, 22 + 6 * q, ice, q, 2)
      glow(cx - 54, cy - 26, 42, 42, cl, q)
      star(cx - 54, cy - 26, 27, q)
    }
  })
  paint(() => {
    g.beginPath()
    g.rect(left, y - 164, right - left, 248)
    g.clip()
    const alpha = g.globalAlpha * amp
    for (let j = 3; j >= 0; j--) {
      const points = arc(
        (f) => [
          x + f * 291 - 75,
          y +
            5 +
            15 * j -
            69 * Math.exp(-((f - 0.24) ** 2) * 17) +
            11 * cos(12 * f + 6 * t + j * 0.47),
        ],
        88,
      )
      g.globalAlpha = alpha * 0.37
      polygon(
        [...points, [x + 216, y + 87], [x - 75, y + 87]],
        grad(y - 73, 160, '#9bffff', '#1cafe1', '#0a28ae', '#08388400'),
      )
      g.globalAlpha = alpha
      plus(() => thread(points, j ? cl : ice, 1, 1.45))
    }
    plus(() => {
      glow(x, y - 56, 84, 68, ice, amp * 0.61)
      for (let j = 1; j < 105; j++) {
        const z = (u * 2.4 + r(j)) % 1
        const xx = x + 175 * z + 53 * (r(j + 10) - 0.5) - 15
        const yy = y - 45 - 320 * z * (1 - z) * r(j + 217) + 99 * z * z
        glow(xx, yy, 3, 5, ice, sin(pi * z))
        if (j % 7 === 1) ring(xx, yy, 3 + r(j) * 5, 3 + r(j) * 5, pale, sin(pi * z), 1)
      }
    })
  })
}
