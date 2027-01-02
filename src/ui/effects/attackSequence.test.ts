import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { answerRight, choose, enter, veteran } from '../../../tests/fixtures/play.ts'
import type { GameEvent } from '../../data/saveSchema.ts'
import { createGameContext } from '../../game/context.ts'
import { battleView } from '../view/battleView.ts'
import { bossHp, breakFull } from '../view/bossHp.ts'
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

const boss = { isBoss: true, isTutorial: false, difficulty: 'normal' } as const

describe('ぬし戦の総攻撃', () => {
  it.each([false, true])('通常の3連撃をまとめ、最後の着弾までHPを据え置く（倍速 %s）', (fast) => {
    const attack = attackSequence(event([4, 7, 10], 100), 100, ctx, fast, true)
    const cue = { ...attackCue(false), attack: attack ?? undefined }
    const speed = fast ? 2 : 1
    expect(attack?.hits.map((h) => h.impactMs)).toEqual([408, 660, 912].map((t) => t / speed))
    expect(attack?.durationMs).toBe(1680 / speed)
    expect(attack?.totalMs).toBe(912 / speed)
    for (const i of [0, 1, 2, 3]) {
      const c = cueAt([cue], 0, i)
      if (!c) throw Error()
      const gauge = bossHp(boss, 100, c.enemyHp, c)
      expect(gauge?.value).toBe(i === 3 ? 79 : 100)
      expect(gauge?.percent).toBe(i === 3 ? 79 : 100)
    }
  })
  it('初弾での決着や大ダメージでも残りHPをそのまま見せる', () => {
    for (const [hit, expected] of [
      [25, 75],
      [65, 35],
      [120, 0],
    ] as const) {
      const attack = attackSequence(event([hit], 100), 100, ctx, false, true)
      const c = cueAt([{ ...attackCue(false), attack: attack ?? undefined }], 0, 1)
      expect(bossHp(boss, 100, c?.enemyHp ?? 0, c)).toMatchObject({
        value: expected,
        percent: expected,
      })
    }
  })
  it('4等分できないHP、境界、最後の1、再開後も戦闘中の残量と一致する', () => {
    for (const max of [86, 4130, 10800]) {
      for (const hp of [
        max,
        max - 1,
        Math.ceil(max * 0.75),
        Math.floor(max * 0.75),
        max / 2,
        1,
        0,
      ]) {
        const gauge = bossHp(boss, max, hp, null)
        if (!gauge) throw Error()
        expect(gauge.value).toBe(hp)
        expect(gauge.percent === 0).toBe(hp === 0)
        expect(gauge.percent === 100).toBe(hp === max)
        expect(gauge.danger).toBe(hp > 0 && hp <= max / 4)
      }
    }
    expect(bossHp(boss, 100, 75, null)).toMatchObject({ value: 75, percent: 75 })
  })
  it('対象の戦闘だけに適用する。弱点とスキルの演出は通常より長い', () => {
    const asked = choose(enter(veteran(), ctx, 7), ctx, 'ikimono')
    const answered = answerRight(asked, ctx)
    const run = asked.run
    if (!run?.battle) throw Error()
    for (const b of [
      boss,
      { ...boss, difficulty: 'challenge' as const },
      { ...boss, difficulty: 'relaxed' as const },
      { ...boss, isBoss: false },
      { ...boss, isTutorial: true },
    ]) {
      const prev = { ...asked, run: { ...run, battle: { ...run.battle, ...b } } }
      const seq = buildTimeline(prev, answered, ctx).find((c) => c.attack)?.attack
      const active = b.isBoss && !b.isTutorial && b.difficulty !== 'relaxed'
      expect(seq?.combined).toBe(active)
      expect(bossHp(b, 100, 80, null) !== null).toBe(active)
    }
    const e = event([2, 3, 4], 100)
    expect(attackSequence({ ...e, weakness: true }, 100, ctx, false, true)?.durationMs).toBe(2160)
    expect(attackSequence({ ...e, kind: 'double' }, 100, ctx, false, true)?.durationMs).toBe(2520)
  })
})

it.each([
  { areaId: 'forest', limit: 6 },
  { areaId: 'castle', limit: 14 },
])('$areaId のブレイク成立・消費の表示は最終着弾に合わせる', ({ areaId, limit }) => {
  const areas = ctx.content.areas.map((area) => ({ ...area, id: areaId }))
  const local = createGameContext({ ...ctx.content, areas }, ctx.balance)
  const party = veteran(0, ['kinokon-forest', 'mokomoko-forest'])
  const asked = choose(enter(party, local, 7, areaId), local, 'ikimono')
  const run = asked.run
  if (!run?.battle) throw Error()
  for (const initial of [limit - 1, limit]) {
    const before = {
      ...asked,
      run: {
        ...run,
        stageAnswers: Array.from({ length: initial }, () => ({
          genre: 'ikimono' as const,
          stars: 2 as const,
          correct: true,
          weakness: false,
        })),
        battle: { ...run.battle, ...boss, questionCount: initial + 1, enemyHp: 10000 },
      },
    }
    const next = answerRight(before, local)
    const cues = buildTimeline(before, next, local)
    const index = cues.findIndex((c) => c.attack)
    const attack = cues[index]?.attack
    if (!attack) throw Error()
    const ready = initial === limit
    const meter = battleView(next, local)?.bossBreak
    if (!meter) throw Error()
    // 最終着弾より先に攻撃を飛ばしても、次の場面で同じ満タン判定になる。
    const skip = advancePlayback({ ...startPlayback('tap', 0), index, landed: 1 }, cues, {
      type: 'tap',
      now: 610,
    })
    expect(skip.skipped).toBe('attack')
    const after = cueAt(cues, skip.state.index)
    expect(breakFull(bossHp(boss, 10000, after?.enemyHp ?? 1, after), meter)).toBe(!ready)
    expect(breakFull(bossHp(boss, 10000, 0, null), meter)).toBe(false)
    expect(attack.hits).toHaveLength(2)
    expect(attack.burst).toBe(ready ? 2 : undefined)
    expect(attack.breakReady).toBe(!ready)
    for (let i = 0; i <= attack.hits.length; i++) {
      const cue = cueAt(cues, index, i)
      if (!cue) throw Error()
      const gauge = bossHp(boss, 10000, cue.enemyHp, cue)
      const landed = i === attack.hits.length
      expect(gauge?.charge).toBe(landed ? (ready ? 0 : limit) : initial)
      expect(gauge?.breaking).toBe(landed && !ready)
      expect(breakFull(gauge, meter)).toBe(landed ? !ready : ready)
      expect(gauge?.burst).toBe(landed && attack.burst)
    }
  }
})
