// BGM の楽譜の書き方と読み方（M11 の D4）。純粋。
// 1つのパートを空白区切りの文字列で書く。1つの語が1つの刻み（曲ごとの stepsPerBar で、8 なら 8分音符）。
//   音名      C4・F#5・Bb3（オクターブは 0〜8。A4 = 440Hz）
//   和音      C4+E4+G4（同時に鳴らす）
//   打楽器    k（低いドン）・s（スネア）・h（ハイハット）・c（シンバル）
//   .         休み
//   -         前の音をのばす
//   |         小節の区切り（読みやすさのため。位置が小節の境目にあるかを検査する）
// 伴奏は、和音の進行（コード名）と型から作る（chordPart）。

export type DrumId = 'k' | 's' | 'h' | 'c'

export type ScoreEvent = {
  /** 始まる刻み（0 から） */
  readonly step: number
  /** 長さ（刻みの数） */
  readonly len: number
  /** 音の高さ（MIDI の番号。打楽器では空） */
  readonly pitches: readonly number[]
  readonly drum: DrumId | null
}

export type ParsedPart = {
  readonly steps: number
  readonly events: readonly ScoreEvent[]
}

const NOTE_RE = /^([A-G])(#|b)?(\d)$/
const LETTER: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const

/** 音名を MIDI の番号に（C4 = 60）。読めなければ null */
export function noteToMidi(name: string): number | null {
  const m = NOTE_RE.exec(name)
  if (m === null) return null
  const [, letter = '', accidental, octave = ''] = m
  const base = LETTER[letter]
  if (base === undefined) return null
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0
  return (Number(octave) + 1) * 12 + base + shift
}

export function midiToName(midi: number): string {
  const name = NAMES[((midi % 12) + 12) % 12] ?? 'C'
  return `${name}${Math.floor(midi / 12) - 1}`
}

/** MIDI の番号を周波数に（A4 = 440Hz の平均律） */
export function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12)
}

function isDrum(token: string): token is DrumId {
  return token === 'k' || token === 's' || token === 'h' || token === 'c'
}

/**
 * パートの文字列を読む。読めない語、のばす音のない「-」、小節の境目にない「|」は例外を投げる
 * （曲のデータは定数なので、テストで必ず見つかる）
 */
export function parsePart(text: string, stepsPerBar: number): ParsedPart {
  const events: ScoreEvent[] = []
  let step = 0
  let open: { step: number; len: number; pitches: number[]; drum: DrumId | null } | null = null
  const close = () => {
    if (open !== null) events.push(open)
    open = null
  }
  for (const token of text.trim().split(/\s+/)) {
    if (token === '') continue
    if (token === '|') {
      if (step % stepsPerBar !== 0) {
        throw new Error(`小節の区切りが ${step} 刻み目にある（${stepsPerBar} の倍数でない）`)
      }
      continue
    }
    if (token === '-') {
      if (open === null) throw new Error(`のばす音がない「-」（${step} 刻み目）`)
      open.len += 1
      step += 1
      continue
    }
    close()
    if (token === '.') {
      step += 1
      continue
    }
    if (isDrum(token)) {
      open = { step, len: 1, pitches: [], drum: token }
      step += 1
      continue
    }
    const pitches: number[] = []
    for (const name of token.split('+')) {
      const midi = noteToMidi(name)
      if (midi === null) throw new Error(`読めない語「${token}」（${step} 刻み目）`)
      pitches.push(midi)
    }
    open = { step, len: 1, pitches, drum: null }
    step += 1
  }
  close()
  return { steps: step, events }
}

/**
 * 刻みを factor 倍に広げる（8分音符で書いた旋律を、16分音符の曲に入れるため）。
 * 音は「音 - …」、休みは「. . …」、のばすは「- - …」になる。「|」はそのまま
 */
export function stretch(text: string, factor: number): string {
  return text
    .trim()
    .split(/\s+/)
    .map((token) => {
      if (token === '|') return token
      const fill = token === '.' ? '.' : '-'
      return [token, ...Array<string>(factor - 1).fill(fill)].join(' ')
    })
    .join(' ')
}

/** 旋律を半音 semitones だけ移す（オクターブ下の重ねなど）。休み・のばす・打楽器・「|」はそのまま */
export function transpose(text: string, semitones: number): string {
  return text
    .trim()
    .split(/\s+/)
    .map((token) => {
      if (token === '|' || token === '.' || token === '-' || isDrum(token)) return token
      return token
        .split('+')
        .map((name) => {
          const midi = noteToMidi(name)
          if (midi === null) throw new Error(`読めない語「${token}」`)
          return midiToName(midi + semitones)
        })
        .join('+')
    })
    .join(' ')
}

/** ハ長調の音階（半音の位置）。3度下の重ねに使う */
const C_MAJOR = [0, 2, 4, 5, 7, 9, 11] as const

/**
 * 旋律の3度下の重ね（ハ長調の音階で2つ下の音）を作る（クリアの曲の金管の3度の重ね）。
 * 音階の外の音（F# など）は短3度下にする。休み・のばす・打楽器・「|」はそのまま
 */
export function thirdBelow(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .map((token) => {
      if (token === '|' || token === '.' || token === '-' || isDrum(token)) return token
      return token
        .split('+')
        .map((name) => {
          const midi = noteToMidi(name)
          if (midi === null) throw new Error(`読めない語「${token}」`)
          const pc = midi % 12
          const degree = C_MAJOR.findIndex((p) => p === pc)
          if (degree < 0) return midiToName(midi - 3)
          const target = C_MAJOR[(degree + 5) % 7] ?? pc
          const down = (pc - target + 12) % 12
          return midiToName(midi - down)
        })
        .join('+')
    })
    .join(' ')
}

/** パートの列を空白でつなぐ（フレーズをくり返して組むため） */
export function joinParts(...parts: readonly string[]): string {
  return parts.join(' | ')
}

// ---- 和音の進行から伴奏を作る ----

const CHORD_RE = /^([A-G])(#|b)?(m)?(7|maj7|sus4)?$/

/** コード名（C・Am・F#m・Bb・G7・Cmaj7・Dsus4）を、根音からの半音の列に */
export function chordIntervals(symbol: string): { root: number; tones: readonly number[] } {
  const m = CHORD_RE.exec(symbol)
  if (m === null) throw new Error(`読めないコード「${symbol}」`)
  const [, letter = '', accidental, minor, ext] = m
  const base = LETTER[letter]
  if (base === undefined) throw new Error(`読めないコード「${symbol}」`)
  const root = (base + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0) + 12) % 12
  const third = ext === 'sus4' ? 5 : minor === 'm' ? 3 : 4
  const tones = [0, third, 7]
  if (ext === '7') tones.push(10)
  if (ext === 'maj7') tones.push(11)
  return { root, tones }
}

/**
 * 和音の進行を読む。「|」で小節を区切り、1小節に2つ書けば半分ずつ（例 `Am | F | Dm G | C`）。
 * 返すのは刻みごとのコード名
 */
export function progressionSteps(progression: string, stepsPerBar: number): string[] {
  const out: string[] = []
  for (const bar of progression.split('|')) {
    const chords = bar
      .trim()
      .split(/\s+/)
      .filter((c) => c !== '')
    if (chords.length === 0) throw new Error('コードのない小節がある')
    const span = stepsPerBar / chords.length
    if (!Number.isInteger(span))
      throw new Error(`1小節に ${chords.length} つのコードは割り切れない`)
    for (const chord of chords) for (let i = 0; i < span; i++) out.push(chord)
  }
  return out
}

/**
 * 伴奏の型（1小節ぶん。stepsPerBar 個の語）を、進行のコードに当てはめてパートの文字列にする。
 * 型の語：
 *   1・3・5・7   和音の1つめ〜4つめの音（7 は4つめがなければ根音の1オクターブ上）
 *   8・10・12    1・3・5 の1オクターブ上
 *   -5           5 の1オクターブ下
 *   b7           根音から短7度（和音の種類によらない。ボスの刻み）
 *   chord        和音の全部（パッド）
 *   . -          休み・のばす（そのまま）
 * octave は根音のオクターブ。コードが変わる刻みで「-」は新しい音にせず、そのままのばす
 */
export function chordPart(
  progression: string,
  stepsPerBar: number,
  pattern: string,
  octave: number,
): string {
  const cells = pattern.trim().split(/\s+/)
  if (cells.length !== stepsPerBar) {
    throw new Error(`伴奏の型が ${cells.length} 語（${stepsPerBar} 語のはず）`)
  }
  const steps = progressionSteps(progression, stepsPerBar)
  const tokens: string[] = []
  steps.forEach((symbol, i) => {
    const cell = cells[i % stepsPerBar] ?? '.'
    if (i > 0 && i % stepsPerBar === 0) tokens.push('|')
    if (cell === '.' || cell === '-') {
      tokens.push(cell)
      return
    }
    const { root, tones } = chordIntervals(symbol)
    const base = (octave + 1) * 12 + root
    const tone = (index: number) => base + (tones[index] ?? 12)
    const pick = (): number[] => {
      switch (cell) {
        case '1':
          return [tone(0)]
        case '3':
          return [tone(1)]
        case '5':
          return [tone(2)]
        case '7':
          return [tones.length > 3 ? tone(3) : base + 12]
        case '8':
          return [base + 12]
        case '10':
          return [tone(1) + 12]
        case '12':
          return [tone(2) + 12]
        case '-5':
          return [tone(2) - 12]
        case 'b7':
          return [base + 10]
        case 'chord':
          return tones.map((t) => base + t)
        default:
          throw new Error(`読めない伴奏の型の語「${cell}」`)
      }
    }
    tokens.push(pick().map(midiToName).join('+'))
  })
  return tokens.join(' ')
}
