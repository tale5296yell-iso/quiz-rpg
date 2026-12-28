import { describe, expect, it } from 'vitest'
import { enter, runOf, veteran } from '../../../tests/fixtures/play.ts'
import { findBareKanji, parseFurigana, toPlainText } from '../../data/furigana.ts'
import { loadContent } from '../../data/load.ts'
import { at } from '../../game/array.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { companionsView } from './companionsView.ts'

const ctx = createGameContext(await loadContent(), BALANCE)
const ids = [...ctx.index.rankById.keys()]
const target = at(BALANCE.expTable, BALANCE.party.evolveLevel - 1)
function cards(exp: number, visits: number) {
  const save = veteran(exp, ids)
  return companionsView(
    {
      ...save,
      progress: {
        ...save.progress,
        companions: save.progress.companions.map((c) => ({ ...c, visits })),
      },
    },
    ctx,
  ).groups.flatMap((g) => g.cards)
}
describe('仲間の進化を同じ仲良しの段で比べる', () => {
  it('旧ステージの中断中は旧スキルの待ち回数と残りHPを保つ', () => {
    const save = enter(veteran(target - 1, ['kinokon-forest']), ctx)
    const run = runOf(save)
    const [card] = companionsView(
      {
        ...save,
        run: { ...run, legacySkills: true, members: run.members.map((m) => ({ ...m, hp: 0 })) },
      },
      ctx,
    ).groups.flatMap((g) => g.cards)
    expect(card?.currentHp).toBe(0)
    expect(card?.skillEvery).toBe(4)
    const growth = toPlainText(card?.skillGrowth ?? '')
    expect(growth).toContain('正解 3回で たまる')
    expect(growth).not.toContain('正解 4回')
  })
  it.each([1, BALANCE.bond.star2Visits, BALANCE.bond.star3Visits])(
    '来た回数 %i で進化前後の差を示し、現在の正解数を重ねない',
    (visits) => {
      const before = cards(target - 1, visits)
      const after = cards(target, visits)
      expect(after).toHaveLength(ids.length)
      expect(new Set(after.map((c) => c.skillName)).size).toBe(46)
      expect(after.every((c) => c.evolved && c.level === c.evolutionLevel)).toBe(true)
      expect(before.every((c) => !c.evolved && c.level === c.evolutionLevel - 1)).toBe(true)
      for (const [index, old] of before.entries()) {
        const next = at(after, index)
        expect(next.id).toBe(old.id)
        if (old.skillEvery === next.skillEvery) {
          expect(old.skillGrowth, old.id).toBe(next.skillGrowth)
          continue
        }
        const will = toPlainText(old.skillGrowth)
        const did = toPlainText(next.skillGrowth)
        const future = `正解 ${next.skillEvery}回で たまる`
        const past = `進化前は 正解 ${old.skillEvery}回`
        expect(will, old.id).toContain(future)
        expect(will, old.id).not.toContain(`正解 ${old.skillEvery}回`)
        expect(did, old.id).toContain(past)
        expect(did, old.id).not.toContain(`正解 ${next.skillEvery}回`)
        expect(will.replace(future, ''), old.id).toBe(did.replace(past, ''))
      }
      for (const card of [...before, ...after]) {
        expect(card.skillGrowth, card.id).toBeTruthy()
        const parsed = parseFurigana(card.skillGrowth)
        expect(parsed.ok && findBareKanji(parsed.segs), card.id).toEqual([])
      }
    },
  )
  it('同名の2倍も、長く効く子と早く使える子を区別する', () => {
    const group = cards(target, 1)
    const kin = group.find((c) => c.id === 'kinokon-forest')
    expect(toPlainText(kin?.skillGrowth ?? '')).toBe('効果 1問 → 2問')
    expect(
      group.some(
        (c) =>
          c.skillName === kin?.skillName &&
          c.skillEvery === 2 &&
          toPlainText(c.skillGrowth) === '進化前は 正解 3回',
      ),
    ).toBe(true)
  })
  it('仲良しの短縮が下限に届いているときは、最大HPへの切り替えを示す', () => {
    const one = cards(target, 1)
    const two = cards(target, BALANCE.bond.star2Visits)
    const id = 'kumagon-forest'
    expect(toPlainText(one.find((c) => c.id === id)?.skillGrowth ?? '')).toBe('進化前は 正解 3回')
    expect(toPlainText(two.find((c) => c.id === id)?.skillGrowth ?? '')).toContain('最大HP')
  })
})
