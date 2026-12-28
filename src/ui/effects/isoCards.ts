import type { IsoBrush, Point } from './isoBrush.ts'

const { sin, cos, PI } = Math
const gold = '#ffcf65'

// 試作の札は 288 × 119。文字や星の数は画面に任せ、光だけを実際の札に合わせる。
function erase(b: IsoBrush) {
  const { g, t, cl, clamp, s, r, paint, plus, shoot, thread, polygon } = b
  const w = b.cardW / 288
  const h = b.cardH / 119
  b.targets.forEach(([x, y], index) => {
    const q = clamp((t - index * 0.135) * 1.56)
    if (q <= 0 || q >= 1) return
    const scatter = s((q - 0.2) / 0.48)
    plus(() => {
      shoot((f) => [x + (294 * f - 147) * w, y + (56 - 112 * f) * h], q * 2.24, cl, 1.35, 0.52)
      thread(
        [
          [x - 135 * w, y + 50 * h],
          [x, y],
          [x + 135 * w, y - 50 * h],
        ],
        cl,
        s(q * 5) * s((1 - q) * 1.3),
        1.8,
      )
      paint(() => {
        g.globalAlpha *= scatter * (1 - s((q - 0.48) / 0.48))
        for (let j = 0; j < 91; j++) {
          const a = r(j + 100) * 2 - 1
          const px = x + 129 * w * a + 43 * scatter * (r(j) - 0.5)
          const py = y - a * 47 * h - scatter * (21 + 62 * r(j + 2)) + scatter ** 2 * 55
          const size = 2 + r(j + 15) * 8
          polygon(
            [
              [px, py - size],
              [px + size * 0.49, py],
              [px - size * 0.52, py + size * 0.37],
            ],
            j % 4 === 0 ? '#fff6d5' : cl,
          )
        }
      })
    })
  })
}

function recall(b: IsoBrush) {
  const { t, cl, clamp, plus, glow, glitter, shoot } = b
  const w = b.cardW / 288
  const h = b.cardH / 119
  b.cards.forEach(([x, y], i) => {
    const q = clamp((t - 0.064 * i) * 1.6)
    if (q <= 0 || q >= 1) return
    const light = sin(PI * q)
    plus(() => {
      const x0 = x + (q * 274 - 137) * w
      glow(x, y, 155 * w, 73 * h * Math.max(0.01, Math.abs(cos(PI * q))), cl, 0.88 * light)
      glow(x0, y, 25, 79 * h, gold, light)
      glitter(x0, y, 70, 132 * h, 26, gold, light)
      shoot((f) => [x - 143 * w * cos(f * PI), y + 60 * h * sin(f * 2 * PI)], q * 1.24, cl, 1)
    })
  })
}

function change(b: IsoBrush) {
  const { t, cl, amp, s, arc, plus, glow, thread, glitter, cards } = b
  if (!cards.length) return
  const x = 16 + 560 * s((t - 0.1) / 0.68)
  // 問題文から下段の選択肢までを一緒に横切る。
  const rows = cards.map(([, y]) => y)
  const top = Math.min(...rows) - b.cardH / 2 - 103
  const height = Math.max(...rows) + b.cardH / 2 + 30 - top
  const center = top + height * (172 / 377)
  plus(() => {
    glow(x, center, 99, height * (269 / 377), cl, 0.62 * amp)
    for (let k = 0; k < 5; k++) {
      const pts = arc((f) => [x + 38 * sin(f * PI * 2 + k * 0.28 - 4 * t), top + height * f])
      thread(pts, cl, amp * (k === 2 ? 1 : 0.43), 1.8)
    }
    glitter(x, center, 105, height * (354 / 377), 96, cl, amp)
  })
}

function easy(b: IsoBrush) {
  const { g, t, cl, s, clamp, paint, plus, five, glow, glitter, star } = b
  b.targets.forEach(([x, y], i) => {
    const q = clamp((t - i * 0.045) * 1.48)
    if (q <= 0 || q >= 1) return
    const px = x + q * 30
    const py = y + b.cardH * (21 / 119) - 89 * q
    const light = sin(q * PI)
    paint(() => {
      g.globalAlpha *= 1 - s((q - 0.48) / 0.42)
      five(px, py, 11 + 15 * light, gold, 4 * q)
    })
    plus(() => {
      glow(px, py, 48, 48, cl, light)
      glitter(px, py, 84, 70, 30, gold, light)
      star(px, py, 36, Math.exp(-((q - 0.52) ** 2) / 0.013))
    })
  })
}

function selectStar(b: IsoBrush) {
  const { t, cl, amp, clamp, plus, path, star, glow, shoot, ring, glitter } = b
  const target = b.targets[0]
  if (!target) return
  const [x, y] = target
  const firstRow = Math.min(y, ...b.cards.map(([, cy]) => cy))
  const pts: Point[] = [
    [529, firstRow - 397],
    [445, firstRow - 267],
    [519, firstRow - 214],
    [466, firstRow - 106],
    [338, firstRow - 72],
    target,
  ]
  const along = (f: number): Point => {
    const k = Math.min(4, Math.floor(f * 5))
    const start = pts[k]
    const end = pts[k + 1]
    if (!start || !end) return target
    const h = f * 5 - k
    return [start[0] + (end[0] - start[0]) * h, start[1] + (end[1] - start[1]) * h]
  }
  const z = clamp((t - 0.02) * 1.52)
  plus(() => {
    for (let j = 0; j < z * 5; j++) {
      const p = along(j / 5)
      path([p, along(Math.min(z, (j + 1) / 5))], 2, cl, amp)
      star(p[0], p[1], 16, amp)
      glow(p[0], p[1], 22, 22, cl, amp)
    }
    shoot(along, t * 1.52, cl, 1.12)
    if (z <= 0.94) return
    const w = b.cardW / 288
    const h = b.cardH / 119
    glow(x, y, 155 * w, 73 * h, cl, amp * 0.7)
    ring(x, y, 119 * w, 43 * h, cl, amp, 2)
    star(x, y, 54, amp)
    glitter(x, y, 235 * w, 118 * h, 48, cl, amp)
  })
}

export function paintCards(b: IsoBrush) {
  switch (b.spell) {
    case 'futatsukeshi':
      return erase(b)
    case 'yobinaoshi':
      return recall(b)
    case 'betsunomichi':
      return change(b)
    case 'saabisu':
      return easy(b)
    case 'erabiboshi':
      return selectStar(b)
  }
}
