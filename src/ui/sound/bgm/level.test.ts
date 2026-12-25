import { expect, test } from 'vitest'
import { balanceScore, integratedLufs, recordingGain } from './level.ts'
import { RECORDING_IDS } from './tracks.ts'

const rate = 22050

test('録音は音を大きくせず、通常戦にそろえる', () => {
  for (const id of RECORDING_IDS) {
    expect(recordingGain(id)).toBeGreaterThan(0)
    expect(recordingGain(id)).toBeLessThanOrEqual(1)
  }
  expect(recordingGain('battle')).toBe(1)
  expect(20 * Math.log10(recordingGain('ice'))).toBeCloseTo(-0.3)
  expect(20 * Math.log10(recordingGain('home')) - 16.9).toBeCloseTo(-21.64, 2)
  expect(20 * Math.log10(recordingGain('bond')) - 19.4).toBeCloseTo(-19.7, 2)
})

test('無音、400ms 未満、静かな素材は増幅しない', () => {
  for (const samples of [
    new Float32Array(rate),
    new Float32Array(100).fill(1),
    new Float32Array(rate).fill(0.01),
  ]) {
    const before = samples.slice()
    expect(integratedLufs(samples, rate)).toBeLessThan(-17.2)
    expect(balanceScore(samples, rate)).toEqual(before)
  }
})

test('1周に固定係数を適用し、会話中の減音は保つ', () => {
  // 無音の前後を含む検査用の疑似乱数列
  const samples = new Float32Array(rate * 3)
  for (let i = rate; i < 2 * rate; i++) samples[i] = (((i * i) % 101) - 50) / 64
  const normal = balanceScore(samples.slice(), rate)
  const quiet = balanceScore(samples.slice(), rate, 0.75)
  expect(integratedLufs(normal, rate)).toBeCloseTo(-17.2, 2)
  expect(integratedLufs(quiet, rate)).toBeCloseTo(-17.2 + 20 * Math.log10(0.75), 2)
  for (const i of [0, rate, rate + 5, rate * 2 - 1, rate * 2])
    expect(quiet[i]).toBeCloseTo((normal[i] ?? 0) * 0.75, 6)
})
