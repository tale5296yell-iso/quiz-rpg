// 曲の波形を裏のスレッドで計算する（M11 の D1）。render.ts から使う。
// 受け取る：{ id }。返す：{ id, samples }（samples は Float32Array。手放して渡す）。失敗したら { id, samples: null }。

import { balanceScore } from './level.ts'
import { BGM_SAMPLE_RATE, synthesize } from './synth.ts'
import { SCORE_IDS, type ScoreId, TRACKS } from './tracks.ts'

function trackIdOf(data: unknown): ScoreId | null {
  if (typeof data !== 'object' || data === null || !('id' in data)) return null
  const id = data.id
  return SCORE_IDS.find((t) => t === id) ?? null
}

self.onmessage = (event: MessageEvent<unknown>) => {
  const id = trackIdOf(event.data)
  if (id === null) return
  try {
    const samples = balanceScore(synthesize(TRACKS[id]), BGM_SAMPLE_RATE, TRACKS[id].level)
    self.postMessage({ id, samples }, { transfer: [samples.buffer] })
  } catch {
    self.postMessage({ id, samples: null })
  }
}
