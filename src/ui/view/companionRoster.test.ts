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
  it('編成順に先頭へ移し、エリア別の一覧に同じ子を重ねない', () => {
    const groups = companionRoster(view, party, null, false)
    expect(groups[0]?.cards.map((c) => c.id)).toEqual(party)
    const ids = groups.flatMap((g) => g.cards.map((c) => c.id))
    expect(ids).toHaveLength(view.count)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('絞り込みの後に空になった編成とエリアは表示しない', () => {
    const selected = new Set(['yotsuban-forest'])
    const groups = companionRoster(view, party, selected, false)
    expect(groups).toHaveLength(1)
    expect(groups[0]?.area?.id).toBe('forest')
    expect(groups[0]?.cards.map((c) => c.id)).toEqual([...selected])
    for (const level of [true, false])
      expect(companionRoster(view, party, new Set(), level)).toEqual([])
  })
  it('レベル順は編成を区別せず高い順に並べ、編成中の印を残す', () => {
    const groups = companionRoster(
      view,
      party,
      new Set(['yotsuban-forest', 'kinokon-forest']),
      true,
    )
    expect(groups).toHaveLength(1)
    expect(groups[0]?.cards.map((c) => [c.id, c.inParty])).toEqual([
      ['yotsuban-forest', false],
      ['kinokon-forest', true],
    ])
  })
})
