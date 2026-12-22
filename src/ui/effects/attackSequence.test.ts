import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { answerRight, choose, enter, veteran } from '../../../tests/fixtures/play.ts'
import type { GameEvent } from '../../data/saveSchema.ts'
import { attackSequence } from './attackSequence.ts'
import {
  acceptInput,
  advancePlayback,
  canInterrupt,
  canSkip,
  nextTickMs,
  startPlayback,
  turnDurationMs,
} from './playback.ts'
import { buildTimeline, type Cue, cueAt } from './timeline.ts'

const ctx = fixtureContext('full')

function event(amounts: number[], initialHp: number): Extract<GameEvent, { type: 'playerAttack' }> {
  const damage = amounts.reduce((total, n) => total + n, 0)
  return {
    type: 'playerAttack',
    by: null,
    kind: 'normal',
    weakness: false,
    resisted: false,
    favorite: false,
    hits: amounts.map((amount, i) => ({ by: String(i), favorite: false, damage: amount })),
    damage,
    enemyHpAfter: Math.max(0, initialHp - damage),
    finishing: initialHp <= damage,
  }
}

describe('とどめまでの表示量', () => {
  it.each([
    { hp: 3, hits: [4, 4, 3], shown: [4], total: 4 },
    { hp: 33, hits: [65, 65, 65], shown: [65], total: 65 },
    { hp: 70, hits: [65, 65, 65], shown: [65, 65], total: 130 },
    { hp: 4, hits: [0, 4, 3], shown: [0, 4], total: 4 },
    { hp: 20, hits: [0, 0, 0], shown: [0, 0, 0], total: 0 },
  ])('残り$hpに$hitsが当たると、合計は$total', ({ hp, hits, shown, total }) => {
    const source = event(hits, hp)
    const sequence = attackSequence(source, hp, ctx)
    expect(sequence?.hits.map((h) => h.amount)).toEqual(shown)
    expect(sequence?.hits.at(-1)?.enemyHp).toBe(source.enemyHpAfter)
    expect(sequence?.total).toBe(total)
    expect(source).toEqual(event(hits, hp))
  })

  it('標準は数字とHPを一撃ずつ送り、倍速にしても各自の攻撃量と合計は同じ', () => {
    const e = event([4, 7, 10], 100)
    const standard = attackSequence(e, 100, ctx)
    const fast = attackSequence(e, 100, ctx, true)
    expect(standard?.hits.map((h) => h.impactMs)).toEqual([408, 1032, 1656])
    expect(standard?.durationMs).toBe(2916)
    expect(standard?.totalMs).toBe(2124)
    expect(standard?.hits.map((h) => h.enemyHp)).toEqual(fast?.hits.map((h) => h.enemyHp))
    expect(standard?.total).toBe(fast?.total)
    expect(fast?.durationMs).toBe((standard?.durationMs ?? 0) / 2)
    expect(fast?.totalMs).toBe((standard?.totalMs ?? 0) / 2)
    expect(fast?.hits.map((h) => h.impactMs)).toEqual(standard?.hits.map((h) => h.impactMs / 2))
  })

  it('ため技の着弾・数字の表示時間と早めのとどめ', () => {
    const durations = [1, 5, 10].map((hp) => {
      const standard = attackSequence({ ...event([4, 4, 3], hp), kind: 'double' }, hp, ctx)
      expect(standard?.hits.map((h) => h.impactMs)).toEqual(
        [564, 1308, 2052].slice(0, standard?.hits.length),
      )
      expect(standard?.totalMs).toBe((standard?.hits.at(-1)?.impactMs ?? 0) + 468)
      expect(standard?.durationMs).toBe(hp === 1 ? 1776 : hp === 5 ? 2736 : 3480)
      const seq = attackSequence({ ...event([4, 4, 3], hp), kind: 'double' }, hp, ctx, true)
      expect(seq?.hits.map((h) => h.impactMs)).toEqual([282, 654, 1026].slice(0, seq?.hits.length))
      return seq?.durationMs
    })
    expect(durations).toEqual([888, 1368, 1740])
  })
})

function attackCue(weakness: boolean): Cue {
  const asked = choose(enter(veteran(), ctx, 7), ctx, 'ikimono')
  const cue = buildTimeline(asked, answerRight(asked, ctx), ctx).find((c) => c.kind === 'attack')
  const hp = 100
  const attack = attackSequence({ ...event([4, 7, 10], hp), weakness }, hp, ctx, true)
  if (!cue || !attack) throw new Error('攻撃がありません')
  return { ...cue, enemyHp: hp, attack, amount: attack.total }
}

describe.each([false, true])('連撃と予告の再生（減動 %s）', (reduced) => {
  const tick = (now: number) => ({ type: 'tick' as const, now, reduced })
  const tap = (now: number) => ({ type: 'tap' as const, now, reduced })
  const attack = attackCue(false)
  const weak = attackCue(true)

  it('1つの攻撃の中で着弾ごとにHPを更新する。余韻の間も最後のHPを維持する', () => {
    const cues = [attack]
    let state = startPlayback('k', 0)
    expect(turnDurationMs(cues, { reduced, skip: false })).toBe(1458)
    expect(cueAt(cues, 0, state.landed)?.enemyHp).toBe(100)
    for (const [ms, hp] of [
      [204, 96],
      [516, 89],
      [828, 79],
    ] as const) {
      expect(nextTickMs(state, attack, reduced)).toBe(ms)
      state = advancePlayback(state, cues, tick(ms)).state
      expect(state.index).toBe(0)
      expect(state.cueStartedAt).toBe(0)
      expect(cueAt(cues, 0, state.landed)?.enemyHp).toBe(hp)
      expect(cueAt(cues, 0, state.landed)?.attack).toBe(attack.attack)
    }
    expect(nextTickMs(state, attack, reduced)).toBe(1458)
    const end = advancePlayback(state, cues, tick(1458))
    expect(end.done).toBe(true)
    expect(cueAt(cues, 0, end.state.landed)?.enemyHp).toBe(79)
  })

  it('初弾前・途中・合計直前のタップで連撃だけを飛ばす。直後の予告は各700ms保護する', () => {
    for (const elapsed of [100, 520, 979]) {
      const cues: Cue[] = [
        { ...attack, kind: 'correct', attack: undefined },
        attack,
        { ...attack, kind: 'enemyCharge', attack: undefined },
        { ...attack, kind: 'sweepWarning', attack: undefined },
      ]
      const playing = advancePlayback(startPlayback('k', 0), cues, tick(500)).state
      const now = 500 + elapsed
      const hit = advancePlayback(playing, cues, tick(now)).state
      expect(canInterrupt(cues, hit.index)).toBe(false)
      const skipped = advancePlayback(hit, cues, tap(now))
      expect(skipped.skipped).toBe('attack')
      expect(skipped.state.index).toBe(2)
      expect(skipped.state.landed).toBe(0)
      expect(advancePlayback(skipped.state, cues, tap(now + 699)).state).toBe(skipped.state)
      const second = advancePlayback(skipped.state, cues, tap(now + 700)).state
      expect(second.index).toBe(3)
      expect(advancePlayback(second, cues, tap(now + 1399)).state).toBe(second)
      expect(advancePlayback(second, cues, tap(now + 1400)).done).toBe(true)
      expect(acceptInput(now + 1799, now + 1400, false)).toBe(false)
      expect(acceptInput(now + 1800, now + 1400, false)).toBe(true)
    }
  })

  it('効果抜群は正解の表示時間を含めず、最初の着弾からも起点をずらさず600ms保護する', () => {
    const cues: Cue[] = [{ ...weak, kind: 'correct', attack: undefined }, weak]
    const start = advancePlayback(startPlayback('k', 0), cues, tick(500)).state
    expect(canSkip(start, cues, 501)).toBe(false)
    const afterTwo = advancePlayback(start, cues, tick(1064)).state
    expect(afterTwo.landed).toBe(2)
    expect(advancePlayback(afterTwo, cues, tap(1099)).state).toBe(afterTwo)
    expect(advancePlayback(afterTwo, cues, tap(1100)).done).toBe(true)
    expect(turnDurationMs([weak], { reduced, skip: false })).toBe(1572)
    expect(turnDurationMs([weak], { reduced, skip: true })).toBe(600)
  })
})
