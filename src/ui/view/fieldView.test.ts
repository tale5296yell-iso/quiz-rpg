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
/** ステージごとの道の絵（undefined なら絵なし）。どのステージもザコ2体 */
const area = (fields: (string | undefined)[]): Area => ({
  id: 'forest',
  order: 1,
  name: 'もり',
  theme: ['ikimono'],
  stages: fields.map((field) =>
    field === undefined
      ? {
          zakoCount: 2,
          monsterIds: ['a'],
          missions: [
            { kind: 'noMiss' },
            { kind: 'quick', questions: 9 },
            { kind: 'combo', combo: 2 },
          ],
        }
      : {
          zakoCount: 2,
          monsterIds: ['a'],
          missions: [
            { kind: 'noMiss' },
            { kind: 'quick', questions: 9 },
            { kind: 'combo', combo: 2 },
          ],
          field,
        },
  ),
  bossId: 'b',
})

describe('fieldSceneFor（M13 の D1：道の絵はステージの field）', () => {
  // 森：入口 → 小川 → 小川（夕暮れ）→ こけ → ボスの手前
  const forest = area(['f1', 'f2', 'f2', 'f3', 'f4'])
  it('ステージの中では同じ絵。前のステージと同じ絵なら夕暮れ', () => {
    const scenes = [0, 1, 2, 3, 4].map((stage) => fieldSceneFor(forest, stage, 1, catalog))
    expect(scenes.map((s) => [s.name, s.dusk, s.boss])).toEqual([
      ['f1', false, false],
      ['f2', false, false],
      ['f2', true, false],
      ['f3', false, false],
      ['f4', false, false],
    ])
    expect(fieldSceneFor(forest, 0, 0, catalog).name).toBe('f1')
  })

  it('最後のステージでザコを全部倒したらボスの手前（夕暮れは重ねない）', () => {
    expect(fieldSceneFor(forest, 4, 2, catalog)).toMatchObject({
      name: 'f4',
      boss: true,
      dusk: false,
    })
    // 最後でないステージでは、ザコを全部倒してもボスではない
    expect(fieldSceneFor(forest, 1, 2, catalog).boss).toBe(false)
  })

  it('絵のないステージ・エリアなし・art.json にない絵は、絵なし', () => {
    expect(fieldSceneFor(area([undefined]), 0, 0, catalog)).toMatchObject({
      name: null,
      backdrop: null,
    })
    expect(fieldSceneFor(undefined, 0, 0, catalog).name).toBeNull()
    expect(fieldSceneFor(area(['nai']), 0, 0, catalog).name).toBeNull()
  })
})

describe('walkLineIndex', () => {
  it('進み具合で順に選ぶ', () => {
    expect([0, 1, 2, 3].map(walkLineIndex)).toEqual([0, 1, 2, 0])
  })
})
