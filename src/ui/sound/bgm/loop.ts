// ループのつなぎ目と、曲の大きさ（M11 の D1）。純粋（Float32Array だけを扱い、Web Audio に触れない）。
// 1周の後にはみ出した余韻（残響や、のばした音の消え際）を、ループの頭に足して、決まった長さにする。
// こうすると、ループで回したときに、終わりの余韻が次の周の頭に自然に重なり、つなぎ目で音が切れない。
// 前奏（最初の1回だけ鳴る部分）がある曲は、余韻を前奏の後（ループの頭）に重ねる。

/**
 * 書き出した音（前奏＋1周＋余韻）を、余韻をループの頭に重ねた長さ end にする。
 * loopStart はループの頭（前奏がなければ 0）
 */
export function wrapTail(
  samples: Float32Array,
  end: number,
  loopStart = 0,
  rate = 0,
): Float32Array {
  const out = samples.slice(0, end)
  const loopLength = end - loopStart
  for (let i = end; i < samples.length; i++) {
    const j = loopStart + ((i - end) % loopLength)
    out[j] = (out[j] ?? 0) + (samples[i] ?? 0)
  }
  // 前奏の末尾と曲の末尾は波形が違う。どちらから本編に入っても段差が出ないよう、
  // 前後3msだけ滑らかにゼロへ寄せる。余韻を重ねた後に行い、拍の位置は変えない。
  if (loopStart > 0) {
    const width = Math.min(Math.round(rate * 0.003), loopStart, Math.floor(loopLength / 2))
    for (let i = 0; i < width; i++) {
      const gain = 0.5 - 0.5 * Math.cos((Math.PI * i) / width)
      for (const index of [loopStart - 1 - i, loopStart + i, end - 1 - i]) {
        out[index] = (out[index] ?? 0) * gain
      }
    }
  }
  return out
}

/** いちばん大きい振れ幅 */
export function peakOf(samples: Float32Array): number {
  let peak = 0
  for (const v of samples) {
    const a = Math.abs(v)
    if (a > peak) peak = a
  }
  return peak
}

/** 平均の大きさ（二乗平均の平方根） */
export function rmsOf(samples: Float32Array): number {
  if (samples.length === 0) return 0
  let sum = 0
  for (const v of samples) sum += v * v
  return Math.sqrt(sum / samples.length)
}

/** 振れ幅のいちばん大きいところを target にそろえる。無音ならそのまま */
export function normalize(samples: Float32Array, target: number): Float32Array {
  const peak = peakOf(samples)
  if (peak === 0) return samples
  const k = target / peak
  return samples.map((v) => v * k)
}

/**
 * 平均の大きさを targetRms にそろえ、knee を超える瞬間だけを ceiling に向けてなだらかに抑える
 * （曲ごとの聞こえる大きさをそろえる。いちばん大きい瞬間でそろえると、太鼓の強い曲が全体に小さく聞こえた。
 * M11 でユーザーの指摘「ボスが小さい」）。無音ならそのまま
 */
export function loudness(
  samples: Float32Array,
  targetRms: number,
  knee: number,
  ceiling: number,
): Float32Array {
  const rms = rmsOf(samples)
  if (rms === 0) return samples
  const k = targetRms / rms
  const room = ceiling - knee
  return samples.map((raw) => {
    const v = raw * k
    const a = Math.abs(v)
    if (a <= knee) return v
    const limited = knee + room * Math.tanh((a - knee) / room)
    return v < 0 ? -limited : limited
  })
}
