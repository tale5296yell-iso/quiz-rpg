// 曲の波形を裏のスレッド（Web Worker）で作る（M11 の D1）。計算は synth.ts の純粋関数。
// Worker を作れない環境では、主スレッドで計算する（少し待たせるが、鳴らないよりよい）。

import { balanceScore } from './level.ts'
import { BGM_SAMPLE_RATE, synthesize } from './synth.ts'
import { SCORE_IDS, type ScoreId, TRACKS } from './tracks.ts'

type Pending = (samples: Float32Array | null) => void

let worker: Worker | null | undefined
const pending = new Map<ScoreId, Pending[]>()

function settle(id: ScoreId, samples: Float32Array | null) {
  const waiting = pending.get(id) ?? []
  pending.delete(id)
  for (const resolve of waiting) resolve(samples)
}

function onMessage(event: MessageEvent<unknown>) {
  const data = event.data
  if (typeof data !== 'object' || data === null || !('id' in data) || !('samples' in data)) return
  const id = SCORE_IDS.find((t) => t === data.id)
  if (id === undefined) return
  // Worker で作れなかった（古い Safari で転送の書き方が通らないなど）ときは、主スレッドで作り直す
  settle(id, data.samples instanceof Float32Array ? data.samples : synthesizeHere(id))
}

function getWorker(): Worker | null {
  if (worker !== undefined) return worker
  try {
    worker = new Worker(new URL('./synth.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = onMessage
    worker.onerror = () => {
      // 壊れた Worker は捨て、待っている曲は主スレッドで作り直す
      worker?.terminate()
      worker = null
      for (const id of [...pending.keys()]) settle(id, synthesizeHere(id))
    }
  } catch {
    worker = null
  }
  return worker
}

function synthesizeHere(id: ScoreId): Float32Array | null {
  try {
    return balanceScore(synthesize(TRACKS[id]), BGM_SAMPLE_RATE, TRACKS[id].level)
  } catch {
    return null
  }
}

/** 曲を1周分の波形にする（モノラル・BGM_SAMPLE_RATE）。できなければ null */
export function renderTrack(id: ScoreId): Promise<Float32Array | null> {
  return new Promise((resolve) => {
    const w = getWorker()
    if (w === null) {
      // 主スレッドで計算する（画面の描き替えを先に済ませるため、次の機会に）
      setTimeout(() => resolve(synthesizeHere(id)), 0)
      return
    }
    const waiting = pending.get(id)
    if (waiting !== undefined) {
      waiting.push(resolve)
      return
    }
    pending.set(id, [resolve])
    w.postMessage({ id })
  })
}
