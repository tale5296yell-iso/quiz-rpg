import { describe, expect, it } from 'vitest'
import { veteran } from '../../../tests/fixtures/play.ts'
import { loadContent } from '../../data/load.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { companionRoster, rosterPosition, rosterRows, swipePage } from './companionRoster.ts'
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
    for (const skills of [false, true]) {
      it(`全員を一度ずつ表示し、編成の位置と順序を守る ${level} / ${skills}`, () => {
        const { team, pages, jumps } = companionRoster(view, party, null, level, skills)
        expect(team.map((c) => c.id)).toEqual(party)
        const cards = pages.flatMap((p) => p.cards)
        const ids = [...team, ...cards].map((c) => c.id)
        expect(ids).toHaveLength(view.count)
        expect(new Set(ids).size).toBe(ids.length)
        for (const { page, label } of jumps) {
          expect(pages[page]?.start).toBe(0)
          expect(pages[page]?.label).toBe(label)
        }
        if (level) expect(cards[0]?.id).toBe('yotsuban-forest')
        for (const page of pages) {
          expect(page.cards.length).toBeLessThanOrEqual(skills ? 10 : 9)
          if (!level) expect(new Set(page.cards.map((c) => c.area.id)).size).toBe(1)
        }
      })
    }
  it('絞り込みでも編成を動かさず、控えだけをまとめる', () => {
    for (const level of [false, true]) {
      const selected = new Set(['yotsuban-forest', 'kinokon-forest'])
      const { team, pages } = companionRoster(view, party, selected, level, false)
      expect(team.map((c) => c.id)).toEqual(party)
      expect(pages.flatMap((p) => p.cards.map((c) => c.id))).toEqual(['yotsuban-forest'])
      expect(companionRoster(view, party, new Set(), level, false).pages).toEqual([])
    }
  })
  it('表示を切り替えても、開いていた子を含むページへ戻る', () => {
    const before = companionRoster(view, party, null, false, false)
    const after = companionRoster(view, party, null, false, true)
    for (const p of before.pages) {
      const id = p.cards[0]?.id
      expect(after.pages[rosterPosition(after.pages, id)]?.cards.some((c) => c.id === id)).toBe(
        true,
      )
    }
    expect(rosterPosition([], undefined)).toBe(0)
  })
  it('横に払うときだけ移動する', () => {
    expect([swipePage(-56, 4), swipePage(56, 10), swipePage(57, -90), swipePage(12, 2)]).toEqual([
      1, -1, 0, 0,
    ])
  })
  it('使える高さに合わせて表示行を減らし、控え全員をページに分ける', () => {
    expect([
      rosterRows(230, false),
      rosterRows(240, false),
      rosterRows(242, true),
      rosterRows(330, true),
    ]).toEqual([2, 3, 3, 5])
    expect(rosterRows(320, true, true)).toBe(3)
    for (const rows of [2, 3, 4]) {
      const { pages, team } = companionRoster(view, party, null, false, true, rows)
      expect(pages.every((p) => p.cards.length <= rows * 2)).toBe(true)
      expect(pages.flatMap((p) => p.cards).length + team.length).toBe(view.count)
    }
  })
})
