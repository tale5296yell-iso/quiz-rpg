import { describe, expect, it } from 'vitest'
import { fixtureContent, fixtureContext } from '../../tests/fixtures/content.ts'
import { deepFreeze } from '../../tests/fixtures/deepFreeze.ts'
import {
  choose,
  enter,
  FIRST_COMPANION,
  runOf,
  toBossGate,
  veteran,
} from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import type { Area, Content } from '../data/schema.ts'
import { BALANCE } from './balance.ts'
import { createGameContext, type GameContext } from './context.ts'
import { repairSave } from './repair.ts'

const ctx = fixtureContext('full')
const content = fixtureContent('full')

/** 森の中で、1体目のザコと戦っている途中（出題中）のプレイヤー */
function inBattle(): Save {
  const started = enter(veteran(30), ctx, 7)
  return choose(started, ctx)
}

function forest(c: Content = content): Area {
  const area = c.areas.find((a) => a.id === 'forest')
  if (area === undefined) throw new Error('森がありません')
  return area
}

/** コンテンツを差し替えた ctx */
function withContent(change: (c: Content) => Content): GameContext {
  return createGameContext(change(structuredClone(content)), BALANCE)
}

function withForest(change: (a: Area) => Area): GameContext {
  return withContent((c) => ({
    ...c,
    areas: c.areas.map((a) => (a.id === 'forest' ? change(a) : a)),
  }))
}

function withoutMonster(id: string): GameContext {
  return withContent((c) => ({ ...c, monsters: c.monsters.filter((m) => m.id !== id) }))
}

/** run を捨てたとき、ほかの項目が残っていること */
function expectDropped(before: Save, c: GameContext) {
  const result = repairSave(before, c)
  expect(result.repairs).toEqual(['runDropped'])
  expect(result.save.run).toBeNull()
  const { run: _run, ...rest } = result.save
  const { run: _before, ...expected } = before
  expect(rest).toEqual(expected)
}

describe('repairSave：参照切れの run を捨てる（R1〜R6）', () => {
  it('R1：エリアがない', () => {
    expectDropped(
      inBattle(),
      withContent((c) => ({ ...c, areas: [] })),
    )
  })

  it('R1：ステージがない（ステージが減った）', () => {
    const save = inBattle()
    expectDropped({ ...save, run: { ...runOf(save), stageIndex: 5 } }, ctx)
  })

  it('R2：zakoIds の長さがステージの zakoCount と違う', () => {
    expectDropped(
      inBattle(),
      withForest((a) => ({
        ...a,
        stages: a.stages.map((s, i) => (i === 0 ? { ...s, zakoCount: s.zakoCount + 1 } : s)),
      })),
    )
  })

  it('R2・R5：旧版の挑戦では旧戦闘数を厳守し、追加の敵や倒しすぎた記録を通さない', () => {
    const save = inBattle()
    const run = { ...runOf(save), legacyZakoCount: true as const }
    const expanded = withForest((a) => ({
      ...a,
      stages: a.stages.map((s, i) => (i === 0 ? { ...s, zakoCount: 3 } : s)),
    }))
    expect(run.zakoIds).toHaveLength(2)
    expect(repairSave({ ...save, run }, expanded).repairs).toEqual([])
    expectDropped({ ...save, run: { ...run, defeatedCount: 3 } }, expanded)
    expectDropped({ ...save, run: { ...run, zakoIds: run.zakoIds.slice(1) } }, expanded)
    expectDropped(
      { ...save, run: { ...run, zakoIds: [...run.zakoIds, FIRST_COMPANION] } },
      expanded,
    )
  })

  it('R3：zakoIds の中に存在しないモンスターがある', () => {
    const save = inBattle()
    // 戦闘中ではない（2体目以降の）ザコを消す
    const second = runOf(save).zakoIds[1]
    if (second === undefined) throw new Error('2体目がいません')
    expectDropped(save, withoutMonster(second))
  })

  it('R4：ボスのモンスターがない', () => {
    expectDropped(inBattle(), withoutMonster(forest().bossId))
  })

  it('R5：defeatedCount がステージの zakoCount より大きい', () => {
    const save = inBattle()
    const run = runOf(save)
    expectDropped({ ...save, run: { ...run, defeatedCount: run.zakoIds.length + 1 } }, ctx)
  })

  it('R6：戦闘中のモンスターがない', () => {
    // zakoIds とボスはそろっていて、戦闘中のモンスターだけがない（R3・R4 では見つからない場合）
    const save = inBattle()
    const run = runOf(save)
    const battle = run.battle
    if (battle === null) throw new Error('戦闘中ではありません')
    expectDropped(
      { ...save, run: { ...run, battle: { ...battle, monsterId: 'gone-forest' } } },
      ctx,
    )
  })

  it('ボス戦の直前（戦闘の間）でも、ボスがいなければ捨てる', () => {
    const gate = toBossGate(veteran(30), ctx)
    expect(runOf(gate).battle).toBeNull()
    expectDropped(gate, withoutMonster(forest().bossId))
  })
})

describe('repairSave：ステージが減ったとき（M13 の D2）', () => {
  it('たどり着いたステージと、ステージの記録を範囲の中に切り詰める（run がなくても）', () => {
    const base = veteran()
    const record = {
      clears: 1,
      bestCombo: 2,
      fewestQuestions: 5,
      noDamageClear: false,
      missions: [],
    }
    const save: Save = {
      ...base,
      progress: { ...base.progress, reachedStage: { forest: 7, sea: 3 } },
      records: {
        forest: { clears: 0, stages: { '0': record, '1': record, '6': record }, boss: null },
      },
    }
    const result = repairSave(save, ctx)
    expect(result.repairs).toEqual(['stagesClamped'])
    // fixtures の森は3ステージ（最後は 2）。ほかのエリア（コンテンツにない）はそのまま
    expect(result.save.progress.reachedStage).toEqual({ forest: 2, sea: 3 })
    expect(Object.keys(result.save.records.forest?.stages ?? {})).toEqual(['0', '1'])
  })

  it('範囲の中なら、同じ参照を返す', () => {
    const base = veteran()
    const save: Save = { ...base, progress: { ...base.progress, reachedStage: { forest: 1 } } }
    expect(repairSave(save, ctx).save).toBe(save)
  })
})

describe('repairSave：切り詰め', () => {
  it('仲間の最大HP・要る正解の数が下がったら、その値に切り詰める', () => {
    const save = inBattle()
    const run = runOf(save)
    const art = BALANCE.allyArts[FIRST_COMPANION]
    if (!art) throw new Error('キノコンの技がありません')
    const lower = {
      ...BALANCE,
      allyArts: {
        ...BALANCE.allyArts,
        [FIRST_COMPANION]: { ...art, before: { ...art.before, ct: 1 } },
      },
      party: {
        ...BALANCE.party,
        hpTypes: { ...BALANCE.party.hpTypes, normal: { base: 3, perLevel: 0 } },
        skills: {
          ...BALANCE.party.skills,
          double: {
            ...BALANCE.party.skills.double,
            tiers: [
              { cooldown: 1, uses: 1 },
              { cooldown: 1, uses: 1 },
              { cooldown: 1, uses: 1 },
            ] as const,
          },
        },
      },
    }
    const reduced = createGameContext(content, lower)
    const result = repairSave(save, reduced)
    const legacy = repairSave({ ...save, run: { ...run, legacySkills: true } }, reduced)
    expect(legacy.repairs).toEqual(['hpClamped', 'cooldownClamped'])
    expect(runOf(legacy.save).members).toEqual([{ id: FIRST_COMPANION, hp: 3, cooldown: 1 }])
    expect(result.repairs).toEqual(['hpClamped', 'cooldownClamped'])
    expect(runOf(result.save).members).toEqual([{ id: FIRST_COMPANION, hp: 3, cooldown: 1 }])
    expect(runOf(result.save).battle).toEqual(run.battle)
  })

  it('いそ の スキルの待ちを、表の値に切り詰める（覚えていなければ 0）', () => {
    const save = inBattle()
    const waiting: Save = {
      ...save,
      run: { ...runOf(save), spellCooldowns: { iyashi: 99, mamorinotate: 2 } },
    }
    const result = repairSave(waiting, ctx)
    expect(result.repairs).toEqual(['spellCooldownClamped'])
    expect(runOf(result.save).spellCooldowns).toEqual({ iyashi: BALANCE.spells.iyashi.cooldown })
  })

  it('モンスターの HP が下がったら、敵の HP をその値に切り詰める', () => {
    const save = inBattle()
    const battle = runOf(save).battle
    if (battle === null) throw new Error('戦闘中ではありません')
    const c = withContent((x) => ({
      ...x,
      monsters: x.monsters.map((m) => (m.id === battle.monsterId ? { ...m, hp: 1 } : m)),
    }))
    const result = repairSave(save, c)
    expect(result.repairs).toEqual(['enemyHpClamped'])
    expect(runOf(result.save).battle?.enemyHp).toBe(1)
  })

  it('開発用の仮問題を含む中断データは、同じ問題を収録した版でだけ再開する', () => {
    const save = choose(enter(veteran(30), ctx, 7), ctx, 'ikimono')
    const run = runOf(save)
    const battle = run.battle
    if (!battle?.current) throw new Error('出題中ではありません')
    const question = { ...battle.current.question, id: 'ikimono-10838' }
    const preview = {
      ...save,
      run: { ...run, battle: { ...battle, current: { ...battle.current, question } } },
    }
    const dev = withContent((x) => ({ ...x, questions: [...x.questions, question] }))
    expect(repairSave(preview, dev).save.run).toEqual(preview.run)
    expect(repairSave(preview, ctx)).toEqual({
      save: { ...save, run: null },
      repairs: ['runDropped'],
    })
  })

  it('最大値以下なら、そのまま（同じ参照）', () => {
    const save = inBattle()
    const result = repairSave(save, ctx)
    expect(result.save).toBe(save)
    expect(result.repairs).toEqual([])
  })

  it('run がなければ、そのまま（同じ参照）', () => {
    const save = veteran(10)
    expect(repairSave(save, ctx).save).toBe(save)
  })

  it('入力を書き換えない（凍結した値で通る）', () => {
    const save = deepFreeze(inBattle())
    const lower = {
      ...BALANCE,
      party: {
        ...BALANCE.party,
        hpTypes: { ...BALANCE.party.hpTypes, normal: { base: 1, perLevel: 0 } },
      },
    }
    expect(() => repairSave(save, createGameContext(content, lower))).not.toThrow()
    expect(() => repairSave(save, withoutMonster(forest().bossId))).not.toThrow()
  })
})

describe('repairSave：顔ぶれ・ため・かばう（M19）', () => {
  it('笛の天井から、ないエリアを除き、上限に切り詰める（M20 の D11）', () => {
    const v = veteran()
    const areaId = ctx.content.areas[0]?.id ?? ''
    const limit = ctx.balance.whistle.pityLimit
    const odd: Save = {
      ...v,
      progress: {
        ...v.progress,
        whistle: { given: true, pity: { [areaId]: limit + 5, nowhere: 3 } },
      },
    }
    const result = repairSave(odd, ctx)
    expect(result.repairs).toEqual(['pityClamped'])
    expect(result.save.progress.whistle.pity).toEqual({ [areaId]: limit })
    // 直すところがなければ同じ参照
    const ok: Save = {
      ...v,
      progress: { ...v.progress, whistle: { given: true, pity: { [areaId]: 1 } } },
    }
    expect(repairSave(ok, ctx).save).toBe(ok)
  })

  it('顔ぶれから、仲間にいない子・コンテンツにいない子を取り除く', () => {
    const v = veteran()
    const odd: Save = { ...v, progress: { ...v.progress, party: [FIRST_COMPANION, 'nobody'] } }
    const result = repairSave(odd, ctx)
    expect(result.repairs).toEqual(['partyClamped'])
    expect(result.save.progress.party).toEqual([FIRST_COMPANION])
  })

  it('ため・かばう の主が顔ぶれにいなければ捨てる', () => {
    const save = inBattle()
    const run = runOf(save)
    if (run.battle === null) throw new Error('戦闘中ではありません')
    const odd: Save = {
      ...save,
      run: {
        ...run,
        battle: {
          ...run.battle,
          prepared: { kind: 'double', by: 'nobody', power: 2, left: 1, keepOnMiss: false },
          cover: { by: 'nobody', left: 1 },
        },
      },
    }
    const result = repairSave(odd, ctx)
    expect(result.repairs).toEqual(['preparedDropped', 'coverDropped'])
    expect(result.save.run?.battle).toMatchObject({ prepared: null, cover: null })
  })

  it('結果表示でも決着前なら ため を残す（なんどでも・ほしあげ）', () => {
    const save = inBattle()
    const run = runOf(save)
    if (run.battle === null) throw new Error('戦闘中ではありません')
    const odd: Save = {
      ...save,
      run: {
        ...run,
        battle: {
          ...run.battle,
          phase: 'result',
          prepared: { kind: 'double', by: FIRST_COMPANION, power: 2, left: 1, keepOnMiss: true },
        },
      },
    }
    expect(repairSave(odd, ctx).repairs).toEqual([])
  })
  it('決着の後（won）に ため があれば捨てる', () => {
    const save = inBattle()
    const run = runOf(save)
    if (run.battle === null) throw new Error('戦闘中ではありません')
    const odd: Save = {
      ...save,
      run: {
        ...run,
        battle: {
          ...run.battle,
          phase: 'won',
          prepared: { kind: 'double', by: FIRST_COMPANION, power: 2, left: 1, keepOnMiss: false },
        },
      },
    }
    expect(repairSave(odd, ctx).repairs).toEqual(['preparedDropped'])
  })
})

it('旧なぞなぞの未解答だけを差し替え、戦闘と二つ消し・過去の記録を引き継ぐ', () => {
  const before = inBattle()
  const battle = before.run?.battle
  if (!battle?.current) throw new Error('出題前')
  battle.genreOptions[0] = { genre: 'nazonazo', stars: 3 }
  battle.current.question = { ...battle.current.question, genre: 'nazonazo', id: 'nazonazo-0001' }
  battle.current.removed = battle.current.question.wrong.slice(0, 2)
  before.questions.stats['nazonazo-0001'] = { shown: 4, correct: 2 }
  const { save, repairs } = repairSave(deepFreeze(before), ctx)
  expect(repairs).toEqual(['questionUpdated'])
  const after = save.run?.battle
  if (!after?.current) throw new Error('中断が消えた')
  expect(after.phase).toBe('question')
  expect(after.questionCount).toBe(battle.questionCount)
  expect(after.current.drawnStars).toBe(battle.current.drawnStars)
  expect(after.current.question.genre).not.toBe('nazonazo')
  expect(after.current.removed).toHaveLength(2)
  expect(after.current.removed).not.toContain(after.current.question.correct)
  expect(save.questions.stats['nazonazo-0001']).toEqual({ shown: 4, correct: 2 })
  const genres = after.genreOptions.map((o) => o.genre)
  expect(genres).not.toContain('nazonazo')
  expect(new Set(genres).size).toBe(battle.genreOptions.length)
  expect(repairSave(save, ctx).save).toBe(save)
})

it('旧なぞなぞの差し替えは、選択前なら在庫に合う★を見せ、回答中なら表示済みの★を守る', () => {
  const before = inBattle()
  const battle = before.run?.battle
  if (!battle?.current) throw new Error('出題前')
  battle.difficulty = 'normal'
  battle.genreOptions = [
    { genre: 'nazonazo', stars: 3 },
    { genre: 'eigo', stars: 3 },
  ]
  battle.current.question = {
    ...battle.current.question,
    genre: 'nazonazo',
    id: 'nazonazo-0177',
    stars: 3,
  }
  battle.current.drawnStars = 3
  before.questions.seenIds = ctx.content.questions.filter((q) => q.stars === 3).map((q) => q.id)
  const asked = repairSave(before, ctx).save
  expect(asked.run?.battle?.current?.question.stars).toBe(3)
  battle.phase = 'selectGenre'
  battle.current = null
  const selected = repairSave(before, ctx).save
  const options = selected.run?.battle?.genreOptions
  if (!options) throw new Error('候補消失')
  expect(options).toHaveLength(2)
  for (const o of options) {
    expect(o.stars).toBe(2)
    expect(choose(selected, ctx, o.genre).run?.battle?.current?.question.stars).toBe(o.stars)
  }
  expect(repairSave(selected, ctx).save).toBe(selected)
})
