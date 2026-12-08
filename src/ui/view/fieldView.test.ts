// 道中の判断（M10 の D2）

import { describe, expect, it } from 'vitest'
import type { Area, ArtCatalog } from '../../data/schema.ts'
import { fieldSceneFor, walkLineIndex } from './fieldView.ts'

const field = (n: number) => ({
  kind: 'field' as const,
  aspect: 0.5625,
  vanish: [0.5, 0.5] as [number, number],
  encounter: [0.7, 0.5] as [number, number],
  name: n,
})
const catalog: ArtCatalog = {
  monsters: {},
  backdrops: Object.fromEntries(
    [1, 2, 3, 4].map((n) => {
      const { name: _n, ...b } = field(n)
      return [`f${n}`, b]
    }),
  ),
}
const area = (fields: string[]): Area => ({
  id: 'forest',
  order: 1,
  name: 'もり',
  theme: ['ikimono'],
  stageCount: 4,
  monsterIds: ['a'],
  bossId: 'b',
  art: { field: fields },
})

describe('fieldSceneFor', () => {
  const four = area(['f1', 'f2', 'f3', 'f4'])
  it('森（ザコ4・絵4）：入口 → 小川 → こけ → こけ（夕暮れ）→ ボスの手前', () => {
    const scenes = [0, 1, 2, 3, 4].map((i) => fieldSceneFor(four, i, catalog))
    expect(scenes.map((s) => [s.name, s.dusk, s.boss])).toEqual([
      ['f1', false, false],
      ['f2', false, false],
      ['f3', false, false],
      ['f3', true, false],
      ['f4', false, true],
    ])
  })

  it('絵が1枚なら全部その絵、0枚・エリアなしなら絵なし', () => {
    const one = area(['f2'])
    expect([0, 3, 4].map((i) => fieldSceneFor(one, i, catalog).name)).toEqual(['f2', 'f2', 'f2'])
    expect(fieldSceneFor(area([]), 0, catalog)).toMatchObject({ name: null, backdrop: null })
    expect(fieldSceneFor(undefined, 0, catalog).name).toBeNull()
  })

  it('art.json にない絵は絵なし', () => {
    expect(fieldSceneFor(area(['nai']), 0, catalog).name).toBeNull()
  })
})

describe('walkLineIndex', () => {
  it('進み具合で順に選ぶ', () => {
    expect([0, 1, 2, 3].map(walkLineIndex)).toEqual([0, 1, 2, 0])
  })
})
