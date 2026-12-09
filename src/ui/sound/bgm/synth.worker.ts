// 曲の波形を裏のスレッドで計算する（M11 の D1）。render.ts から使う。
// 受け取る：{ id }。返す：{ id, samples }（samples は Float32Array。手放して渡す）。失敗したら { id, samples: null }。

import { synthesize } from './synth.ts'
import { TRACK_IDS, TRACKS, type TrackId } from './tracks.ts'

function trackIdOf(data: unknown): TrackId | null {
  if (typeof data !== 'object' || data === null || !('id' in data)) return null
  const id = data.id
  return TRACK_IDS.find((t) => t === id) ?? null
}

self.onmessage = (event: MessageEvent<unknown>) => {
  const id = trackIdOf(event.data)
  if (id === null) return
  try {
    const samples = synthesize(TRACKS[id])
    self.postMessage({ id, samples }, { transfer: [samples.buffer] })
  } catch {
    self.postMessage({ id, samples: null })
  }
}
