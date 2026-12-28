import { describe, expect, it } from 'vitest'
import { act, battleOf, enter, runOf, veteran } from '../../../tests/fixtures/play.ts'
import { loadContent } from '../../data/load.ts'
import type { Save } from '../../data/saveSchema.ts'
import { at } from '../../game/array.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { isPassiveSkill } from '../../game/party.ts'
import { canInterrupt, nextTickMs, startPlayback } from './playback.ts'
import { buildTimeline } from './timeline.ts'

const ctx = createGameContext(await loadContent(), BALANCE)
const evolved = at(BALANCE.expTable, BALANCE.party.evolveLevel - 1)

// 同じ戦闘で、攻撃・短縮・回復・復活にそれぞれ有効な相手を用意する。
function setup(caster: string, exp = 0, rngState = 0): Save {
  const friend = caster === 'kinokon-forest' ? 'piyokoro-forest' : 'kinokon-forest'
  const fainted = caster === 'mokomoko-forest' ? 'donguri-forest' : 'mokomoko-forest'
  const base = veteran(exp, [friend, caster, fainted])
  const save = enter(
    { ...base, progress: { ...base.progress, clearedAreaIds: ['forest', 'cave', 'ruins'] } },
    ctx,
  )
  const run = runOf(save)
  const genre = ctx.index.monsterById.get(friend)?.favorite
  if (!genre) throw new Error(friend)
  const chain = ctx.index.monsterById.get(caster)?.skill === 'chain'
  return {
    ...save,
    run: {
      ...run,
      rngState,
      members: run.members.map((m) => ({
        ...m,
        hp: m.id === fainted ? 0 : 1,
        cooldown: m.id === friend ? 3 : 0,
      })),
      spellCooldowns: { mamorinotate: 4 },
      battle: {
        ...battleOf(save),
        genreOptions: [
          { genre: chain ? genre : 'sansu', stars: 1 },
          { genre: 'sports', stars: 4 },
        ],
      },
    },
  }
}

function cast(before: Save, caster: string) {
  const after = act(before, { type: 'useSkill', companionId: caster }, ctx)
  return buildTimeline(before, after, ctx)
}

describe('仲間が使ったスキルの演出', () => {
  it.each([0, evolved])('経験値%iで戦闘中の42技がそれぞれ発動時に一度だけ出る', (exp) => {
    const names = new Set<string>()
    for (const [id, pair] of Object.entries(BALANCE.allyArts)) {
      if (isPassiveSkill(pair.family)) continue
      const cues = cast(setup(id, exp), id)
      const art = exp === 0 ? pair.before : pair.after
      expect(
        cues.filter((c) => c.ally),
        id,
      ).toHaveLength(1)
      expect(cues[0], id).toMatchObject({ kind: 'skill', ally: { caster: id, name: art.n } })
      names.add(art.n)
    }
    expect(names.size).toBe(42)
  })
  it.each([
    [0, 'double'],
    [1, 'starUp'],
  ] as const)('びっくり箱は乱数%iで引いた%sだけを示す', (seed, result) => {
    const id = 'nikoperi-toyland'
    expect(cast(setup(id, 0, seed), id)[0]?.ally).toMatchObject({
      surprise: result,
      spellBoost: true,
    })
  })
  it('応援は待ちの減った子だけを照らし、起こすは気絶していた子を照らす', () => {
    const cheer = 'hoshikujaku-observatory'
    expect(cast(setup(cheer), cheer)[0]?.ally?.recipientIndices).toEqual([0])
    const wake = Object.keys(BALANCE.allyArts).find(
      (id) => BALANCE.allyArts[id]?.before.n === '起こす',
    )
    if (!wake) throw new Error('起こす')
    expect(cast(setup(wake), wake)[0]?.ally?.recipientIndices).toEqual([2])
  })
  it('演出したジャンルは実際に入れ替わった札・★が変化した札だけ', () => {
    const id = 'watapaka-festival'
    const before = setup(id, evolved)
    const after = act(before, { type: 'useSkill', companionId: id }, ctx)
    const genres = battleOf(after).genreOptions.map((o) => o.genre)
    expect(buildTimeline(before, after, ctx)[0]?.ally?.genres).toEqual(genres)
  })
  it('旧仕様のままの戦闘では新しい個別技の絵を載せない', () => {
    const id = 'mokomoko-forest'
    const initial = setup(id)
    const old = cast({ ...initial, run: { ...runOf(initial), legacySkills: true } }, id)
    expect(old[0]?.kind).toBe('skill')
    expect(old[0]?.ally).toBeUndefined()
  })
  it('倍速と演出中の入力を維持し、途中再開で再発動しない', () => {
    const id = 'kinokon-forest'
    const before = setup(id)
    const after = act(before, { type: 'useSkill', companionId: id }, ctx)
    const normal = buildTimeline(before, after, ctx)
    const fast = buildTimeline(before, after, ctx, true)
    const start = startPlayback('test', 0)
    expect(nextTickMs(start, at(normal, 0), false)).toBe(nextTickMs(start, at(fast, 0), false) * 2)
    expect(canInterrupt(normal, 0)).toBe(true)
    expect(buildTimeline(null, after, ctx)).toEqual([])
  })
})
