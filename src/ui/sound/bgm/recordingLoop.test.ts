import { expect, it } from 'vitest'
import { prepareRecordingLoop } from './recordingLoop.ts'
import { RECORDING_IDS } from './tracks.ts'

// 配信用MP3の長さ（秒）。末尾の余白だけでなく、拍に合わせて折り返せるかも調べる。
const cases = [
  ['ice', 36, 86, 48],
  ['bond', 35.53, 76, 40],
  ['forest', 43.778, 98, 64],
  ['fruit', 35.336, 112, 64],
  ['library', 39.988, 126, 72],
  ['volcano', 39.955, 108, 68],
  ['darkforest', 39.98, 96, 56],
  ['home', 48, 80, 56],
] as const

it.each(cases)(
  '%s は初回の出だしを残し、末尾に次の周を重ねて同じ拍に戻る',
  (id, duration, bpm, beats) => {
    for (const sampleRate of [44100, 48000]) {
      const data = new Float32Array(Math.round(duration * sampleRate))
      // 冒頭の5秒だけに試験信号を置く。戻り先を1標本でもずらすと照合できない。
      for (let i = 0; i < 5 * sampleRate; i++) data[i] = 0.5 + i / (10 * sampleRate)
      const intro = data.slice(0, 5 * sampleRate)
      const { loopStart, loopEnd } = prepareRecordingLoop(id, {
        sampleRate,
        duration,
        numberOfChannels: 1,
        getChannelData: () => data,
      })
      expect(loopStart).toBeGreaterThan(0)
      expect(loopEnd).toBeLessThan(duration)
      expect(Math.abs(loopEnd - loopStart - (beats * 60) / bpm)).toBeLessThan(0.01)
      const start = Math.round(loopStart * sampleRate)
      const end = Math.round(loopEnd * sampleRate)
      expect(intro.every((v, i) => v === data[i])).toBe(true)
      expect(data[end - 1]).toBe(intro[start - 1])
      expect(data[end - Math.round(sampleRate * 0.04)]).toBeGreaterThan(0)
      expect(data[end]).toBe(0)
    }
  },
)

it('既にループする録音や短い録音はそのまま使う', () => {
  const getChannelData = () => {
    throw new Error('補正の必要なし')
  }
  for (const id of RECORDING_IDS) {
    const duration = cases.some(([name]) => name === id) ? 10 : 60
    expect(
      prepareRecordingLoop(id, {
        duration,
        numberOfChannels: 1,
        sampleRate: 48000,
        getChannelData,
      }),
    ).toEqual({ loopStart: 0, loopEnd: duration })
  }
})
