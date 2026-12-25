// 曲の波形の計算（M11 の D1・C3）

import { describe, expect, it } from 'vitest'
import { TAIL_SECONDS } from './instruments.ts'
import { peakOf, rmsOf } from './loop.ts'
import { BGM_SAMPLE_RATE, buildTable, reverb, synthesize } from './synth.ts'
import { SCORE_IDS, TRACKS, type TrackDef, totalSeconds } from './tracks.ts'

/** テスト用の短い曲（2小節） */
const tiny: TrackDef = {
  bpm: 120,
  stepsPerBar: 4,
  bars: 2,
  parts: [
    { inst: 'flute', gain: 0.5, notes: 'C5 - E5 . | G5 - - .' },
    { inst: 'harp', gain: 0.3, notes: 'C4 E4 G4 C5 | C4 E4 G4 C5' },
    { inst: 'drums', gain: 0.3, notes: 'k h s h | k h s h' },
  ],
}

describe('波形の表', () => {
  it('振れ幅は 1 にそろう', () => {
    expect(peakOf(buildTable([1]))).toBeCloseTo(1)
    expect(peakOf(buildTable([1, 0.5, 0.25]))).toBeCloseTo(1)
  })
})

describe('残響', () => {
  it('遺跡から天文台の6曲だけ高音を抑え、静かな場所ほど長く響かせる', () => {
    const areas = ['ruins', 'fruit', 'snow', 'festival', 'factory', 'observatory'] as const
    expect(SCORE_IDS.filter((id) => TRACKS[id].lowpassHz !== undefined)).toEqual(areas)
    const rate = BGM_SAMPLE_RATE
    const impulse = new Float32Array(Math.round(rate * TAIL_SECONDS))
    impulse[0] = 1
    const tails = areas.map((id) => {
      expect(TRACKS[id].acoustics).toBe(id)
      const wet = reverb(impulse, rate, TRACKS[id].acoustics)
      expect(peakOf(wet.subarray(-rate / 10))).toBeLessThan(0.0001)
      return rmsOf(wet.subarray(rate / 2))
    })
    expect(new Set(tails).size).toBe(areas.length)
    expect(tails[areas.indexOf('festival')]).toBe(Math.min(...tails))
    expect(tails[areas.indexOf('observatory')]).toBe(Math.max(...tails))
    expect(TRACKS.observatory.level).toBeLessThan(TRACKS.snow.level ?? 1)
  })

  it('海の底の神殿では直接音から少し間を置いて長く響き、つなぎ目までに減衰する', () => {
    expect(SCORE_IDS.filter((id) => TRACKS[id].acoustics === 'temple')).toEqual(['seatemple'])
    const rate = BGM_SAMPLE_RATE
    const impulse = new Float32Array(Math.round(rate * TAIL_SECONDS))
    impulse[0] = 1
    const normal = reverb(impulse, rate)
    const temple = reverb(impulse, rate, TRACKS.seatemple.acoustics)
    expect(peakOf(normal.subarray(0, rate * 0.045))).toBeGreaterThan(0)
    expect(peakOf(temple.subarray(0, rate * 0.045))).toBe(0)
    expect(peakOf(temple.subarray(0, rate * 0.1))).toBeGreaterThan(0)
    expect(rmsOf(temple.subarray(rate))).toBeGreaterThan(rmsOf(normal.subarray(rate)))
    expect(peakOf(temple.subarray(-rate / 10))).toBeLessThan(0.0001)
  })

  it('1つの音から、しだいに消える響きが続く', () => {
    const input = new Float32Array(BGM_SAMPLE_RATE * 2)
    input[0] = 1
    const out = reverb(input, BGM_SAMPLE_RATE)
    const early = peakOf(out.subarray(0, BGM_SAMPLE_RATE / 4))
    const late = peakOf(out.subarray(BGM_SAMPLE_RATE, BGM_SAMPLE_RATE * 2))
    expect(early).toBeGreaterThan(0)
    expect(late).toBeGreaterThan(0)
    expect(late).toBeLessThan(early)
  })
})

describe('synthesize', () => {
  it('前奏＋1周の長さで、無音でなく、大きさがそろい、毎回同じ音', () => {
    const a = synthesize(tiny)
    expect(a.length).toBe(Math.round(totalSeconds(tiny) * BGM_SAMPLE_RATE))
    expect(rmsOf(a)).toBeGreaterThan(0.15)
    expect(peakOf(a)).toBeLessThan(0.95)
    expect(Array.from(synthesize(tiny).subarray(0, 2000))).toEqual(Array.from(a.subarray(0, 2000)))
  })

  it.each(SCORE_IDS)('本番の曲 %s を作れて、聞こえる大きさがそろい、音が割れない', (id) => {
    const wave = synthesize(TRACKS[id])
    // 1回だけ鳴らす曲は、余韻を後ろに残す
    const tail = TRACKS[id].once === true ? Math.round(TAIL_SECONDS * BGM_SAMPLE_RATE) : 0
    expect(wave.length).toBe(Math.round(totalSeconds(TRACKS[id]) * BGM_SAMPLE_RATE) + tail)
    // 平均の大きさは 0.2 にそろえる（大きすぎる瞬間を抑えるので、少し下がる）
    const level = TRACKS[id].level ?? 1
    expect(rmsOf(wave)).toBeGreaterThan(0.17 * level)
    expect(rmsOf(wave)).toBeLessThan(0.21 * level)
    expect(peakOf(wave)).toBeLessThan(0.95)
    expect(wave.every((v) => Number.isFinite(v))).toBe(true)
  })
})
