import { describe, expect, it } from 'vitest'
import { veteran } from '../../../tests/fixtures/play.ts'
import { loadContent } from '../../data/load.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { companionRoster } from './companionRoster.ts'
import { companionsView } from './companionsView.ts'

const ctx = createGameContext(await loadContent(), BALANCE)
const party = ['kumagon-forest', 'kinokon-forest']
const save = veteran(0, [...ctx.index.rankById.keys()])
const view = companionsView(
  {
    ...save,
    progress: {
      ...save.progress,
      party,
      companions: save.progress.companions.map((card) => ({
        ...card,
        exp: card.id === 'yotsuban-forest' ? 1000 : 0,
      })),
    },
  },
  ctx,
)

describe('仲間一覧', () => {
  for (const level of [false, true])
    it(`全員を一度ずつ表示し、編成の位置と順序を守る level=${level}`, () => {
      const { team, groups, cards, range } = companionRoster(view, party, null, level)
      expect(range).toBe(groups[0])
      expect(range.label).toBe(level ? 'すべてのレベル' : 'すべてのエリア')
      expect(team.map((c) => c.id)).toEqual(party)
      expect(cards).toEqual(groups.slice(1).flatMap((g) => g.cards))
      const ids = [...team, ...cards].map((c) => c.id)
      expect(ids).toHaveLength(view.count)
      expect(new Set(ids).size).toBe(ids.length)
      expect(new Set(groups.map((g) => g.label)).size).toBe(groups.length)
      expect(groups.slice(1).some((g) => g.cards.length > 9)).toBe(true)
      if (level) expect(cards[0]?.id).toBe('yotsuban-forest')
      for (const g of groups.slice(1)) {
        const keys = g.cards.map((c) => (level ? Math.floor((c.level - 1) / 5) : c.area.id))
        expect(new Set(keys).size).toBe(1)
      }
    })
  for (const level of [false, true]) {
    it(`範囲を変えても検索条件を維持し、編成は重ねない level=${level}`, () => {
      const all = companionRoster(view, party, null, level)
      const first = all.groups[1]
      const last = all.groups.at(-1)
      const a = first?.cards[0]
      const b = last?.cards[0]
      if (!first || !last || !a || !b || first === last) throw new Error('範囲の異なる仲間が必要')
      const selected = new Set([a.id, b.id, 'kinokon-forest'])
      const filtered = companionRoster(view, party, selected, level)
      expect(filtered.team.map((c) => c.id)).toEqual(party)
      expect(filtered.cards.map((c) => c.id)).toEqual([a.id, b.id])
      expect(filtered.count).toBe(3)
      expect(filtered.scope).toBeUndefined()
      const limited = companionRoster(view, party, selected, level, first.label)
      expect(limited.cards).toEqual([a])
      expect(limited.count).toBe(2)
      expect(limited.scope?.has(a.id)).toBe(true)
      expect(limited.scope?.has(b.id)).toBe(false)
      expect(limited.scope?.has('kinokon-forest')).toBe(true)
      const empty = companionRoster(view, party, new Set([b.id]), level, first.label)
      expect(empty.cards).toEqual([])
      expect(empty.count).toBe(0)
      expect(empty.range.label).toBe(first.label)
      expect(companionRoster(view, party, selected, level, all.range.label).cards).toEqual(
        filtered.cards,
      )
    })
  }

  it('控えがいないときは範囲を選ばせない', () => {
    const empty = companionRoster({ ...view, groups: [] }, [], null, false)
    expect(empty.groups).toHaveLength(1)
    expect(empty.cards).toEqual([])
  })
})
