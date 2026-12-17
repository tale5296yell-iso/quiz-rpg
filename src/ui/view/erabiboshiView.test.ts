// えらびぼし の選ぶ窓（M27 の D3）：2段の中身と、閉じる場面。押せないときの理由。

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { act, battleOf, choose, enter, runOf, veteran } from '../../../tests/fixtures/play.ts'
import type { GenreOption, Save } from '../../data/saveSchema.ts'
import { erabiboshiGenres, erabiboshiOptions } from '../../game/spells.ts'
import { say } from '../../text/entry.ts'
import { SKILL_BATTLE } from '../../text/partySkills.ts'
import { battleView } from './battleView.ts'
import { erabiboshiPickerView } from './erabiboshiView.ts'

const ctx = fixtureContext('full')
const PARTY = ['kinokon-forest', 'mokomoko-forest', 'donguri-forest']

function ready(clears = 8): Save {
  const v = veteran(0, PARTY)
  const save: Save = {
    ...v,
    progress: {
      ...v.progress,
      clearedAreaIds: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].slice(0, clears),
    },
  }
  return enter(save, ctx, 4)
}

function withOptions(save: Save, genreOptions: GenreOption[]): Save {
  return { ...save, run: { ...runOf(save), battle: { ...battleOf(save), genreOptions } } }
}

describe('erabiboshiPickerView', () => {
  it('1段目は今の候補（並びのまま、★・番号つき）', () => {
    const save = ready()
    const view = erabiboshiPickerView(save, null, ctx)
    expect(view?.stage).toBe('from')
    if (view?.stage !== 'from') return
    const options = battleOf(save).genreOptions
    expect(view.slots.map((s) => s.genre)).toEqual(options.map((o) => o.genre))
    expect(view.slots.map((s) => s.stars)).toEqual(options.map((o) => o.stars ?? null))
    expect(view.slots.map((s) => s.index)).toEqual([0, 1, 2, 3])
  })

  it('2段目は選んだ枠と、今の候補に無いジャンル。★は替えたら付く★（ロジックと同じ）', () => {
    const save = ready()
    const view = erabiboshiPickerView(save, 2, ctx)
    expect(view?.stage).toBe('to')
    if (view?.stage !== 'to') return
    expect(view.from.index).toBe(2)
    expect(view.from.genre).toBe(battleOf(save).genreOptions[2]?.genre)
    expect(view.genres.map((g) => g.genre)).toEqual(erabiboshiGenres(save, ctx))
    for (const g of view.genres) {
      expect(g.stars).toBe(erabiboshiOptions(save, 2, g.genre, ctx)?.[2]?.stars ?? null)
    }
    // 範囲の外の番号は1段目
    expect(erabiboshiPickerView(save, 9, ctx)?.stage).toBe('from')
  })

  it('分かっている弱点に「弱点」の印（色だけで示さない）', () => {
    const save = ready()
    const monster = ctx.index.monsterById.get(battleOf(save).monsterId)
    if (monster === undefined) throw new Error('敵がいません')
    const others = erabiboshiGenres(save, ctx).filter((g) => g !== monster.weakness)
    const plain = withOptions(
      save,
      battleOf(save)
        .genreOptions.filter((o) => o.genre !== monster.weakness)
        .concat(others.map((genre): GenreOption => ({ genre })))
        .slice(0, 4),
    )
    const known: Save = {
      ...plain,
      bestiary: {
        ...plain.bestiary,
        [monster.id]: { status: 'weaknessKnown', defeated: 0, favoriteKnown: false },
      },
    }
    const view = erabiboshiPickerView(known, 0, ctx)
    if (view?.stage !== 'to') throw new Error('2段目ではありません')
    expect(view.genres.filter((g) => g.isWeakness).map((g) => g.genre)).toEqual([monster.weakness])
    const hidden = erabiboshiPickerView(plain, 0, ctx)
    if (hidden?.stage !== 'to') throw new Error('2段目ではありません')
    expect(hidden.genres.some((g) => g.isWeakness)).toBe(false)
  })

  it('使えない場面（覚えていない・出題中・使った後・呼べるジャンルが無い）では null（窓を閉じる）', () => {
    expect(erabiboshiPickerView(ready(7), null, ctx)).toBeNull()
    const save = ready()
    expect(erabiboshiPickerView(choose(save, ctx), null, ctx)).toBeNull()
    const genre = erabiboshiGenres(save, ctx)[0]
    if (genre === undefined) throw new Error('前提が合いません')
    const used = act(save, { type: 'castSpell', spell: 'erabiboshi', index: 0, genre }, ctx)
    expect(erabiboshiPickerView(used, null, ctx)).toBeNull()
    const all = withOptions(
      save,
      ctx.index.availableGenres.map((g): GenreOption => ({ genre: g })),
    )
    expect(erabiboshiPickerView(all, null, ctx)).toBeNull()
  })

  it('押せない理由：呼べるジャンルが無い・出題中', () => {
    const save = ready()
    const all = withOptions(
      save,
      ctx.index.availableGenres.map((g): GenreOption => ({ genre: g })),
    )
    const reason = (s: Save) =>
      battleView(s, ctx)?.spells.find((b) => b.spell === 'erabiboshi')?.reason ?? null
    expect(reason(all)).toBe(say(SKILL_BATTLE.reasonNoOtherGenre))
    expect(reason(save)).toBeNull()
    expect(reason(choose(save, ctx))).not.toBeNull()
  })
})
