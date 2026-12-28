import { describe, expect, it } from 'vitest'
import { enter, runOf, veteran } from '../../../tests/fixtures/play.ts'
import { toPlainText } from '../../data/furigana.ts'
import { loadContent } from '../../data/load.ts'
import { at } from '../../game/array.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { emptyFilter, matches, type SearchFilter, searchEntries } from './companionSearch.ts'
import { companionsView } from './companionsView.ts'
import { partyPickView } from './stageView.ts'

const ctx = createGameContext(await loadContent(), BALANCE)
const forest = at(ctx.content.areas, 0)
const all = veteran(0, [...ctx.index.rankById.keys()])
const cards = companionsView(all, ctx).groups.flatMap((group) => group.cards)
const entries = searchEntries(cards, ctx)

function find(filters: Partial<SearchFilter>) {
  const filter = { ...emptyFilter(), ...filters }
  return entries.filter((entry) => matches(entry, filter))
}

describe('仲間一覧と編成の検索', () => {
  it('所持している仲間だけを、画面から渡された順のまま返す', () => {
    const ids = ['yotsuban-forest', 'kinokon-forest', 'kumagon-forest']
    const save = veteran(0, ids)
    const picks = partyPickView(save, forest, 0, null, ctx).list
    const owned = companionsView(save, ctx).groups.flatMap((group) => group.cards)
    const list = searchEntries(picks, ctx)
    expect(list).toEqual(searchEntries(owned, ctx))
    expect(list.map((x) => x.id)).toEqual(ids)
    expect(list.map((x) => x.kind)).toEqual(['rare', 'normal', 'boss'])
    expect(list.filter((x) => matches(x, { ...emptyFilter(), roles: [2] }))).toEqual([])
    expect(searchEntries([], ctx)).toEqual([])
  })

  it('全46技を分類し、複数の役割を選んでも同じ仲間を重ねて数えない', () => {
    const roles = [0, 1, 2, 3, 4, 5]
    expect(find({})).toHaveLength(220)
    expect(new Set(entries.map((x) => x.skill)).size).toBe(46)
    expect(find({ roles })).toEqual(entries)
    expect(roles.map((r) => find({ roles: [r] }).length)).toEqual([83, 54, 12, 38, 24, 16])
    expect(find({ roles: [0, 1] })).toHaveLength(83 + 54 - 3)
    expect(find({ q: '星の守り' }).map((x) => x.roles)).toEqual([
      [0, 1],
      [0, 1],
      [0, 1],
    ])
    expect(at(find({ q: 'びっくり箱' }), 0).roles).toEqual([0, 3])
  })

  it('HP回復と復活を分け、HP回復は短縮からも探せる', () => {
    const heals = find({ roles: [2], skill: 'heal' })
    const revives = find({ roles: [2], skill: 'revive' })
    expect(heals).toHaveLength(3)
    expect(heals.every((x) => x.roles.includes(3))).toBe(true)
    expect(new Set(heals.map((x) => toPlainText(x.skill)))).toEqual(
      new Set(['傘のしずく', '湯けむり']),
    )
    expect(revives).toHaveLength(9)
    expect(new Set(revives.map((x) => toPlainText(x.skill)))).toEqual(
      new Set(['起こす', '囲炉裏端']),
    )
  })

  it('仲間の名前・技名の表記と読みを、ひらがな・カタカナ・半角でも探せる', () => {
    for (const q of ['ながれりす', 'ﾅｶﾞﾚ ﾘｽ', '流れ星', 'ナガレ・ボシ', 'ながれぼし']) {
      expect(find({ q }).map((x) => x.id)).toEqual(['nagarerisu-observatory'])
    }
    expect(find({ q: 'まおう' }).map((x) => x.id)).toEqual(['maou-castle'])
    expect(find({ q: '魔王' })).toEqual(find({ q: 'まおう' }))
    expect(find({ q: 'ｷﾉｺ' }).map((x) => x.id)).toContain('kinokon-forest')
    expect(find({ q: '{' })).toHaveLength(0)
  })

  it('「にばい」の部分一致と、技の選択による完全一致を区別する', () => {
    const doubles = find({ q: 'にばい' })
    expect(doubles).toHaveLength(29)
    expect(find({ q: 'にば' })).toEqual(doubles)
    expect(find({ q: '２倍' })).toEqual(doubles)
    expect(find({ q: '２ﾊﾞｲ' })).toEqual(doubles)
    const skill = at(doubles, 0).skill
    expect(toPlainText(skill)).toBe('2倍')
    expect(find({ roles: [0], skill })).toEqual(
      doubles.filter((x) => toPlainText(x.skill) === '2倍'),
    )
  })

  it('得意ジャンル、エリア、種類、進化はほかの条件とすべて組み合わせる', () => {
    const filters = { roles: [2], skill: 'heal', genre: 'tabemono', kind: 'normal', evo: 'before' }
    expect(find(filters).map((x) => x.id)).toEqual(['yuzaru-snow'])
    expect(find({ ...filters, area: forest.name })).toHaveLength(0)
    expect(find({ ...filters, kind: 'rare' })).toHaveLength(0)
    expect(find({ ...filters, evo: 'after' })).toHaveLength(0)
    const exp = at(BALANCE.expTable, BALANCE.party.evolveLevel - 1)
    const picks = partyPickView(veteran(exp, ['yuzaru-snow']), forest, 0, null, ctx).list
    const entry = at(searchEntries(picks, ctx), 0)
    expect(matches(entry, { ...emptyFilter(), ...filters, area: entry.area, evo: 'after' })).toBe(
      true,
    )
  })
})

it('旧ステージが残る間は新しい回復効果を検索に出さない', () => {
  const save = enter(veteran(0, ['yuzaru-snow', 'kasakurage-cave']), ctx)
  const legacy = { ...save, run: { ...runOf(save), legacySkills: true as const } }
  const picks = partyPickView(legacy, forest, 0, null, ctx).list
  const owned = companionsView(legacy, ctx).groups.flatMap((g) => g.cards)
  for (const list of [picks, owned]) {
    const rows = searchEntries(list, ctx)
    expect(rows).toHaveLength(2)
    for (const row of rows) {
      expect(row.roles).toEqual([3])
      expect(row.recovery).toBeNull()
    }
  }
})
