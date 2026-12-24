// BGM の曲のデータ（M11 の D2・D4・C2）

import { describe, expect, it } from 'vitest'
import { DRUMS, INSTRUMENTS } from './instruments.ts'
import { parsePart } from './score.ts'
import {
  AREA_RECORDING_IDS,
  AREA_TRACKS,
  loopSeconds,
  NEXT_TRACKS,
  SCORE_IDS,
  TRACK_IDS,
  TRACKS,
  totalSeconds,
} from './tracks.ts'

/** 1周の長さの範囲（秒）。上限はメモリのため（モノラル 22kHz で 1曲 約4.8MB まで。D1。いちばん長いのは、ゆっくりした家の曲） */
const MIN_LOOP_SECONDS = 10
const MAX_LOOP_SECONDS = 55
/** 1回だけ鳴らす曲の長さの範囲（秒） */
const MIN_ONCE_SECONDS = 3
const MAX_ONCE_SECONDS = 8
/** 音の高さの範囲（C1〜C7） */
const LOWEST = 24
const HIGHEST = 96

describe.each(SCORE_IDS)('曲 %s', (id) => {
  const track = TRACKS[id]

  it('くり返す部分の長さと、前奏を合わせた長さが範囲の中', () => {
    if (track.once === true) {
      // 1回だけ鳴らす短い曲（ステージクリア）
      expect(totalSeconds(track)).toBeGreaterThanOrEqual(MIN_ONCE_SECONDS)
      expect(totalSeconds(track)).toBeLessThanOrEqual(MAX_ONCE_SECONDS)
      return
    }
    expect(loopSeconds(track)).toBeGreaterThanOrEqual(MIN_LOOP_SECONDS)
    expect(totalSeconds(track)).toBeLessThanOrEqual(MAX_LOOP_SECONDS)
    expect(track.introBars ?? 0).toBeLessThan(track.bars)
  })

  it('全部のパートが読めて、長さが小節の数と同じ', () => {
    expect(track.parts.length).toBeGreaterThan(0)
    for (const part of track.parts) {
      const parsed = parsePart(part.notes, track.stepsPerBar)
      expect(parsed.steps, part.inst).toBe(track.bars * track.stepsPerBar)
    }
  })

  it('音の高さが範囲の中、打楽器は drums のパートだけ', () => {
    for (const part of track.parts) {
      const parsed = parsePart(part.notes, track.stepsPerBar)
      for (const event of parsed.events) {
        if (part.inst === 'drums') {
          expect(event.drum).not.toBeNull()
          continue
        }
        expect(event.drum, part.inst).toBeNull()
        for (const p of event.pitches) {
          expect(p).toBeGreaterThanOrEqual(LOWEST)
          expect(p).toBeLessThanOrEqual(HIGHEST)
        }
      }
    }
  })

  it('音量が 0〜1', () => {
    for (const part of track.parts) {
      expect(part.gain).toBeGreaterThan(0)
      expect(part.gain).toBeLessThanOrEqual(1)
    }
  })
})

describe('楽器とつながり', () => {
  it('火山の谷は地図で準備し、道中は40秒以内でくり返し、戦闘は共通曲に戻る', () => {
    expect(AREA_TRACKS.volcano).toBe('volcano')
    expect(NEXT_TRACKS.map).toContain('volcano')
    expect(loopSeconds(TRACKS.volcano)).toBeLessThanOrEqual(40)
    expect(NEXT_TRACKS.volcano).toEqual(['battle', 'boss'])
  })

  it('海の底の神殿は地図で準備し、戦闘は共通曲に戻る', () => {
    expect(AREA_TRACKS.seatemple).toBe('seatemple')
    expect(NEXT_TRACKS.map).toContain('seatemple')
    expect(loopSeconds(TRACKS.seatemple)).toBeLessThanOrEqual(40)
    expect(NEXT_TRACKS.seatemple).toEqual(['battle', 'boss'])
  })

  it('おもちゃの国は地図で準備し、戦闘は共通曲に戻る', () => {
    expect(AREA_TRACKS.toyland).toBe('toyland')
    expect(NEXT_TRACKS.map).toContain('toyland')
    expect(loopSeconds(TRACKS.toyland)).toBeLessThanOrEqual(40)
    expect(NEXT_TRACKS.toyland).toEqual(['battle', 'boss'])
  })

  it('各エリアの曲は専用。録音は地図でまとめて読まない', () => {
    const ids = Object.values(AREA_TRACKS)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of AREA_RECORDING_IDS) {
      expect(AREA_TRACKS[id]).toBe(id)
      expect(NEXT_TRACKS.map).not.toContain(id)
      expect(NEXT_TRACKS[id]).toEqual(['battle', 'boss'])
    }
  })

  it('楽器の数値が正しい範囲', () => {
    for (const inst of Object.values(INSTRUMENTS)) {
      expect(inst.attack).toBeGreaterThan(0)
      expect(inst.sustain).toBeGreaterThanOrEqual(0)
      expect(inst.sustain).toBeLessThanOrEqual(1)
      expect(inst.reverb).toBeGreaterThanOrEqual(0)
      expect(inst.reverb).toBeLessThanOrEqual(1)
    }
    expect(DRUMS.k.gain).toBeLessThanOrEqual(1)
  })

  it('エリアの曲と、先に書き出す曲が、ある曲を指す', () => {
    for (const id of Object.values(AREA_TRACKS)) expect(TRACK_IDS).toContain(id)
    expect(new Set(TRACK_IDS).size).toBe(TRACK_IDS.length)
    expect(TRACK_IDS[0]).toBe('title')
    expect(SCORE_IDS).toContain('observatory')
    expect(AREA_RECORDING_IDS).toEqual(expect.arrayContaining(['forest', 'cave', 'library']))
    for (const next of Object.values(NEXT_TRACKS).flat()) expect(SCORE_IDS).toContain(next)
  })
})
