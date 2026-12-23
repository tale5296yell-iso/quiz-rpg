// 物語の場面の音（M22）。耳で聞く前に、壊れた音（割れ・無音・つなぎ目の段差）でないことを確かめる

import { describe, expect, it } from 'vitest'
import { STORY_SOUND_RATE, storyWave } from './ambience.ts'

const LOOPS = ['waves', 'wind', 'fire', 'birds'] as const
const CUES = ['paper', 'snap', 'splash', 'glint', 'fireworks', 'laugh'] as const
const peakOf = (wave: Float32Array) => wave.reduce((max, x) => Math.max(max, Math.abs(x)), 0)

describe('物語の場面の音', () => {
  it.each([...LOOPS, ...CUES])('%s：壊れた値がなく、いちばん大きい所が 1', (id) => {
    const wave = storyWave(id)
    expect(wave.every((x) => Number.isFinite(x))).toBe(true)
    expect(peakOf(wave)).toBeCloseTo(1, 5)
  })
  it.each(LOOPS)('%s：くり返しのつなぎ目で、となりの標本との差が ふだんより大きくない', (id) => {
    const wave = storyWave(id)
    const steps = wave.slice(1).map((x, i) => Math.abs(x - (wave[i] ?? 0)))
    const seam = Math.abs((wave[0] ?? 0) - (wave.at(-1) ?? 0))
    expect(seam).toBeLessThanOrEqual(peakOf(steps))
  })
  it.each(CUES)('%s：最後は ほとんど無音（ぷつっと切れない）', (id) => {
    expect(peakOf(storyWave(id).slice(-STORY_SOUND_RATE / 50))).toBeLessThan(0.05)
  })
  it.each(LOOPS)(
    '%s：静かな場面で急に弾けない（たき火の音が爆発のように聞こえた。いその指摘 2026-12-14）',
    (id) => {
      const wave = storyWave(id)
      const loud = (from: number, seconds: number) => {
        const part = wave.slice(from, from + Math.round(seconds * STORY_SOUND_RATE))
        return Math.sqrt(part.reduce((sum, x) => sum + x * x, 0) / part.length)
      }
      const step = Math.round(0.02 * STORY_SOUND_RATE)
      const whole = loud(0, wave.length / STORY_SOUND_RATE)
      for (let at = step; at + step < wave.length; at += step)
        expect(loud(at, 0.02) - loud(at - step, 0.02)).toBeLessThan(whole * 1.2)
    },
  )
})
