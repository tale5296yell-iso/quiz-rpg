import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { fresh } from '../../tests/fixtures/play.ts'
import { loadContent } from '../data/load.ts'
import type { Save } from '../data/saveSchema.ts'
import { decodeSave } from '../db/decode.ts'
import {
  addCompanion,
  clearNextArea,
  giveWhistle,
  setCompanionsLevel,
  winFight,
} from '../dev/debugOps.ts'
import { BALANCE } from '../game/balance.ts'
import { createGameContext } from '../game/context.ts'
import { type ActionBody, step } from '../game/run.ts'
import { markTipSeen } from '../game/save.ts'
import { stageRecordOf } from '../game/stages.ts'
import { battleFieldScene, fieldSceneFor } from '../ui/view/fieldView.ts'
import { type HasScene, roadAfter, sceneTip, withTalker } from '../ui/view/storyView.ts'
import { nextRoadUrl, RoadWalk, returnToRoad } from './RoadWalk.tsx'
import { artOf, roadTalker, sceneSteps } from './sceneSteps.ts'

// サーバー側には画面の寸法がないため、道の絵の読み込み先だけを検査する。
vi.mock('../ui/components/PlacedArt.tsx', () => ({
  PlacedArt: ({ url }: { url: string }) => url,
}))

const ctx = createGameContext(await loadContent(), BALANCE)
const has: HasScene = (scene) => sceneSteps(scene).length > 0
const trails = [
  { areaId: 'cave', counts: [3, 3, 3, 3, 4, 4], debut: new Map([[1, 'kinchapo']]) },
  { areaId: 'ruins', counts: [3, 3, 3, 3, 4, 4], debut: new Map([[3, 'shikigame']]) },
  { areaId: 'fruit', counts: [3, 3, 3, 3, 4, 4], debut: new Map([[2, 'mitsujiro']]) },
  {
    areaId: 'snow',
    counts: [3, 3, 4, 4, 3, 3, 4, 4],
    debut: new Map([
      [1, 'kanjiro'],
      [5, 'yukemaru'],
    ]),
  },
  {
    areaId: 'festival',
    counts: [3, 3, 4, 4, 3, 3, 4, 4],
    debut: new Map([
      [1, 'hatahari'],
      [5, 'akarisabi'],
    ]),
  },
  {
    areaId: 'factory',
    counts: [4, 4, 3, 3, 4, 3, 3, 4],
    debut: new Map([
      [3, 'kantsutsuki'],
      [6, 'furikochi'],
    ]),
  },
  {
    areaId: 'observatory',
    counts: [4, 3, 4, 4, 3, 4, 3, 4],
    debut: new Map([
      [2, 'hoshimonga'],
      [5, 'tsukikujira'],
    ]),
  },
  {
    areaId: 'library',
    counts: [4, 4, 4, 4, 3, 4, 3, 4, 4],
    debut: new Map([
      [1, 'mahorou'],
      [5, 'fudeimori'],
    ]),
  },
  {
    areaId: 'volcano',
    counts: [4, 4, 4, 4, 4, 4, 4, 4, 4],
    debut: new Map([
      [2, 'namiuroko'],
      [6, 'akatosaka'],
    ]),
  },
  {
    areaId: 'seatemple',
    counts: [4, 4, 4, 5, 4, 4, 4, 5, 4],
    debut: new Map([
      [2, 'yuragon'],
      [5, 'mobakajiki'],
    ]),
  },
  {
    areaId: 'toyland',
    counts: [5, 4, 4, 5, 4, 4, 4, 5, 4],
    debut: new Map([
      [2, 'kurumimi'],
      [5, 'achibashi'],
    ]),
  },
  // 13〜15章の偶数面は会話がなく、最初に出会う相手も固定しない。
  ...['skytemple', 'ice', 'darkforest'].map((areaId) => ({
    areaId,
    counts: [5, 4, 4, 5, 4, 5, 4, 4],
    debut: new Map([
      [1, null],
      [3, null],
      [5, null],
      [7, null],
    ]),
  })),
]

function restore(save: Save) {
  const result = decodeSave(JSON.parse(JSON.stringify(save)), ctx)
  if (!result.ok) throw new Error('再開できません')
  expect(result.repairs).toEqual([])
  expect(result.save).toEqual(save)
  return result.save
}

function enter(save: Save, action: ActionBody) {
  const body = withTalker(save, [action], ctx, has, roadTalker)[0]
  if (!body) throw new Error('開始できません')
  return step(save, { ...body, seq: save.eventSeq }, ctx)
}

describe('道中の挿絵から、次に歩く道へ', () => {
  it('全章で、挿絵の終わりも途中で飛ばすときも、次の道へ溶かす', () => {
    const lastPictures = []
    for (const area of ctx.content.areas) {
      for (const stageIndex of area.stages.keys()) {
        const scene = { kind: 'road', areaId: area.id, stageIndex } as const
        const steps = sceneSteps(scene)
        for (const step of steps) {
          if (artOf(step) !== null || step.act === 'reflect') {
            expect(returnToRoad(scene, step, ctx)).toBe(true)
            expect(nextRoadUrl(scene, ctx)).not.toBeNull()
          }
        }
        if (artOf(steps.at(-1)) !== null) lastPictures.push(`${area.id}-${stageIndex + 1}`)
      }
    }
    expect(lastPictures).toEqual([
      'forest-5',
      'ruins-2',
      'festival-4',
      'factory-3',
      'observatory-4',
      'observatory-7',
      'library-3',
      'seatemple-2',
      'ice-5',
    ])
  })
  it('同じ道が続く場合は立ち去る動きだけで、絵を重ね直さない', () => {
    const scene = { kind: 'road', areaId: 'ruins', stageIndex: 1 } as const
    expect(sceneSteps(scene).map((step) => returnToRoad(scene, step, ctx))).toEqual(
      sceneSteps(scene).map((step) => artOf(step) === 'reviewOasisCane'),
    )
  })
  it('ヨーヨンとの会話は昼の広場で始まり、挿絵の後に歩く道は夕景になる', () => {
    const scene = { kind: 'road', areaId: 'festival', stageIndex: 3 } as const
    const html = renderToStaticMarkup(
      createElement(RoadWalk, { scene, ctx, mode: 'kanji', reflect: false }),
    )
    expect(html).toContain('festival-field-7')
    expect(html).not.toContain('festival-field-2')
    const after = renderToStaticMarkup(
      createElement(RoadWalk, { scene, ctx, mode: 'kanji', reflect: false, returning: true }),
    )
    expect(after).toContain('festival-field-2')
    expect(after).not.toContain('festival-field-7')
    expect(nextRoadUrl(scene, ctx)).toContain('festival-field-2')
    expect(sceneSteps(scene).every((step) => returnToRoad(scene, step, ctx))).toBe(true)
    expect(fieldSceneFor(ctx.index.areaById.get('festival'), 3, 1, ctx.content.art).name).toBe(
      'festival-field-2',
    )
  })
})

describe('会話のない追加面を含む第2〜15章', () => {
  it.each(trails)(
    '$areaId の入口から各面、初対面、道中の会話、報酬を経てぬしまで進む',
    ({ areaId, counts, debut }) => {
      const area = ctx.index.areaById.get(areaId)
      if (!area) throw new Error(areaId)
      expect(area.stages.map((s) => s.zakoCount)).toEqual(counts)
      expect(new Set(area.stages.map((s) => s.fields?.[0])).size).toBe(counts.length)
      let save = giveWhistle(fresh())
      for (const a of ctx.content.areas) {
        if (a.id === areaId) break
        save = clearNextArea(save, ctx.content.areas)
      }
      for (const id of ['kinokon-forest', 'mokomoko-forest', 'hanapyon-forest'])
        save = addCompanion(save, [id])
      save = setCompanionsLevel(save, area.stages[0]?.guide?.relaxed ?? 1, BALANCE.expTable)
      for (const [index, stage] of area.stages.entries()) {
        const scene = { kind: 'road', areaId, stageIndex: index } as const
        const talker = roadTalker(areaId, index)
        const first = debut.get(index) ?? talker
        const field = stage.fields?.[0]
        expect(has(scene)).toBe(!debut.has(index))
        const plaza = areaId === 'festival' && index === 3
        expect(stage.fields).toHaveLength(plaza ? 2 : 1)
        const feathers = save.progress.feathers
        const last = index === counts.length - 1
        save = enter(
          save,
          index === 0
            ? {
                type: 'startStage',
                areaId,
                stageIndex: index,
                seed: 37,
                party: save.progress.party,
              }
            : { type: 'nextStage' },
        )
        expect(save.run?.stageIndex).toBe(index)
        if (first === null)
          expect([...stage.monsterIds, area.rareMonsterId].filter(Boolean)).toContain(
            save.run?.zakoIds[0],
          )
        else expect(save.run?.zakoIds[0]).toBe(`${first}-${areaId}`)
        save = restore(save)
        for (let n = 0; n < stage.zakoCount + Number(last); n++) {
          const boss = n === stage.zakoCount
          const background = plaza && n > 0 ? 'festival-field-2' : field
          expect(fieldSceneFor(area, index, n, ctx.content.art).name).toBe(background)
          if (!boss) {
            expect(battleFieldScene(area, index, n, false, ctx.content.art)?.name).toBe(background)
            expect(battleFieldScene(area, index, n + 1, true, ctx.content.art)?.name).toBe(
              background,
            )
          }
          save = step(save, { type: 'advance', seq: save.eventSeq }, ctx)
          expect(save.run?.battle?.isBoss).toBe(boss)
          if (boss) expect(save.run?.battle?.monsterId).toBe(area.bossId)
          if (n === 0 || boss) save = restore(save)
          save = winFight(save, ctx)
          expect(save.run?.battle?.phase).toBe('won')
          const expected = n === 0 && !debut.has(index) ? scene : null
          expect(roadAfter(save, [{ type: 'next' }], ctx, has, roadTalker)).toEqual(expected)
          if (expected) save = markTipSeen(save, sceneTip(expected) ?? '')
          if (n + 1 < stage.zakoCount + Number(last)) {
            expect(save.progress.feathers).toBe(feathers)
            save = step(save, { type: 'next', seq: save.eventSeq }, ctx)
          }
        }
        const record = stageRecordOf(save.records[areaId], area, index)
        expect(record?.clears).toBe(1)
        expect(record?.missions).toHaveLength(3)
        expect(save.progress.feathers).toBe(feathers + BALANCE.training.feathersPerClear)
        expect(
          save.events.filter((e) => e.type === (last ? 'areaCleared' : 'stageCleared')),
        ).toHaveLength(1)
        expect(save.progress.clearedAreaIds.includes(areaId)).toBe(last)
        save = restore(save)
      }
      expect(save.records[areaId]?.boss?.clears).toBe(1)
      expect(save.progress.feathers).toBe(counts.length * BALANCE.training.feathersPerClear)
    },
  )
})
