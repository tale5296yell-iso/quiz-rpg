// 曲の波形を直接計算する（M11 の D1。実装のときに改めた：10章）。純粋（Web Audio・DOM・Math.random を使わない）。
// Web Audio の OfflineAudioContext は音符ごとにノードを作るため、800音で3秒以上かかった（PC）。
// ここでは波形の表・音の包絡・1次の低域通過・Schroeder 型の残響を自前で計算し、Web Worker で回す（render.ts）。
// 同じ曲は毎回同じ音になり（ノイズも決まった乱数）、テストで確かめられる。

import {
  AREA_REVERB,
  DRUMS,
  INSTRUMENTS,
  type Instrument,
  type InstrumentId,
  REVERB,
  TAIL_SECONDS,
} from './instruments.ts'
import { loudness, normalize, wrapTail } from './loop.ts'
import { type DrumId, midiToHz, parsePart } from './score.ts'
import { introSeconds, stepSeconds, type TrackDef, totalSeconds } from './tracks.ts'

/** 書き出しの標本化周波数（メモリと計算を抑える。D1） */
export const BGM_SAMPLE_RATE = 22_050
/** 曲ごとの大きさ：平均の大きさをそろえ、knee を超える瞬間だけを ceiling に向けて抑える（loop.ts の loudness） */
const TARGET_RMS = 0.2
const LIMIT_KNEE = 0.7
const LIMIT_CEILING = 0.95
/** 波形の表の大きさ（2 のべき乗） */
const TABLE_SIZE = 2048
const TABLE_MASK = TABLE_SIZE - 1
/** ノコギリ波・三角波の倍音の数（高い音で標本化周波数の半分を超えて濁らないように控えめ） */
const SAW_HARMONICS = 10
const TRIANGLE_HARMONICS = 9
/** 音が消えたとみなす大きさ（音量に対する割合） */
const SILENT = 1e-4
/** ビブラート・高さの下がり・低域通過の切り替えを計算し直す間隔（標本） */
const CONTROL_EVERY = 16
/** ビブラートが深くなるまでの時間（秒） */
const VIBRATO_RAMP = 0.2
/** ティンパニの高さが下がる速さ（秒）、金管の低域通過が戻る速さ（秒） */
const PITCH_DROP_TAU = 0.04
const FILTER_ENV_TAU = 0.12
/** ノイズの乱数の種（決まった音にする） */
const NOISE_SEED = 0x2f6b

const TAU = Math.PI * 2

// ---- 波形の表 ----

function harmonicsOf(wave: Instrument['wave']): readonly number[] {
  if (typeof wave !== 'string') return wave.harmonics
  switch (wave) {
    case 'sine':
      return [1]
    case 'triangle':
      // 奇数倍音を 1/n² で、符号を交互に
      return Array.from({ length: TRIANGLE_HARMONICS }, (_, i) => {
        const n = i + 1
        if (n % 2 === 0) return 0
        return ((n - 1) / 2) % 2 === 0 ? 1 / (n * n) : -1 / (n * n)
      })
    case 'sawtooth':
      return Array.from({ length: SAW_HARMONICS }, (_, i) => 1 / (i + 1))
  }
}

/** 倍音の強さから1周期の波形の表を作る（振れ幅は 1 にそろえる） */
export function buildTable(harmonics: readonly number[]): Float32Array {
  const table = new Float32Array(TABLE_SIZE)
  harmonics.forEach((amp, h) => {
    if (amp === 0) return
    for (let i = 0; i < TABLE_SIZE; i++) {
      table[i] = (table[i] ?? 0) + amp * Math.sin((TAU * (h + 1) * i) / TABLE_SIZE)
    }
  })
  return normalize(table, 1)
}

// ---- 決まった乱数（ノイズ） ----

function makeNoise(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    // mulberry32
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 1次の低域通過の係数 */
function onePole(fc: number, rate: number): number {
  return 1 - Math.exp((-TAU * Math.min(fc, rate * 0.45)) / rate)
}

// ---- 楽器の音 ----

type Mix = { readonly dry: Float32Array; readonly send: Float32Array; readonly rate: number }

function addVoice(
  mix: Mix,
  inst: Instrument,
  table: Float32Array,
  midi: number,
  t0: number,
  dur: number,
  gain: number,
) {
  const { dry, send, rate } = mix
  const hz = midiToHz(midi)
  const start = Math.round(t0 * rate)
  const last = Math.min(dry.length, Math.round((t0 + dur + inst.release * 3) * rate))
  const holdEnd = Math.round(dur * rate)
  const attack = Math.max(1, Math.round(inst.attack * rate))
  const kDecay = 1 - Math.exp(-1 / Math.max(1, (inst.decay / 3) * rate))
  const kRelease = 1 - Math.exp(-1 / Math.max(1, (inst.release / 3) * rate))
  const sustain = gain * inst.sustain
  const silent = gain * SILENT

  const detune = inst.detune ?? 0
  const offsets = detune === 0 ? [1] : [2 ** (-detune / 2 / 1200), 2 ** (detune / 2 / 1200)]
  const phases = offsets.map(() => 0)
  const voiceGain = 1 / offsets.length
  const baseInc = (hz * TABLE_SIZE) / rate

  let env = 0
  let lp1 = 0
  let lp2 = 0
  let k = 1
  let mod = 1
  for (let n = 0; start + n < last; n++) {
    const t = n / rate
    if (n % CONTROL_EVERY === 0) {
      mod = 1
      if (inst.vibrato !== undefined && t > inst.vibrato.delay) {
        const depth = Math.min(1, (t - inst.vibrato.delay) / VIBRATO_RAMP) * inst.vibrato.cents
        mod *= 2 ** ((depth * Math.sin(TAU * inst.vibrato.rate * t)) / 1200)
      }
      if (inst.pitchDrop !== undefined) {
        mod *= 1 + (inst.pitchDrop - 1) * Math.exp(-t / PITCH_DROP_TAU)
      }
      if (inst.lowpass !== undefined) {
        const boost = inst.lowpass.env ?? 0
        const open = t < inst.attack ? 1 : Math.exp(-(t - inst.attack) / FILTER_ENV_TAU)
        k = onePole(inst.lowpass.freq + boost * open, rate)
      }
    }
    if (n < attack) env = (gain * n) / attack
    else if (n < holdEnd) env += (sustain - env) * kDecay
    else {
      env += -env * kRelease
      if (env < silent) break
    }

    let s = 0
    for (let v = 0; v < offsets.length; v++) {
      const phase = phases[v] ?? 0
      const i = phase | 0
      const frac = phase - i
      const a = table[i] ?? 0
      const b = table[(i + 1) & TABLE_MASK] ?? 0
      s += a + (b - a) * frac
      let next = phase + baseInc * (offsets[v] ?? 1) * mod
      if (next >= TABLE_SIZE) next -= TABLE_SIZE
      phases[v] = next
    }
    s *= voiceGain
    if (inst.lowpass !== undefined) {
      lp1 += (s - lp1) * k
      lp2 += (lp1 - lp2) * k
      s = lp2
    }
    const out = s * env
    const at = start + n
    dry[at] = (dry[at] ?? 0) + out
    send[at] = (send[at] ?? 0) + out * inst.reverb
  }
}

function addDrum(mix: Mix, drum: DrumId, t0: number, gain: number, noise: () => number) {
  const { dry, send, rate } = mix
  const start = Math.round(t0 * rate)
  const put = (n: number, v: number) => {
    const at = start + n
    if (at >= dry.length) return
    dry[at] = (dry[at] ?? 0) + v
    send[at] = (send[at] ?? 0) + v * DRUMS.reverb
  }
  if (drum === 'k') {
    const d = DRUMS.k
    const length = Math.round(d.dur * 2 * rate)
    let phase = 0
    for (let n = 0; n < length; n++) {
      const t = n / rate
      const hz = d.to + (d.from - d.to) * Math.exp(-t / (d.dur / 4))
      phase += (TAU * hz) / rate
      put(n, Math.sin(phase) * gain * d.gain * Math.exp(-t / (d.dur / 3)))
    }
    return
  }
  if (drum === 's') {
    const d = DRUMS.s
    const length = Math.round(d.dur * 2 * rate)
    const kLow = onePole(d.low, rate)
    const kHigh = onePole(d.high, rate)
    let low = 0
    let high = 0
    for (let n = 0; n < length; n++) {
      const t = n / rate
      const x = noise() * 2 - 1
      low += (x - low) * kLow
      high += (x - low - high) * kHigh
      const body = Math.sin((TAU * d.body * n) / rate) * 0.5 * Math.exp(-t / 0.03)
      put(n, (high + body) * gain * d.gain * Math.exp(-t / (d.dur / 3)))
    }
    return
  }
  // ハイハットとシンバル：高いノイズ（シンバルは長く響く）
  const d = drum === 'c' ? DRUMS.c : DRUMS.h
  const length = Math.round(d.dur * 2 * rate)
  const kLow = onePole(d.highpass, rate)
  let low = 0
  for (let n = 0; n < length; n++) {
    const x = noise() * 2 - 1
    low += (x - low) * kLow
    put(n, (x - low) * gain * d.gain * Math.exp(-n / rate / (d.dur / 3)))
  }
}

// ---- 残響 ----

/** Schroeder 型の残響（並んだ櫛形フィルタ → 直列のオールパス） */
export function reverb(
  input: Float32Array,
  rate: number,
  acoustics?: TrackDef['acoustics'],
): Float32Array {
  const room = acoustics === undefined ? REVERB : AREA_REVERB[acoustics]
  const scale = rate / 44_100
  const out = new Float32Array(input.length)
  for (const delay of room.combs) {
    const buf = new Float32Array(Math.max(1, Math.round(delay * scale)))
    let idx = 0
    let store = 0
    for (let i = 0; i < input.length; i++) {
      const y = buf[idx] ?? 0
      store = y * (1 - room.damp) + store * room.damp
      buf[idx] = (input[i] ?? 0) + store * room.feedback
      out[i] = (out[i] ?? 0) + y
      idx = idx + 1 === buf.length ? 0 : idx + 1
    }
  }
  for (const delay of room.allpasses) {
    const buf = new Float32Array(Math.max(1, Math.round(delay * scale)))
    let idx = 0
    for (let i = 0; i < out.length; i++) {
      const x = out[i] ?? 0
      const b = buf[idx] ?? 0
      buf[idx] = x + b * room.allpassFeedback
      out[i] = b - x
      idx = idx + 1 === buf.length ? 0 : idx + 1
    }
  }
  const k = room.wet / room.combs.length
  return out.map((v) => v * k)
}

// ---- 曲 ----

/** 曲を、前奏＋1周分の波形にする（余韻をループの頭に重ね、大きさをそろえる） */
export function synthesize(track: TrackDef, rate = BGM_SAMPLE_RATE): Float32Array {
  // 前奏＋くり返す部分の長さ（end）と、ループの頭（loopStart）
  const end = Math.round(totalSeconds(track) * rate)
  const loopStart = Math.round(introSeconds(track) * rate)
  const total = end + Math.round(TAIL_SECONDS * rate)
  const mix: Mix = { dry: new Float32Array(total), send: new Float32Array(total), rate }
  const noise = makeNoise(NOISE_SEED)
  const tables = new Map<InstrumentId, Float32Array>()
  const dt = stepSeconds(track)

  for (const part of track.parts) {
    const parsed = parsePart(part.notes, track.stepsPerBar)
    if (part.inst === 'drums') {
      for (const event of parsed.events) {
        if (event.drum !== null) addDrum(mix, event.drum, event.step * dt, part.gain, noise)
      }
      continue
    }
    const inst = INSTRUMENTS[part.inst]
    let table = tables.get(part.inst)
    if (table === undefined) {
      table = buildTable(harmonicsOf(inst.wave))
      tables.set(part.inst, table)
    }
    for (const event of parsed.events) {
      // 和音は音の数で割って、重ねても大きくなりすぎないように
      const gain = part.gain / Math.sqrt(Math.max(1, event.pitches.length))
      for (const midi of event.pitches) {
        addVoice(mix, inst, table, midi, event.step * dt, event.len * dt, gain)
      }
    }
  }

  const wet = reverb(mix.send, rate, track.acoustics)
  const out = mix.dry.map((v, i) => v + (wet[i] ?? 0))
  // 余韻も含めてから高音を抑え、ループの境目でフィルタの音が途切れないようにする。
  if (track.lowpassHz !== undefined) {
    const k = onePole(track.lowpassHz, rate)
    let low = 0
    for (let i = 0; i < out.length; i++) {
      low += ((out[i] ?? 0) - low) * k
      out[i] = low
    }
  }
  return loudness(
    // 1回だけ鳴らす曲は、余韻を後ろに残したまま
    track.once === true ? out : wrapTail(out, end, loopStart, rate),
    TARGET_RMS * (track.level ?? 1),
    LIMIT_KNEE,
    LIMIT_CEILING,
  )
}
