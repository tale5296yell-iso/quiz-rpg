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
      const { team, groups } = companionRoster(view, party, null, level)
      expect(team.map((c) => c.id)).toEqual(party)
      const cards = groups.flatMap((g) => g.cards)
      const ids = [...team, ...cards].map((c) => c.id)
      expect(ids).toHaveLength(view.count)
      expect(new Set(ids).size).toBe(ids.length)
      expect(new Set(groups.map((g) => g.label)).size).toBe(groups.length)
      expect(groups.some((g) => g.cards.length > 9)).toBe(true)
      if (level) expect(cards[0]?.id).toBe('yotsuban-forest')
      for (const g of groups) {
        const keys = g.cards.map((c) => (level ? Math.floor((c.level - 1) / 5) : c.area.id))
        expect(new Set(keys).size).toBe(1)
      }
    })
  it('絞り込みでも編成を動かさず、控えだけをまとめる', () => {
    for (const level of [false, true]) {
      const selected = new Set(['yotsuban-forest', 'kinokon-forest'])
      const { team, groups } = companionRoster(view, party, selected, level)
      expect(team.map((c) => c.id)).toEqual(party)
      expect(groups.flatMap((p) => p.cards.map((c) => c.id))).toEqual(['yotsuban-forest'])
      expect(companionRoster(view, party, new Set(), level).groups).toEqual([])
    }
  })
})
