// BGM の楽譜の読み方（M11 の D4・C2）

import { describe, expect, it } from 'vitest'
import {
  chordIntervals,
  chordPart,
  midiToHz,
  midiToName,
  noteToMidi,
  parsePart,
  progressionSteps,
  stretch,
  thirdBelow,
  transpose,
} from './score.ts'

describe('音名', () => {
  it('C4 = 60、A4 = 440Hz、♯と♭', () => {
    expect(noteToMidi('C4')).toBe(60)
    expect(noteToMidi('A4')).toBe(69)
    expect(midiToHz(69)).toBeCloseTo(440)
    expect(noteToMidi('F#5')).toBe(78)
    expect(noteToMidi('Bb3')).toBe(58)
    expect(noteToMidi('H4')).toBeNull()
    expect(midiToName(70)).toBe('Bb4')
    expect(noteToMidi(midiToName(66))).toBe(66)
  })
})

describe('パートを読む', () => {
  it('音・のばす・休み・和音・打楽器', () => {
    const part = parsePart('C5 - . E4+G4 | k s h -', 4)
    expect(part.steps).toBe(8)
    expect(part.events).toEqual([
      { step: 0, len: 2, pitches: [72], drum: null },
      { step: 3, len: 1, pitches: [64, 67], drum: null },
      { step: 4, len: 1, pitches: [], drum: 'k' },
      { step: 5, len: 1, pitches: [], drum: 's' },
      { step: 6, len: 2, pitches: [], drum: 'h' },
    ])
  })

  it('読めない語、のばす音のない「-」、小節の境目にない「|」は例外', () => {
    expect(() => parsePart('C5 X4', 4)).toThrow()
    expect(() => parsePart('- C5', 4)).toThrow()
    expect(() => parsePart('C5 - | C5', 4)).toThrow()
  })
})

describe('stretch', () => {
  it('8分の旋律を16分の格子に広げる', () => {
    expect(stretch('C5 - . E5 | k', 2)).toBe('C5 - - - . . E5 - | k -')
    expect(parsePart(stretch('C5 - . E5', 2), 8).events).toEqual([
      { step: 0, len: 4, pitches: [72], drum: null },
      { step: 6, len: 2, pitches: [76], drum: null },
    ])
  })
})

describe('transpose', () => {
  it('音を半音ずつ移し、ほかはそのまま', () => {
    expect(transpose('D5 - . F#5+A5 | k', -12)).toBe('D4 - . F#4+A4 | k')
  })
})

describe('thirdBelow', () => {
  it('ハ長調の音階で3度下（音階の外は短3度下）、ほかはそのまま', () => {
    expect(thirdBelow('E5 - G5 C6 | . k F#5 B4+D5')).toBe('C5 - E5 A5 | . k Eb5 G4+B4')
  })
})

describe('和音の進行から伴奏を作る', () => {
  it('コード名を読む', () => {
    expect(chordIntervals('Am')).toEqual({ root: 9, tones: [0, 3, 7] })
    expect(chordIntervals('G7')).toEqual({ root: 7, tones: [0, 4, 7, 10] })
    expect(chordIntervals('Bb')).toEqual({ root: 10, tones: [0, 4, 7] })
    expect(chordIntervals('Csus4')).toEqual({ root: 0, tones: [0, 5, 7] })
    expect(() => chordIntervals('Xm')).toThrow()
  })

  it('1小節に2つのコードは半分ずつ', () => {
    expect(progressionSteps('C | Dm G', 4)).toEqual(['C', 'C', 'C', 'C', 'Dm', 'Dm', 'G', 'G'])
    expect(() => progressionSteps('C D E', 4)).toThrow()
  })

  it('型をコードに当てはめる', () => {
    // octave は根音のオクターブ（3 なら C3〜B3 から）
    expect(chordPart('C | Am', 4, '1 5 8 .', 3)).toBe('C3 G3 C4 . | A3 E4 A4 .')
    expect(chordPart('F', 4, 'chord - - -', 3)).toBe('F3+A3+C4 - - -')
    expect(chordPart('Dm', 4, '1 b7 -5 10', 2)).toBe('D2 C3 A1 F3')
    expect(() => chordPart('C', 4, '1 5', 3)).toThrow()
  })
})
