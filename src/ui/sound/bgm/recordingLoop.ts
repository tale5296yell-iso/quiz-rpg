import type { RecordingId } from './tracks.ts'

// 末尾でフェードする録音は、消える前に次の周へ移る。
// 1周の長さは拍数とテンポから求め、重ねる区間の波形が合うよう数ms調整した。
// start は2周目の戻り先。直前の fade 秒を終盤の同じ拍に重ねる。すべて秒単位。
type Join = { period: number; start: number; fade: number }
const joins: Partial<Record<RecordingId, Join>> = {
  ice: { period: 33.48612, start: 0.085, fade: 0.085 }, // 86 BPM・48拍
  bond: { period: 31.58136, start: 2.21, fade: 0.33 }, // 76 BPM・40拍
  forest: { period: 39.18816, start: 3.56, fade: 0.38 }, // 98 BPM・64拍
  fruit: { period: 34.28449, start: 0.09, fade: 0.08 }, // 112 BPM・64拍
  library: { period: 34.28866, start: 4.24, fade: 0.19 }, // 126 BPM・72拍
  volcano: { period: 37.77791, start: 0.38, fade: 0.2 }, // 108 BPM・68拍
  darkforest: { period: 35, start: 0.31, fade: 0.17 }, // 96 BPM・56拍
  home: { period: 42.00621, start: 3.62, fade: 0.26 }, // 80 BPM・56拍
}

/** デコード直後の1回だけ末尾側を加工する。初回の出だしには触れず、曲全体の複製も作らない。 */
export function prepareRecordingLoop(
  id: RecordingId,
  buffer: Pick<AudioBuffer, 'duration' | 'sampleRate' | 'numberOfChannels' | 'getChannelData'>,
): { loopStart: number; loopEnd: number } {
  const join = joins[id]
  if (!join || join.start + join.period > buffer.duration) {
    return { loopStart: 0, loopEnd: buffer.duration }
  }
  const rate = buffer.sampleRate
  const start = Math.round(join.start * rate)
  const end = start + Math.round(join.period * rate)
  const width = Math.round(join.fade * rate)
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel)
    for (let i = 0; i < width; i++) {
      // 両端で傾きがゼロになるよう重ね、最後の標本は戻り先の直前の音に一致させる。
      const gain = 0.5 - 0.5 * Math.cos((Math.PI * i) / (width - 1))
      const j = end - width + i
      data[j] = (data[j] ?? 0) * (1 - gain) + (data[start - width + i] ?? 0) * gain
    }
  }
  return { loopStart: start / rate, loopEnd: end / rate }
}
