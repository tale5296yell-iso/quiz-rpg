// 演出の再生と入力の受け付け（M3 の 2.6・D10・C8）

import { describe, expect, it } from 'vitest'
import {
  acceptInput,
  advancePlayback,
  CUE_MS,
  canInterrupt,
  canSkip,
  cueDuration,
  INPUT_GUARD_MS,
  SKIP_LOCK_MS,
  startPlayback,
  TAP_INTERVAL_MS,
  turnDurationMs,
} from './playback.ts'
import type { Cue, CueKind } from './timeline.ts'

function cue(kind: CueKind, text = '', typed = false): Cue {
  return {
    kind,
    text,
    effect: 'none',
    amount: null,
    enemyHp: 0,
    members: [],
    targets: [],
    targetAmounts: [],
    weaknessKnown: false,
    favoriteKnown: false,
    combo: 0,
    prepared: null,
    shield: false,
    charging: false,
    attackKind: null,
    favorite: false,
    attacker: null,
    attackStyle: null,
    praise: null,
    typed,
    rare: false,
  }
}

const CUES = [cue('correct'), cue('attack'), cue('weaknessHit'), cue('playerDefeated')]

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

  it('道の cue（歩く・出会う）は1回のタップでまとめて飛ばし、敵の登場へ（M10 の D3）', () => {
    const walking = [cue('walk'), cue('encounter'), cue('appear')]
    const tapped = advancePlayback(startPlayback('k', 0), walking, {
      type: 'tap',
      now: SKIP_LOCK_MS,
    })
    expect(tapped.state.index).toBe(2)
    expect(tapped.skipped).toBe('walk')
    // 時間で進むときは1つずつ
    const ticked = advancePlayback(startPlayback('k', 0), walking, { type: 'tick', now: 2000 })
    expect(ticked.state.index).toBe(1)
  })

  it('道の cue は動きを減らす設定でも縮めない（M10 の D2）', () => {
    expect(cueDuration('walkIn', true)).toBe(CUE_MS.walkIn)
    expect(cueDuration('encounter', true)).toBe(CUE_MS.encounter)
  })

  it('道の cue を飛ばすときの見積もりは、まとめて1回のタップ', () => {
    const walking = [cue('walk'), cue('encounter'), cue('appear')]
    expect(turnDurationMs(walking, { skip: true, reduced: false })).toBe(
      SKIP_LOCK_MS + TAP_INTERVAL_MS,
    )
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
    expect(cueDuration('appear', true)).toBeLessThan(cueDuration('appear', false))
  })

  it('読ませる cue は reduced-motion でも縮めない。動きの cue は縮める（T8）', () => {
    expect(cueDuration('weaknessHit', true)).toBe(cueDuration('weaknessHit', false))
    expect(cueDuration('enemyAttack', true)).toBeLessThan(cueDuration('enemyAttack', false))
    expect(cueDuration('bossAppear', true)).toBe(cueDuration('bossAppear', false))
  })

  it('こうかばつぐん・仲間のスキル・仲間に なった・ダメージの数は reduced-motion でも縮めない（M9 の C3）', () => {
    for (const kind of ['weaknessHit', 'skill', 'joined', 'attack'] as const) {
      expect(cueDuration(kind, true)).toBe(cueDuration(kind, false))
    }
  })

  it('ボスの登場は、連打しても最低時間は残る', () => {
    const cues = [cue('bossAppear'), cue('appear')]
    const s0 = startPlayback('k', 0)
    expect(canSkip(s0, cues, SKIP_LOCK_MS)).toBe(false)
    expect(canSkip(s0, cues, 600)).toBe(true)
  })
})

describe('文字送りとタップ（M9 の D3）', () => {
  const typed = [
    cue('appear', 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほ', true),
    cue('attack'),
  ]

  it('全文の前のタップは全文を出すだけ。次のタップで次の cue', () => {
    const s0 = startPlayback('k', 0)
    const first = advancePlayback(s0, typed, { type: 'tap', now: SKIP_LOCK_MS })
    expect(first.state.index).toBe(0)
    expect(first.state.revealed).toBe(true)
    expect(first.skipped).toBeNull()
    const second = advancePlayback(first.state, typed, { type: 'tap', now: SKIP_LOCK_MS + 1 })
    expect(second.state.index).toBe(1)
    expect(second.skipped).toBe('appear')
  })

  it('cue が変わると、全文の印は戻る', () => {
    const s0 = { ...startPlayback('k', 0), revealed: true }
    const next = advancePlayback(s0, typed, { type: 'tick', now: 2000 })
    expect(next.state.revealed).toBe(false)
  })

  it('全文が出た後のタップは、そのまま次の cue へ', () => {
    const s0 = startPlayback('k', 0)
    const tapped = advancePlayback(s0, typed, { type: 'tap', now: 5000 })
    expect(tapped.state.index).toBe(1)
  })

  it('動きを減らす設定では、文字送りがないので1回のタップで次へ', () => {
    const s0 = startPlayback('k', 0)
    const tapped = advancePlayback(s0, typed, { type: 'tap', now: SKIP_LOCK_MS, reduced: true })
    expect(tapped.state.index).toBe(1)
  })

  it('文字送りの cue の長さは、全文が出て少し読める長さより短くしない', () => {
    const long = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめも'
    expect(cueDuration('attack', false, long)).toBeGreaterThan(CUE_MS.attack)
    expect(cueDuration('attack', false, 'あ')).toBe(CUE_MS.attack)
  })
})

describe('turnDurationMs（M9 の D14）', () => {
  const turn = [
    cue('correct'),
    cue('attack', 'ゆうしゃの こうげき！', true),
    cue('enemyAttack', 'キノコンの こうげき！', true),
  ]

  it('飛ばさないときは cue の長さの合計', () => {
    expect(turnDurationMs(turn, { skip: false, reduced: false })).toBe(
      CUE_MS.correct + CUE_MS.attack + CUE_MS.enemyAttack,
    )
  })

  it('飛ばすときは、最初の cue の受け付けない時間と、タップの回数（文字送りは2回）', () => {
    expect(turnDurationMs(turn, { skip: true, reduced: false })).toBe(
      SKIP_LOCK_MS + 2 * TAP_INTERVAL_MS + 2 * TAP_INTERVAL_MS,
    )
  })
})

describe('canInterrupt（スキル・呪文の知らせの途中で、ジャンル・答えを押せる）', () => {
  it('残りがスキル・呪文の知らせだけなら押せる', () => {
    expect(canInterrupt([cue('skill')], 0)).toBe(true)
    expect(canInterrupt([cue('heal'), cue('shieldCast')], 1)).toBe(true)
  })
  it('攻撃や敵の番が残っていれば押せない。終わっていれば押せない', () => {
    expect(canInterrupt([cue('skill'), cue('enemyAttack')], 0)).toBe(false)
    expect(canInterrupt(CUES, 0)).toBe(false)
    expect(canInterrupt([cue('skill')], 1)).toBe(false)
  })
})

it.each([1.2, 0.6])(
  '魔王の技は着弾まで飛ばさず、音とHPの更新後に進める（倍率 %s）',
  (enemyScale) => {
    const strike = { ...cue('enemyAttack'), enemyHitMs: 550, enemyScale }
    const state = { ...startPlayback('maou', 0), cueStartedAt: 1000 }
    const impact = 550 * enemyScale
    expect(canSkip(state, [strike], 1000 + impact - 1)).toBe(false)
    expect(canSkip(state, [strike], 1000 + impact + 150)).toBe(true)
    expect(turnDurationMs([strike], { reduced: false, skip: false })).toBe(2 * impact)
    expect(turnDurationMs([strike], { reduced: true, skip: false })).toBeGreaterThan(impact)
  },
)
