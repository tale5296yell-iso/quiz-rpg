import type { RecordingId } from './tracks.ts'

// 同じモノラルの基準で、今の通常戦・洞窟の大きさにそろえる。効果音と演出時の減音は別。
const TARGET_LUFS = -17.2

// 配信用の MP3 全体の実測値。差し替え時は ffmpeg の ebur128 の I を更新する。
const recordingLufs: Readonly<Record<RecordingId, number>> = {
  title: -16.9,
  map: -17.2,
  battle: -17.2,
  boss: -16.8,
  forest: -17,
  cave: -17.2,
  fruit: -16.9,
  library: -17.2,
  volcano: -16.9,
  toyland: -16.4,
  skytemple: -15.1,
  ice: -16.9,
  darkforest: -14.4,
  castle: -15.5,
  home: -16.9,
  bond: -19.4,
}

export function recordingGain(id: RecordingId): number {
  // 家と手紙の場面は、録音に切り替える前と同じ比率で会話の余白を残す。
  const level = id === 'home' ? 0.6 : id === 'bond' ? 0.75 : 1
  return Math.min(1, level * 10 ** ((TARGET_LUFS - recordingLufs[id]) / 20))
}

/** モノラルの統合ラウドネス（BS.1770）。400ms 窓を 100ms ずつずらし、無音と静かな余韻を除く。 */
export function integratedLufs(samples: Float32Array, rate: number): number {
  // K 特性の高域シェルフと低域カット。測定専用で、再生する音の周波数特性は変えない。
  const k = Math.tan((Math.PI * 1681.974450955533) / rate)
  const v = 10 ** (3.999843853973347 / 20)
  const q = k / 0.7071752369554196
  const d = 1 + q + k * k
  const b0 = (v + v ** 0.4996667741545416 * q + k * k) / d
  const b1 = (2 * (k * k - v)) / d
  const b2 = (v - v ** 0.4996667741545416 * q + k * k) / d
  const a1 = (2 * (k * k - 1)) / d
  const a2 = (1 - q + k * k) / d
  const h = Math.tan((Math.PI * 38.13547087602444) / rate)
  const r = h / 0.5003270373238773
  const c1 = (2 * (h * h - 1)) / (1 + r + h * h)
  const c2 = (1 - r + h * h) / (1 + r + h * h)

  let s1 = 0
  let s2 = 0
  let t1 = 0
  let t2 = 0
  const step = Math.round(rate / 10)
  const blocks: number[] = []
  let energy = 0
  let count = 0
  for (const x of samples) {
    const y = b0 * x + s1
    s1 = b1 * x - a1 * y + s2
    s2 = b2 * x - a2 * y
    const z = y + t1
    t1 = -2 * y - c1 * z + t2
    t2 = y - c2 * z
    energy += z * z
    if (++count === step) {
      blocks.push(energy / step)
      energy = 0
      count = 0
    }
  }
  const absolute = 10 ** ((-70 + 0.691) / 10)
  const windows: number[] = []
  for (let i = 3; i < blocks.length; i++) {
    const mean =
      ((blocks[i] ?? 0) + (blocks[i - 1] ?? 0) + (blocks[i - 2] ?? 0) + (blocks[i - 3] ?? 0)) / 4
    if (mean >= absolute) windows.push(mean)
  }
  if (windows.length === 0) return -Infinity
  const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length
  const relative = average(windows) / 10
  return -0.691 + 10 * Math.log10(average(windows.filter((n) => n >= relative)))
}

/** 書き出し直後に1周分をまとめて補正する。場面固有の静けさを保ち、増幅はしない。 */
export function balanceScore(samples: Float32Array, rate: number, level = 1): Float32Array {
  const gain = Math.min(1, level * 10 ** ((TARGET_LUFS - integratedLufs(samples, rate)) / 20))
  if (gain < 1) {
    for (let i = 0; i < samples.length; i++) samples[i] = (samples[i] ?? 0) * gain
  }
  return samples
}
