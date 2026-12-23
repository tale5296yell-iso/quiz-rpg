import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { act, choose, enter, runOf, veteran } from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import { decodeSave, rawSaveId } from './decode.ts'
import { CURRENT_SCHEMA_VERSION } from './migrate.ts'

const ctx = fixtureContext('full')

function inBattle(): Save {
  return choose(enter(veteran(30), ctx, 3), ctx)
}

/** JSON の往復を通した値（保存先から読んだ値と同じ形） */
function roundTrip(save: Save): unknown {
  return JSON.parse(JSON.stringify(save))
}

describe('decodeSave', () => {
  it('正しい保存データは、そのまま読める（戦闘の途中も）', () => {
    const save = inBattle()
    const result = decodeSave(roundTrip(save), ctx)
    expect(result).toEqual({ ok: true, save, repairs: [] })
  })

  it('M23 で足した値（みのりの うた の ため・技の記録・べつのみち）を含む保存も、版を上げずに読める（M23 の D11）', () => {
    const save = inBattle()
    const run = save.run
    const battle = run?.battle
    const by = run?.members[0]?.id
    if (
      run === null ||
      run === undefined ||
      battle === null ||
      battle === undefined ||
      by === undefined
    ) {
      throw new Error('戦闘の途中ではありません')
    }
    const added: Save = {
      ...save,
      run: {
        ...run,
        battle: { ...battle, prepared: { kind: 'plus', by, power: 1, left: 3, keepOnMiss: false } },
      },
      events: [
        { type: 'companionSkill', companionId: by, skill: 'harvest' },
        { type: 'spellCast', spell: 'betsunomichi' },
        { type: 'preparedLost', prepared: 'plus' },
      ],
    }
    expect(decodeSave(roundTrip(added), ctx)).toEqual({ ok: true, save: added, repairs: [] })
  })

  it('M24 で足した値（れんけい の ため・新しい型の記録・あったか スープ）を含む保存も、版を上げずに読める（M24 の D2・D6）', () => {
    const save = inBattle()
    const run = save.run
    const battle = run?.battle
    const by = run?.members[0]?.id
    if (
      run === null ||
      run === undefined ||
      battle === null ||
      battle === undefined ||
      by === undefined
    ) {
      throw new Error('戦闘の途中ではありません')
    }
    const added: Save = {
      ...save,
      run: {
        ...run,
        battle: {
          ...battle,
          prepared: { kind: 'chain', by, power: 2, left: 1, keepOnMiss: false },
          skillUsers: [by],
        },
      },
      events: [
        { type: 'companionSkill', companionId: by, skill: 'chain' },
        { type: 'companionSkill', companionId: by, skill: 'cheer' },
        { type: 'companionSkill', companionId: by, skill: 'endure' },
        { type: 'companionSkill', companionId: by, skill: 'hearth' },
        { type: 'spellCast', spell: 'attakasupu', targetId: by, healed: 3 },
        { type: 'preparedLost', prepared: 'chain' },
      ],
    }
    expect(decodeSave(roundTrip(added), ctx)).toEqual({ ok: true, save: added, repairs: [] })
  })

  it('M25 で足した値（おおにぎわい の ため・サービス もんだい の記録）を含む保存も、版を上げずに読める（M25 の D2・D3）', () => {
    const save = inBattle()
    const run = save.run
    const battle = run?.battle
    const by = run?.members[0]?.id
    if (
      run === null ||
      run === undefined ||
      battle === null ||
      battle === undefined ||
      by === undefined
    ) {
      throw new Error('戦闘の途中ではありません')
    }
    const added: Save = {
      ...save,
      run: {
        ...run,
        battle: {
          ...battle,
          prepared: { kind: 'oonigiwai', by, power: 2, left: 2, keepOnMiss: false },
          skillUsers: [by],
        },
      },
      events: [
        { type: 'companionSkill', companionId: by, skill: 'oonigiwai' },
        { type: 'spellCast', spell: 'saabisu', lowered: 3 },
        { type: 'preparedLost', prepared: 'oonigiwai' },
      ],
    }
    expect(decodeSave(roundTrip(added), ctx)).toEqual({ ok: true, save: added, repairs: [] })
  })

  it('M26 で足した値（なおしや の記録・こうたい の記録と残り）を含む保存も、版を上げずに読める（M26 の D2・D3）', () => {
    const save = inBattle()
    const run = save.run
    const by = run?.members[0]?.id
    if (run === null || run === undefined || by === undefined) {
      throw new Error('戦闘の途中ではありません')
    }
    const added: Save = {
      ...save,
      // こうたい は ぬしを7体 倒して覚える（覚えていない スキルの残りは、読むときに 0 に直されるため）
      progress: {
        ...save.progress,
        clearedAreaIds: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
      },
      // こうたい の「使った」の印（1ステージに1回。cooldown 1）
      run: { ...run, spellCooldowns: { koutai: 1 } },
      events: [
        { type: 'companionSkill', companionId: by, skill: 'resetSpells' },
        { type: 'spellCast', spell: 'koutai', out: 'mokomoko-forest', in: by },
      ],
    }
    expect(decodeSave(roundTrip(added), ctx)).toEqual({ ok: true, save: added, repairs: [] })
  })

  it('M27 で足した値（えらびぼし の残りと記録・ほしよみ の記録と ため）を含む保存も、版を上げずに読める（M27 の D2・D3）', () => {
    const save = inBattle()
    const run = save.run
    const battle = run?.battle
    const by = run?.members[0]?.id
    if (
      run === null ||
      run === undefined ||
      battle === null ||
      battle === undefined ||
      by === undefined
    ) {
      throw new Error('戦闘の途中ではありません')
    }
    const added: Save = {
      ...save,
      // えらびぼし は ぬしを8体 倒して覚える（覚えていない スキルの残りは、読むときに 0 に直されるため）
      progress: {
        ...save.progress,
        clearedAreaIds: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
      },
      run: {
        ...run,
        spellCooldowns: { erabiboshi: 6 },
        battle: {
          ...battle,
          prepared: { kind: 'starUp', by, power: 2, left: 2, keepOnMiss: false },
          skillUsers: [by],
        },
      },
      events: [
        { type: 'companionSkill', companionId: by, skill: 'starRead' },
        { type: 'spellCast', spell: 'erabiboshi', from: 'rika', genre: 'rekishi' },
      ],
    }
    expect(decodeSave(roundTrip(added), ctx)).toEqual({ ok: true, save: added, repairs: [] })
  })

  it('M28 で足した値（みとおし の残りと記録・ランク3の型と ひらくほん の記録・まけない2ばい の ため）を含む保存も、版を上げずに読める（M28 の D2〜D4）', () => {
    const save = inBattle()
    const run = save.run
    const battle = run?.battle
    const by = run?.members[0]?.id
    if (
      run === null ||
      run === undefined ||
      battle === null ||
      battle === undefined ||
      by === undefined
    ) {
      throw new Error('戦闘の途中ではありません')
    }
    const added: Save = {
      ...save,
      // みとおし は ぬしを9体 倒して覚える（覚えていない スキルの残りは、読むときに 0 に直されるため）
      progress: {
        ...save.progress,
        clearedAreaIds: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'],
      },
      run: {
        ...run,
        spellCooldowns: { mitooshi: 5 },
        battle: {
          ...battle,
          prepared: { kind: 'double', by, power: 2, left: 2, keepOnMiss: true },
          skillUsers: [by],
        },
      },
      events: [
        { type: 'companionSkill', companionId: by, skill: 'steadyDouble' },
        { type: 'companionSkill', companionId: by, skill: 'revive' },
        { type: 'companionSkill', companionId: by, skill: 'openBook' },
        {
          type: 'spellCast',
          spell: 'mitooshi',
          intent: 'attack',
          targetIds: [by],
          low: 4,
          high: 6,
          sweep: false,
          charged: false,
          shielded: false,
          covered: false,
        },
      ],
    }
    expect(decodeSave(roundTrip(added), ctx)).toEqual({ ok: true, save: added, repairs: [] })
  })

  it('M29 の わけあい と こうたい の使用直後のHPと印、ほんきのためを版を上げずに復元する', () => {
    const party = ['kinokon-forest', 'mokomoko-forest', 'donguri-forest']
    const save = veteran(0, [...party, 'hanapyon-forest'])
    const before = enter(
      {
        ...save,
        progress: {
          ...save.progress,
          party,
          clearedAreaIds: Array.from({ length: 10 }, (_, i) => `area${i}`),
        },
      },
      ctx,
    )
    const run = runOf(before)
    const hurt = {
      ...before,
      run: {
        ...run,
        members: run.members.map((m) => (m.id === 'kinokon-forest' ? { ...m, hp: 1 } : m)),
      },
    }
    const swap = {
      type: 'castSpell',
      spell: 'koutai',
      out: 'donguri-forest',
      in: 'hanapyon-forest',
    } as const
    const share = { type: 'castSpell', spell: 'wakeai' } as const
    for (const used of [
      act(act(hurt, swap, ctx), share, ctx),
      act(act(hurt, share, ctx), swap, ctx),
    ]) {
      expect(runOf(used).spellCooldowns).toEqual({ wakeai: 1, koutai: 1 })
      expect(decodeSave(roundTrip(used), ctx)).toEqual({ ok: true, save: used, repairs: [] })
    }
    const by = 'kinokon-forest'
    if (run.battle === null) throw new Error('戦闘中ではありません')
    const charged: Save = {
      ...before,
      run: {
        ...run,
        battle: {
          ...run.battle,
          prepared: { kind: 'double', by, power: 3, left: 1, keepOnMiss: false },
          skillUsers: [by],
        },
      },
      events: [{ type: 'companionSkill', companionId: by, skill: 'honki' }],
    }
    expect(decodeSave(roundTrip(charged), ctx)).toEqual({ ok: true, save: charged, repairs: [] })
  })

  it('M31のびっくり箱の記録を、従来のための欄と一緒に読める', () => {
    const save = inBattle()
    const run = runOf(save)
    if (!run.battle) throw new Error('戦闘中ではありません')
    const by = 'kinokon-forest'
    const charged: Save = {
      ...save,
      run: {
        ...run,
        battle: {
          ...run.battle,
          prepared: { kind: 'starUp', by, power: 1, left: 2, keepOnMiss: false },
          skillUsers: [by],
        },
      },
      events: [{ type: 'companionSkill', companionId: by, skill: 'surpriseBox' }],
    }
    expect(decodeSave(roundTrip(charged), ctx)).toEqual({ ok: true, save: charged, repairs: [] })
  })

  it('Zod に落ちるデータは invalid', () => {
    const save = roundTrip(veteran(0))
    if (typeof save !== 'object' || save === null) throw new Error('オブジェクトではありません')
    expect(decodeSave({ ...save, eventSeq: -1 }, ctx)).toEqual({ ok: false, reason: 'invalid' })
    expect(decodeSave({ ...save, unknownKey: 1 }, ctx)).toEqual({ ok: false, reason: 'invalid' })
  })

  it('名前の決まり（1〜8文字、記法の記号なし、前後の空白なし）に合わなければ invalid', () => {
    const base = veteran(0)
    for (const name of ['{山|やま}', 'ながいながいなまえです', ' たろう', 'a|b']) {
      const save = { ...base, profile: { ...base.profile, name } }
      expect(decodeSave(roundTrip(save), ctx)).toEqual({ ok: false, reason: 'invalid' })
    }
  })

  it('新しすぎる版・版がないものは、それぞれの理由で読まない', () => {
    const base = veteran(0)
    expect(
      decodeSave({ ...roundTripObject(base), schemaVersion: CURRENT_SCHEMA_VERSION + 1 }, ctx),
    ).toEqual({
      ok: false,
      reason: 'newerVersion',
    })
    const { schemaVersion: _v, ...noVersion } = base
    expect(decodeSave(noVersion, ctx)).toEqual({ ok: false, reason: 'noVersion' })
  })

  it('検証の後で修復する（参照切れの run を捨てる）', () => {
    const save = inBattle()
    const run = save.run
    if (run === null) throw new Error('run がありません')
    const broken = { ...save, run: { ...run, areaId: 'nowhere' } }
    const result = decodeSave(roundTrip(broken), ctx)
    expect(result.ok && result.save.run).toBeNull()
    expect(result.ok && result.repairs).toEqual(['runDropped'])
  })
})

function roundTripObject(save: Save): Record<string, unknown> {
  const value: unknown = roundTrip(save)
  if (typeof value !== 'object' || value === null) throw new Error('オブジェクトではありません')
  return { ...value }
}

describe('rawSaveId', () => {
  it('文字列の id を取り出す。なければ null', () => {
    expect(rawSaveId({ id: 'abc' })).toBe('abc')
    expect(rawSaveId({ id: 1 })).toBeNull()
    expect(rawSaveId({ id: '' })).toBeNull()
    expect(rawSaveId(null)).toBeNull()
    expect(rawSaveId('x')).toBeNull()
  })
})
