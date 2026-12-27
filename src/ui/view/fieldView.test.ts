// 道中の判断（M10 の D2、M15 の D7：倒すたびに道が進む）

import { describe, expect, it } from 'vitest'
import { loadContent } from '../../data/load.ts'
import type { Area, ArtCatalog } from '../../data/schema.ts'
import { encounterLineOf, FIELD_AREA, FIELD_SCENE, walkLinesOf } from '../../text/field.ts'
import {
  battleFieldScene,
  FIELD_DEPTH_MAX_STEPS,
  FIELD_DEPTH_STEP,
  fieldDepthScale,
  fieldIndexAt,
  fieldSceneFor,
  walkLineIndex,
} from './fieldView.ts'

const field = {
  kind: 'field' as const,
  aspect: 0.5625,
  vanish: [0.5, 0.5] as [number, number],
  encounter: [0.7, 0.5] as [number, number],
}
const catalog: ArtCatalog = {
  monsters: {},
  backdrops: Object.fromEntries([1, 2, 3, 4].map((n) => [`f${n}`, field])),
}
const missions = [
  { kind: 'noMiss' as const },
  { kind: 'quick' as const, questions: 9 },
  { kind: 'combo' as const, combo: 2 },
]
/** ステージごとの［ザコの数, 道の絵の並び（undefined なら絵なし）］ */
const area = (stages: [number, string[] | undefined][]): Area => ({
  id: 'forest',
  order: 1,
  name: 'もり',
  theme: ['ikimono'],
  stages: stages.map(([zakoCount, fields]) =>
    fields === undefined
      ? { zakoCount, monsterIds: ['a'], missions }
      : { zakoCount, monsterIds: ['a'], missions, fields },
  ),
  bossId: 'b',
})

// 1つのステージに複数の道の絵がある場合も含む、検査用の森
const forest = area([
  [2, ['f1']],
  [2, ['f1', 'f2']],
  [3, ['f2']],
  [3, ['f2', 'f3']],
  [4, ['f3', 'f4']],
])

describe('fieldIndexAt', () => {
  it('i 体目は floor(i × 枚数 ÷ ザコの数)。1枚なら いつも 0', () => {
    expect([0, 1, 2, 3].map((i) => fieldIndexAt(2, 4, i))).toEqual([0, 0, 1, 1])
    expect([0, 1, 2].map((i) => fieldIndexAt(2, 3, i))).toEqual([0, 0, 1])
    expect([0, 1].map((i) => fieldIndexAt(1, 2, i))).toEqual([0, 0])
    // ザコを倒しきった後（ボスの手前）は、最後のザコの絵の番号で止まる
    expect(fieldIndexAt(2, 4, 4)).toBe(1)
  })
})

describe('fieldSceneFor（M15 の D7）', () => {
  it('森の14体とボスの手前：絵が進み、同じ絵が続けば奥へ寄る', () => {
    const scenes = [0, 1, 2, 3, 4].flatMap((stage) =>
      Array.from(
        { length: (forest.stages[stage]?.zakoCount ?? 0) + (stage === 4 ? 1 : 0) },
        (_, i) => fieldSceneFor(forest, stage, i, catalog),
      ),
    )
    expect(scenes.map((s) => [s.name, s.step, s.boss])).toEqual([
      // ステージ1
      ['f1', 0, false],
      ['f1', 1, false],
      // ステージ2
      ['f1', 0, false],
      ['f2', 0, false],
      // ステージ3（道のり 4/14 から）
      ['f2', 0, false],
      ['f2', 1, false],
      ['f2', 2, false],
      // ステージ4
      ['f2', 0, false],
      ['f2', 1, false],
      ['f3', 0, false],
      // ステージ5（道のり 10/14 から）
      ['f3', 0, false],
      ['f3', 1, false],
      ['f4', 0, false],
      ['f4', 1, false],
      // ボスの手前：最後の絵の続きで、夜
      ['f4', 2, true],
    ])
  })

  it('最後でないステージでは、ザコを全部倒してもボスではない', () => {
    expect(fieldSceneFor(forest, 1, 2, catalog).boss).toBe(false)
  })

  it('絵のないステージ・エリアなし・art.json にない絵は、絵なし', () => {
    expect(fieldSceneFor(area([[2, undefined]]), 0, 0, catalog)).toMatchObject({
      name: null,
      backdrop: null,
    })
    expect(fieldSceneFor(undefined, 0, 0, catalog).name).toBeNull()
    expect(fieldSceneFor(area([[2, ['nai']]]), 0, 0, catalog).name).toBeNull()
  })
})

describe('battleFieldScene（M25：ザコ戦の背景は道の絵）', () => {
  it('月夜の飛び石では手前の岸に立つ。道中の出会いの位置はそのまま', () => {
    const name = 'darkforest-field-4'
    const pond = area([[3, [name]]])
    const art = { ...catalog, backdrops: { [name]: field } }
    expect(battleFieldScene(pond, 0, 0, false, art)).toEqual({ name, focusY: 0.93 })
    expect(fieldSceneFor(pond, 0, 0, art).backdrop?.encounter).toEqual([0.7, 0.5])
  })

  it('戦っているザコの道の絵。勝った後は倒した数が増えていても、同じ絵のまま', () => {
    // ステージ2の2体目（f2）。勝つと倒した数が 2 になるが、絵は f2 のまま
    expect(battleFieldScene(forest, 1, 1, false, catalog)).toEqual({
      name: 'f2',
      focusY: 0.5,
    })
    expect(battleFieldScene(forest, 1, 2, true, catalog)?.name).toBe('f2')
    // 最後のステージの最後のザコを倒しても元の絵のまま
    expect(battleFieldScene(forest, 4, 4, true, catalog)).toEqual({
      name: 'f4',
      focusY: 0.5,
    })
    // 修行は最後のステージの絵
    expect(battleFieldScene(forest, null, 0, false, catalog)?.name).toBe('f3')
  })

  it('道の絵がなければ null（戦闘の絵にする）', () => {
    expect(battleFieldScene(area([[2, undefined]]), 0, 0, false, catalog)).toBeNull()
    expect(battleFieldScene(undefined, 0, 0, false, catalog)).toBeNull()
  })
})

describe('fieldDepthScale', () => {
  it('1つごとに少し寄り、上限で止まる', () => {
    expect(fieldDepthScale(0)).toBe(1)
    expect(fieldDepthScale(1)).toBeCloseTo(1 + FIELD_DEPTH_STEP)
    expect(fieldDepthScale(99)).toBeCloseTo(1 + FIELD_DEPTH_MAX_STEPS * FIELD_DEPTH_STEP)
  })
})

describe('walkLineIndex', () => {
  it('砂丘の入り口では日差しと砂の流れを順に見せる', () => {
    const lines = walkLinesOf('ruins')
    expect([1, 2].map((i) => lines[walkLineIndex(i, 0, lines.length, 'ruins-field-1')])).toEqual([
      FIELD_AREA.ruins?.walk4,
      FIELD_AREA.ruins?.walk3,
    ])
  })

  it('同じステージの中では順に、ステージが変わると始まりがずれる（M16 の実機の指摘）', () => {
    expect([1, 2, 3].map((i) => walkLineIndex(i, 0, 7))).toEqual([0, 1, 2])
    expect([1, 2, 3].map((i) => walkLineIndex(i, 1, 7))).toEqual([2, 3, 4])
    expect(walkLineIndex(4, 3, 7)).toBe(2)
    expect(walkLineIndex(1, 0, 0)).toBe(0)
  })
})

it('全ステージの道中文が重複せず、景色ごとの文が実際の進行で使われる', async () => {
  const { areas } = await loadContent()
  const used = new Set<string>()
  for (const area of areas) {
    for (const [stageIndex, stage] of area.stages.entries()) {
      const id = stage.fields?.[0]
      if (!id) continue
      const lines = walkLinesOf(area.id, id)
      const shown = Array.from(
        { length: stage.zakoCount - 1 },
        (_, i) => lines[walkLineIndex(i + 1, stageIndex, lines.length, id)]?.text,
      )
      expect(new Set(shown).size, id).toBe(shown.length)
      expect(shown.filter((line) => line?.includes('{進|すす}')).length, id).toBeLessThanOrEqual(1)
      expect(shown, id).not.toContain(undefined)
      const encounter = encounterLineOf(area.id, id)
      if (FIELD_SCENE[id]) {
        used.add(id)
        for (const entry of Object.values(FIELD_SCENE[id])) {
          expect([...shown, encounter.text], id).toContain(entry.text)
        }
      }
      if (area.id === 'skytemple') expect(shown.join('')).not.toMatch(/鐘.*音/)
      if (id === 'seatemple-field-1') expect(shown.join('')).not.toMatch(/波打.*際.*まで/)
      if (area.id === 'seatemple' && stageIndex > 0) expect(shown.join('')).not.toContain('空気')
      if (id === 'castle-field-7') {
        expect(shown.join('')).toMatch(/窓.*じゅうたん.*地図/)
        expect(shown.join('')).not.toMatch(/雲|旗/)
      }
    }
  }
  expect([...used].sort()).toEqual(Object.keys(FIELD_SCENE).sort())
})
