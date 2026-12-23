import { describe, expect, it } from 'vitest'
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
import { roadTalker, sceneSteps } from './sceneSteps.ts'

const ctx = createGameContext(await loadContent(), BALANCE)
const has: HasScene = (scene) => sceneSteps(scene).length > 0
const trails = [
  { areaId: 'cave', counts: [2, 3, 3, 3, 4, 4], debut: new Map([[1, 'kinchapo']]) },
  { areaId: 'ruins', counts: [3, 3, 2, 2, 4, 4], debut: new Map([[3, 'shikigame']]) },
  { areaId: 'fruit', counts: [3, 2, 3, 3, 4, 4], debut: new Map([[2, 'mitsujiro']]) },
  {
    areaId: 'snow',
    counts: [3, 2, 4, 4, 3, 2, 4, 4],
    debut: new Map([
      [1, 'kanjiro'],
      [5, 'yukemaru'],
    ]),
  },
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

describe('会話のない2〜3戦の道を含む第2〜5章', () => {
  it.each(trails)(
    '$areaId の入口から各面、初対面、道中の会話、報酬を経てぬしまで進む',
    ({ areaId, counts, debut }) => {
      const area = ctx.index.areaById.get(areaId)
      if (!area) throw new Error(areaId)
      expect(area.stages.map((s) => s.zakoCount)).toEqual(counts)
      expect(new Set(area.stages.flatMap((s) => s.fields)).size).toBe(counts.length)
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
        expect(stage.fields).toHaveLength(1)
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
        expect(save.run?.zakoIds[0]).toBe(`${first}-${areaId}`)
        save = restore(save)
        for (let n = 0; n < stage.zakoCount + Number(last); n++) {
          const boss = n === stage.zakoCount
          expect(fieldSceneFor(area, index, n, ctx.content.art).name).toBe(field)
          if (!boss)
            expect(battleFieldScene(area, index, n, false, ctx.content.art)?.name).toBe(field)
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
