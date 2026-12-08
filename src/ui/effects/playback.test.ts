// 演出の再生と入力の受け付け（M3 の 2.6・D10・C8）

import { describe, expect, it } from 'vitest'
import {
  acceptInput,
  advancePlayback,
  canSkip,
  cueDuration,
  INPUT_GUARD_MS,
  SKIP_LOCK_MS,
  startPlayback,
} from './playback.ts'
import type { Cue, CueKind } from './timeline.ts'

function cue(kind: CueKind): Cue {
  return {
    kind,
    text: '',
    sub: null,
    effect: 'none',
    amount: null,
    enemyHp: 0,
    hp: 0,
    mp: 0,
    weaknessKnown: false,
    combo: 0,
    level: 1,
    maxHp: 10,
    maxMp: 5,
  }
}

const CUES = [cue('correct'), cue('attack'), cue('weaknessHit'), cue('defeated')]

describe('advancePlayback', () => {
  it('時間が来たら次の cue へ。最後まで出したら done', () => {
    let state = startPlayback('k', 0)
    for (let i = 0; i < CUES.length - 1; i += 1) {
      const stepped = advancePlayback(state, CUES, { type: 'tick', now: 1000 * (i + 1) })
      expect(stepped.done).toBe(false)
      state = stepped.state
    }
    expect(advancePlayback(state, CUES, { type: 'tick', now: 9999 }).done).toBe(true)
  })

  it('始まって0.5秒の間のタップは捨てる（連打で最初の手応えを消さない）', () => {
    const state = startPlayback('k', 0)
    const tapped = advancePlayback(state, CUES, { type: 'tap', now: SKIP_LOCK_MS - 1 })
    expect(tapped.state).toBe(state)
    expect(tapped.skipped).toBeNull()
  })

  it('タップは次の cue へ進めるだけ（最後まで一気には飛ばさない）', () => {
    const state = startPlayback('k', 0)
    const tapped = advancePlayback(state, CUES, { type: 'tap', now: SKIP_LOCK_MS })
    expect(tapped.state.index).toBe(1)
    expect(tapped.done).toBe(false)
    expect(tapped.skipped).toBe('correct')
  })

  it('こうかばつぐん！は最低時間まで飛ばせない', () => {
    const at2 = { ...startPlayback('k', 0), index: 2, cueStartedAt: 1000 }
    expect(canSkip(at2, CUES, 1100)).toBe(false)
    expect(canSkip(at2, CUES, 1600)).toBe(true)
  })
})

describe('acceptInput（場面が切り替わった直後の入力を捨てる）', () => {
  it('再生中は受け付けない', () => {
    expect(acceptInput(10_000, 0, true)).toBe(false)
  })

  it('cue のない切り替わりでも、直後のタップは捨てる', () => {
    expect(acceptInput(100 + INPUT_GUARD_MS - 1, 100, false)).toBe(false)
    expect(acceptInput(100 + INPUT_GUARD_MS, 100, false)).toBe(true)
  })

  it('その場面を描いた記録がなければ、切り替わった直後とみなす', () => {
    expect(acceptInput(10_000, null, false)).toBe(false)
  })
})

describe('cueDuration', () => {
  it('prefers-reduced-motion のときは短い', () => {
    expect(cueDuration(cue('attack'), true)).toBeLessThan(cueDuration(cue('attack'), false))
  })

  it('読ませる cue は reduced-motion でも縮めない。動きの cue は縮める（T8）', () => {
    expect(cueDuration(cue('monsterNote'), true)).toBe(cueDuration(cue('monsterNote'), false))
    expect(cueDuration(cue('levelUp'), true)).toBe(cueDuration(cue('levelUp'), false))
    expect(cueDuration(cue('attack'), true)).toBeLessThan(cueDuration(cue('attack'), false))
    expect(cueDuration(cue('bossAppear'), true)).toBe(cueDuration(cue('bossAppear'), false))
  })

  it('説明文は字数に応じて長くなる（ふりがなの読みと空白は数えない）', () => {
    const short = { ...cue('monsterNote'), text: 'ちいさい' }
    const long = { ...cue('monsterNote'), text: 'あ'.repeat(45), sub: '{弱点|じゃくてん}：？' }
    const ruby = { ...cue('monsterNote'), text: '{森|もり}の あ'.repeat(15) }
    const plain = { ...cue('monsterNote'), text: '森のあ'.repeat(15) }
    expect(cueDuration(short, false)).toBe(cueDuration(cue('monsterNote'), false))
    expect(cueDuration(long, false)).toBeGreaterThan(6000)
    expect(cueDuration(ruby, false)).toBe(cueDuration(plain, false))
  })

  it('レベルアップと説明文は、連打しても最低時間は残る', () => {
    const cues = [cue('levelUp'), cue('monsterNote')]
    const s0 = startPlayback('k', 0)
    expect(canSkip(s0, cues, SKIP_LOCK_MS)).toBe(false)
    expect(canSkip(s0, cues, 650)).toBe(true)
  })
})
