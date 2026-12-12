// 図鑑の画面（M10 の D10・C6）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { veteran } from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { areaZakoIds } from '../../game/stages.ts'
import { zukanAreas } from './zukanView.ts'

const ctx = fixtureContext('full')

describe('zukanAreas', () => {
  const area = ctx.content.areas[0]
  if (area === undefined) throw new Error('エリアがありません')
  const [first, second] = areaZakoIds(area)
  if (first === undefined || second === undefined) throw new Error('ザコがいません')
  const save: Save = {
    ...veteran(),
    bestiary: {
      [first]: { status: 'met', defeated: 2, favoriteKnown: false },
      [second]: { status: 'weaknessKnown', defeated: 1, favoriteKnown: false },
    },
  }
  const [forest] = zukanAreas(ctx.content.areas, ctx.index.monsterById, save)

  it('埋まり具合（ボスを含む）と並び（ザコ → ボス）', () => {
    expect(forest?.total).toBe(areaZakoIds(area).length + 1)
    expect(forest?.met).toBe(2)
    expect(forest?.weaknessKnown).toBe(1)
    expect(forest?.entries.at(-1)).toMatchObject({ isBoss: true, state: 'unseen' })
  })

  it('説明文と弱点は、弱点が分かった後だけ（5.5）', () => {
    const met = forest?.entries.find((e) => e.monster.id === first)
    const known = forest?.entries.find((e) => e.monster.id === second)
    expect(met).toMatchObject({ state: 'met', weakness: null, description: null, defeated: 2 })
    expect(known?.state).toBe('weaknessKnown')
    expect(known?.weakness).toBe(known?.monster.weakness)
    expect(known?.description).toBe(known?.monster.description)
  })
})

describe('仲間の印（いその要望 2026-12-12）', () => {
  it('仲間になっている子だけに印が付き、見出しの数はレアも入れて数える', () => {
    const [forest] = zukanAreas(ctx.content.areas, ctx.index.monsterById, veteran())
    const all = [...(forest?.entries ?? []), ...(forest?.rare ?? [])]
    const owned = veteran().progress.companions.map((c) => c.id)
    const mates = all.filter((e) => e.isMate).map((e) => e.monster.id)
    expect(mates).toEqual(all.map((e) => e.monster.id).filter((id) => owned.includes(id)))
    expect(forest?.mates).toBe(mates.length)
    expect(forest?.mateTotal).toBe(all.length)
  })
})

describe('まだ行けないエリア（M16 の実装レビュー）', () => {
  const forest = ctx.content.areas[0]
  if (forest === undefined) throw new Error('エリアがありません')
  const { tutorialMonsterId: _t, ...rest } = forest
  const areas = [forest, { ...rest, id: 'cave', order: 2, name: 'どうくつ' }]

  it('前のエリアをクリアするまで、次のエリアのページは出さない', () => {
    const before = zukanAreas(areas, ctx.index.monsterById, veteran())
    expect(before.map((a) => a.area.id)).toEqual(['forest'])
    const cleared: Save = {
      ...veteran(),
      progress: { ...veteran().progress, clearedAreaIds: ['forest'] },
    }
    expect(zukanAreas(areas, ctx.index.monsterById, cleared).map((a) => a.area.id)).toEqual([
      'forest',
      'cave',
    ])
  })
})
