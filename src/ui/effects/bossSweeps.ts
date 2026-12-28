import { craftSweeps } from './craftSweeps.ts'
import { desertSweeps } from './desertSweeps.ts'
import { paintEigonSweep } from './eigonSweep.ts'
import { FOX_TAILS, type SweepId } from './enemyVisual.ts'
import { paintKumagonSweep } from './kumagonSweep.ts'
import { skySweeps } from './skySweeps.ts'
import { flame } from './spellPaint.ts'
import { clamp, ease, glow, noise, type SweepPainter, spark, stroke } from './sweepBrush.ts'

// 五つ火の舞。五本の尾から同時に灯り、左右に開いた火が交差して仲間の前へ落ちる。
const gouen: SweepPainter = ({ c, t, at, s, targets }) => {
  const { sin, cos, PI } = Math
  const age = clamp(2 * t - 1)
  if (t < 0.64) {
    FOX_TAILS.forEach(({ x, y }, i) => {
      const origin = at(x, y)
      const target = targets[Math.floor(((i + 0.5) * targets.length) / 5)]
      if (!target) return
      const start = 0.14 + 0.018 * Math.abs(i - 2)
      const p = clamp((t - start) / (0.5 - start))
      const path = (u: number) => {
        const a = u * PI
        return {
          x:
            origin.x +
            (target.x - origin.x) * u * u +
            s * sin(a) * ((i - 2) * 19 + 42 * sin(a * 1.62 + i * 1.76)),
          y: origin.y + (target.y - origin.y) * u * u - s * sin(a) * (22 + 10 * cos(i * 3)),
        }
      }
      c.save()
      c.globalAlpha *= ease(t / 0.13) * (1 - ease(age * 3.6))
      const tip = path(p)
      const tail = clamp(p - 0.47 + age)
      const col = i % 2 ? '#ff6120' : '#ff9626'
      c.lineCap = 'round'
      for (let j = 0; j < 20; j++) {
        const u = p - ((p - tail) * j) / 20
        const q = path(u)
        const k = 1 - j / 20
        const r = sin(u * 14 + i * 4 - t * 25) * 9 * s
        glow(c, q.x + r, q.y, 22 * s * k, col, 0.42 * k)
        c.beginPath()
        c.moveTo(q.x + r, q.y)
        const next = path(u + 0.028)
        c.lineTo(next.x + r * k, next.y)
        stroke(c, j % 3 ? '#ffcc52a8' : '#fff4c4ce', k * 3 * s)
        spark(
          c,
          q.x + sin(j * 7 + i) * 18 * s,
          q.y - 54 * s * noise(j + 5 * i) * p,
          2.4 * s * k,
          '#ffeeb1',
          t * 13 + i,
        )
      }
      glow(c, tip.x, tip.y, 39 * s, '#ff5a00', 0.92)
      c.translate(tip.x, tip.y)
      c.scale(s, s)
      for (let j = -1; j <= 1; j++) {
        c.save()
        c.rotate(j * 0.59 + 0.24 * sin(t * 43 + i))
        flame(
          c,
          (32 + 8 * cos(t * 40 + i + j)) * (1 - 0.24 * Math.abs(j)),
          13,
          13 * sin(i + t * 36 + j),
        )
        c.restore()
      }
      glow(c, 0, -7, 12, '#fffbc6')
      c.restore()
    })
  }
  if (t < 0.5) return
  for (const [i, target] of targets.entries()) {
    c.save()
    c.translate(target.x, target.y)
    c.scale(s, s)
    const fade = (1 - age) ** 2
    glow(c, 0, -5, 101, '#ff6113', fade)
    glow(c, 0, 0, 56, '#fff7b1', fade)
    for (let j = -4; j <= 4; j++) {
      c.save()
      c.globalAlpha *= clamp(1 - age * 1.55)
      c.rotate(j * 0.3)
      const p = ease(age * 3.7)
      c.translate(0, -33 * p)
      flame(
        c,
        (0.52 + p) * (55 + 22 * cos(i * 7 + j * 13 + age * 13)) * fade,
        23 * fade,
        16 * sin(j + age * 25),
      )
      c.restore()
    }
    for (let j = 0; j < 64; j++) {
      const n = 89 * i + j
      const u = age - 0.12 * noise(n)
      if (u <= 0) continue
      const x = sin(n * 15) * 125 * u
      const y = u * (135 * u - 90 - 207 * noise(n * 3))
      const r = (0.6 + noise(n + 41) * 2) * clamp(4 - 4 * age)
      glow(c, x, y, r * 3, '#ff6312', 0.85)
      spark(c, x, y, r * 1.8, '#ffe989', n + u * 8)
    }
    c.restore()
  }
}
export const bossSweeps = {
  kumagon: ({ c, t, from, targets, width, height }) =>
    paintKumagonSweep(c, t, from, targets, width, height),
  oodakon: ({ c, t, from, targets, width, height }) =>
    paintEigonSweep(c, t, from, targets, width, height),
  ...desertSweeps,
  ...craftSweeps,
  gouen,
  ...skySweeps,
} satisfies Record<SweepId, SweepPainter>

export { paintEnemyWarning, warningOrigin } from './enemyWarning.ts'
