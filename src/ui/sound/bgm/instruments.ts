// BGM の楽器の音色（M11 の D4）。純粋なデータ。
// 16ビット期の RPG のような「楽器らしい」合成の音にする（矩形波のピコピコではなく、手描き風の絵柄に合わせる）。
// 数値は音の定数で、ゲームのバランスではないので BALANCE に入れない（効果音の sfx.ts と同じ扱い）。

export type InstrumentId =
  | 'flute'
  | 'oboe'
  | 'horn'
  | 'brass'
  | 'strings'
  | 'cello'
  | 'harp'
  | 'pizz'
  | 'bass'
  | 'celesta'
  | 'timpani'
  | 'drums'

/** 倍音の強さ（1倍音から順に）で作る波形 */
export type Harmonics = { readonly harmonics: readonly number[] }

export type Instrument = {
  readonly wave: 'sine' | 'triangle' | 'sawtooth' | Harmonics
  /** 2つめの発振器をずらす量（セント）。あれば2つ重ねて厚くする */
  readonly detune?: number
  /** 立ち上がり（秒） */
  readonly attack: number
  /** 立ち上がりの後、sustain まで下がる時間（秒） */
  readonly decay: number
  /** 鳴っている間の大きさ（0〜1。0 なら減衰して消える音：ハープなど） */
  readonly sustain: number
  /** 音を離した後に消える時間（秒） */
  readonly release: number
  /** 低域通過（音を丸くする。1次を2段）。env があれば立ち上がりで明るく、すぐ戻る */
  readonly lowpass?: { readonly freq: number; readonly env?: number }
  /** ビブラート（遅れて揺れる。笛やホルンらしさ） */
  readonly vibrato?: { readonly rate: number; readonly cents: number; readonly delay: number }
  /** 音の高さの下がり（ティンパニ。立ち上がりの高さの倍率） */
  readonly pitchDrop?: number
  /** 残響に送る量（0〜1） */
  readonly reverb: number
}

export const INSTRUMENTS: Readonly<Record<Exclude<InstrumentId, 'drums'>, Instrument>> = {
  // 笛：やわらかい正弦波に少し倍音。遅れて揺れる
  flute: {
    wave: { harmonics: [1, 0.25, 0.08, 0.03] },
    attack: 0.05,
    decay: 0.1,
    sustain: 0.85,
    release: 0.12,
    vibrato: { rate: 5.2, cents: 14, delay: 0.25 },
    reverb: 0.35,
  },
  // オーボエ：鼻にかかった、明るめの木管
  oboe: {
    wave: { harmonics: [0.6, 1, 0.55, 0.35, 0.2, 0.1] },
    attack: 0.04,
    decay: 0.12,
    sustain: 0.75,
    release: 0.1,
    lowpass: { freq: 3200 },
    vibrato: { rate: 5.5, cents: 10, delay: 0.3 },
    reverb: 0.3,
  },
  // ホルン：まるい金管。旋律用
  horn: {
    wave: 'sawtooth',
    detune: 6,
    attack: 0.07,
    decay: 0.2,
    sustain: 0.8,
    release: 0.18,
    lowpass: { freq: 1100, env: 600 },
    vibrato: { rate: 4.8, cents: 8, delay: 0.35 },
    reverb: 0.4,
  },
  // 金管の合奏：明るく、立ち上がりで開く（ボス・クリアの和音）
  brass: {
    wave: 'sawtooth',
    detune: 9,
    attack: 0.04,
    decay: 0.25,
    sustain: 0.65,
    release: 0.15,
    lowpass: { freq: 1500, env: 1800 },
    reverb: 0.3,
  },
  // 弦のパッド：ずらした2つのノコギリ波を丸め、ゆっくり立ち上がる
  strings: {
    wave: 'sawtooth',
    detune: 12,
    attack: 0.35,
    decay: 0.3,
    sustain: 0.9,
    release: 0.5,
    lowpass: { freq: 1600 },
    vibrato: { rate: 5, cents: 6, delay: 0.2 },
    reverb: 0.5,
  },
  // 低い弦の刻み（ボスの伴奏）：立ち上がりの速い、厚いノコギリ波
  cello: {
    wave: 'sawtooth',
    detune: 8,
    attack: 0.008,
    decay: 0.14,
    sustain: 0.55,
    release: 0.07,
    lowpass: { freq: 950, env: 500 },
    reverb: 0.2,
  },
  // ハープ：はじいて減衰する
  harp: {
    wave: { harmonics: [1, 0.4, 0.15, 0.08] },
    attack: 0.004,
    decay: 0.9,
    sustain: 0,
    release: 0.4,
    reverb: 0.45,
  },
  // ピチカート（弦をはじく）：短く、低め
  pizz: {
    wave: 'triangle',
    attack: 0.004,
    decay: 0.28,
    sustain: 0,
    release: 0.1,
    lowpass: { freq: 1800 },
    reverb: 0.3,
  },
  // 低音：三角波の柱
  bass: {
    wave: { harmonics: [1, 0.5, 0.2, 0.1] },
    attack: 0.02,
    decay: 0.3,
    sustain: 0.7,
    release: 0.12,
    lowpass: { freq: 700 },
    reverb: 0.15,
  },
  // チェレスタ：鐘のような高い音（きらめき）
  celesta: {
    wave: { harmonics: [1, 0, 0.3, 0, 0.12, 0, 0.05] },
    attack: 0.003,
    decay: 1.2,
    sustain: 0,
    release: 0.6,
    reverb: 0.6,
  },
  // ティンパニ：下がる正弦波
  timpani: {
    wave: 'sine',
    attack: 0.005,
    decay: 0.9,
    sustain: 0,
    release: 0.3,
    pitchDrop: 1.25,
    reverb: 0.4,
  },
}

/** 打楽器（k：大太鼓、s：小太鼓、h：ハイハット、c：シンバル）の音の作り方 */
export const DRUMS = {
  k: { from: 130, to: 45, dur: 0.22, gain: 1 },
  // 小太鼓：ノイズを low〜high の帯に絞り、低い胴鳴り（body）を重ねる
  s: { low: 1000, high: 3500, dur: 0.14, gain: 0.55, body: 190 },
  h: { highpass: 6500, dur: 0.045, gain: 0.25 },
  // シンバル：高いノイズを長く響かせる（ファンファーレの頭）
  c: { highpass: 4500, dur: 1.4, gain: 0.32 },
  reverb: 0.2,
} as const

/** 残響（Schroeder 型：並んだ櫛形フィルタ → 直列のオールパス。遅れは 44.1kHz での標本数） */
export const REVERB = {
  combs: [1557, 1617, 1491, 1422, 1277, 1356],
  allpasses: [556, 441],
  feedback: 0.82,
  damp: 0.3,
  allpassFeedback: 0.5,
  /** 全体の残響の量 */
  wet: 0.32,
} as const

/** 海の底の神殿。最初の反射は約50ms後。高い音ほど早く減衰させ、反射を細かく散らす。 */
export const TEMPLE_REVERB = {
  ...REVERB,
  combs: [2183, 2311, 2423, 2591, 2699, 2903],
  allpasses: [701, 509, 307, 193],
  feedback: 0.84,
  damp: 0.38,
  wet: 0.55,
} as const

/** 道中の残響。刻みの細かい曲は反射を短く、雪と星の静かな曲は高音から先に減衰させる。 */
export const AREA_REVERB = {
  ruins: { ...REVERB, feedback: 0.84, damp: 0.42, wet: 0.48 },
  fruit: { ...REVERB, feedback: 0.78, damp: 0.35, wet: 0.44 },
  snow: { ...REVERB, feedback: 0.86, damp: 0.58, wet: 0.56 },
  festival: { ...REVERB, feedback: 0.73, damp: 0.4, wet: 0.46 },
  factory: { ...REVERB, feedback: 0.81, damp: 0.33, wet: 0.51 },
  observatory: { ...TEMPLE_REVERB, feedback: 0.83, damp: 0.52, wet: 0.49 },
  temple: TEMPLE_REVERB,
} as const

/** ループのつなぎ目に足す余韻の長さ（秒。残響が消えるまで） */
export const TAIL_SECONDS = 2.6
