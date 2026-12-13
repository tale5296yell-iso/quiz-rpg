import { describe, expect, it } from 'vitest'
import type { RunState, StageAnswer } from '../data/saveSchema.ts'
import type { Mission } from '../data/schema.ts'
import { countMet, missionDone, missionProgress, type PartyHp, updateMissions } from './missions.ts'

const answer = (patch: Partial<StageAnswer> = {}): StageAnswer => ({
  genre: 'ikimono',
  stars: 2,
  correct: true,
  weakness: false,
  ...patch,
})

/** 顔ぶれは1匹（最大HP 30）。hp を渡すと、その子の HP にする */
const runWith = (
  answers: StageAnswer[],
  { hp = 20, ...patch }: Partial<RunState> & { hp?: number } = {},
): RunState => ({
  areaId: 'forest',
  mode: 'stage',
  stageIndex: 0,
  zakoIds: ['a'],
  defeatedCount: 1,
  members: [{ id: 'a', hp, cooldown: 0 }],
  startExp: [],
  spellCooldowns: {},
  skillUses: 0,
  readyIdle: 0,
  combo: 0,
  recentQuestionIds: [],
  questionsAnswered: answers.length,
  damageTaken: 0,
  bestComboInRun: 0,
  stageAnswers: answers,
  stageShards: 0,
  battle: null,
  rngState: 1,
  ...patch,
})

/** 顔ぶれの HP の合計（最大HP 30 の1匹） */
const hpOf = (run: RunState): PartyHp => ({
  hp: run.members.reduce((sum, m) => sum + m.hp, 0),
  maxHp: 30,
})

describe('missionDone（M13 の 7.2・M19 の D14）', () => {
  it.each<[string, Mission, RunState, boolean]>([
    ['間違えずに：全部 正解', { kind: 'noMiss' }, runWith([answer(), answer()]), true],
    [
      '間違えずに：1問 不正解',
      { kind: 'noMiss' },
      runWith([answer(), answer({ correct: false })]),
      false,
    ],
    ['○問 以内：ちょうど', { kind: 'quick', questions: 2 }, runWith([answer(), answer()]), true],
    ['○問 以内：超えた', { kind: 'quick', questions: 1 }, runWith([answer(), answer()]), false],
    ['コンボ', { kind: 'combo', combo: 3 }, runWith([], { bestComboInRun: 3 }), true],
    ['コンボ：足りない', { kind: 'combo', combo: 3 }, runWith([], { bestComboInRun: 2 }), false],
    [
      '弱点で攻撃：不正解は数えない',
      { kind: 'weakness', count: 2 },
      runWith([answer({ weakness: true }), answer({ weakness: true, correct: false })]),
      false,
    ],
    [
      '弱点で攻撃',
      { kind: 'weakness', count: 2 },
      runWith([answer({ weakness: true }), answer({ weakness: true })]),
      true,
    ],
    [
      '★○ 以上に正解：★の高い問題も数える',
      { kind: 'stars', stars: 3, count: 2 },
      runWith([answer({ stars: 3 }), answer({ stars: 5 }), answer({ stars: 2 })]),
      true,
    ],
    [
      '★○ 以上に正解：足りない',
      { kind: 'stars', stars: 4, count: 2 },
      runWith([answer({ stars: 4 }), answer({ stars: 5, correct: false })]),
      false,
    ],
    [
      'ジャンルに正解',
      { kind: 'genre', genre: 'rika', count: 1 },
      runWith([answer({ genre: 'rika' })]),
      true,
    ],
    [
      'ジャンルに正解：ほかのジャンル',
      { kind: 'genre', genre: 'rika', count: 1 },
      runWith([answer({ genre: 'sansu' })]),
      false,
    ],
    [
      'いろいろな ジャンル：同じジャンルは1つ',
      { kind: 'variety', count: 3 },
      runWith([answer({ genre: 'rika' }), answer({ genre: 'rika' }), answer({ genre: 'sansu' })]),
      false,
    ],
    [
      'いろいろな ジャンル',
      { kind: 'variety', count: 3 },
      runWith([answer({ genre: 'rika' }), answer({ genre: 'kotoba' }), answer({ genre: 'sansu' })]),
      true,
    ],
    ['仲間の スキル：使っていない', { kind: 'skill', count: 1 }, runWith([answer()]), false],
    ['仲間の スキル', { kind: 'skill', count: 2 }, runWith([], { skillUses: 2 }), true],
    ['HP を半分：ちょうど半分', { kind: 'keepHp' }, runWith([], { hp: 15 }), true],
    ['HP を半分：足りない', { kind: 'keepHp' }, runWith([], { hp: 14 }), false],
  ])('%s', (_label, mission, run, expected) => {
    expect(missionDone(mission, run, hpOf(run))).toBe(expected)
  })
})

describe('updateMissions', () => {
  it('一度 取った王冠は消えない。新しく取った番号だけを知らせる。保存が短ければ まだ', () => {
    const missions: Mission[] = [
      { kind: 'noMiss' },
      { kind: 'quick', questions: 1 },
      { kind: 'keepHp' },
    ]
    const run = runWith([answer(), answer()], { hp: 30 })
    expect(updateMissions([], missions, run, hpOf(run))).toEqual({
      done: [true, false, true],
      newMissions: [0, 2],
    })
    expect(updateMissions([false, true], missions, run, hpOf(run))).toEqual({
      done: [true, true, true],
      newMissions: [0, 2],
    })
    expect(
      updateMissions(
        [true, true, true],
        missions,
        runWith([answer({ correct: false })]),
        hpOf(runWith([answer({ correct: false })])),
      ),
    ).toEqual({
      done: [true, true, true],
      newMissions: [],
    })
  })
})

describe('missionProgress（道中の進み具合）', () => {
  it('数えるもの・残りの問題数・間違えたか・HP', () => {
    const run = runWith([answer({ weakness: true }), answer({ correct: false, weakness: true })], {
      hp: 10,
    })
    expect(missionProgress({ kind: 'weakness', count: 3 }, run, hpOf(run))).toEqual({
      kind: 'count',
      now: 1,
      need: 3,
    })
    expect(missionProgress({ kind: 'quick', questions: 5 }, run, hpOf(run))).toEqual({
      kind: 'left',
      left: 3,
    })
    expect(missionProgress({ kind: 'noMiss' }, run, hpOf(run))).toEqual({
      kind: 'noMiss',
      ok: false,
    })
    expect(missionProgress({ kind: 'keepHp' }, run, hpOf(run))).toEqual({ kind: 'hp', ok: false })
    expect(countMet(missionProgress({ kind: 'weakness', count: 1 }, run, hpOf(run)))).toBe(true)
    expect(countMet(missionProgress({ kind: 'noMiss' }, runWith([]), hpOf(runWith([]))))).toBe(
      false,
    )
  })
})
