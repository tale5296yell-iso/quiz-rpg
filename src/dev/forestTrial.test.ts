import { describe, expect, it } from 'vitest'
import { readyState } from '../../tests/fixtures/appState.ts'
import { fresh } from '../../tests/fixtures/play.ts'
import { loadContent } from '../data/load.ts'
import { decodeSave } from '../db/decode.ts'
import { BALANCE } from '../game/balance.ts'
import { type ActionBody, step } from '../game/run.ts'
import { hasStory } from '../story/CastlePlayer.tsx'
import { roadTalker } from '../story/sceneSteps.ts'
import { appReducer } from '../ui/state/appReducer.ts'
import { currentSave, readyCtx } from '../ui/state/appState.ts'
import { fieldSceneFor, walkLineIndex } from '../ui/view/fieldView.ts'
import { entryScene, type HasScene, roadAfter, withTalker } from '../ui/view/storyView.ts'
import { whistleField } from '../ui/view/whistleView.ts'
import { clearStage, winFight } from './debugOps.ts'
import { forestTrial } from './forestTrial.ts'

const original = fresh()
const state = appReducer(readyState([original]), {
  type: 'contentLoaded',
  content: await loadContent(),
  balance: BALANCE,
})
const ctx = readyCtx(state)
const area = ctx?.index.areaById.get('forest')
if (!ctx || !area) throw new Error('コンテンツがありません')
const has: HasScene = hasStory
function trial(index: number) {
  const next = forestTrial(state, index, 'trial', 1).reduce(appReducer, state)
  const save = currentSave(next)
  if (!save) throw new Error('開始不可')
  expect(next.players[0]).toBe(original)
  expect(next.route).toBe('stages')
  expect(next.stageAreaId).toBe('forest')
  expect(save.progress.reachedStage.forest).toBe(index)
  return save
}

describe('森の6面試作', () => {
  it('各面の戦闘数、道の絵と会話の有無を照合する', () => {
    expect(area.stages.map((s) => s.zakoCount)).toEqual([3, 3, 3, 3, 3, 4])
    expect(area.stages.map((s) => s.fields)).toEqual(
      ['1', 'sun', '2', 'steps', '3', '4'].map((k) => [`forest-field-${k}`]),
    )
    for (const [i, s] of area.stages.entries()) {
      expect(has({ kind: 'road', areaId: 'forest', stageIndex: i })).toBe(i !== 0 && i !== 3)
      for (let n = 0; n < s.zakoCount; n++)
        expect(fieldSceneFor(area, i, n, ctx.content.art).name).toBe(s.fields?.[0])
    }
  })
  it.each([1, 2, 3, 4, 5])('第%d面の次から始める試遊・保存・会話・ぬし', (i) => {
    const save = trial(i)
    expect(decodeSave(save, ctx)).toEqual({ ok: true, save, repairs: [] })
    const body: ActionBody = {
      type: 'startStage',
      areaId: 'forest',
      stageIndex: i,
      party: save.progress.party,
      seed: 45,
    }
    const start = withTalker(save, [body], ctx, has, roadTalker)[0]
    if (!start) throw new Error('開始不可')
    const first = step(save, { ...start, seq: save.eventSeq }, ctx)
    const who = [undefined, undefined, 'hanapyon', 'shibukichi', 'nossori', 'fukuron'][i]
    if (who) expect(first.run?.zakoIds[0]).toBe(`${who}-forest`)
    if (i === 3) expect(first.run?.zakoIds).toHaveLength(3)
    expect(decodeSave(first, ctx)).toEqual({ ok: true, save: first, repairs: [] })
    const fight = step(first, { type: 'advance', seq: first.eventSeq }, ctx)
    const won = winFight(fight, ctx)
    expect(roadAfter(won, [{ type: 'next' }], ctx, has, roadTalker)).toEqual(
      i === 3 ? null : { kind: 'road', areaId: 'forest', stageIndex: i },
    )
    const clear = clearStage(won, ctx, () => false)
    expect(clear.run?.battle?.phase).toBe('won')
    expect(clear.run?.battle?.isBoss).toBe(i === 5)
    if (i === 5) expect(clear.progress.clearedAreaIds).toContain('forest')
    else {
      const go = withTalker(clear, [{ type: 'nextStage' }], ctx, has, roadTalker)[0]
      if (!go) throw new Error('次に進めません')
      const next = step(clear, { ...go, seq: clear.eventSeq }, ctx)
      expect(next.run?.stageIndex).toBe(i + 1)
      expect(next.run?.zakoIds[0]).toBe(
        `${['', 'hanapyon', 'shibukichi', 'nossori', 'fukuron'][i]}-forest`,
      )
    }
  })
})

it('初回の第1面から、橋と石段を抜け、セーブしながらぬしまで進める', () => {
  let save = fresh()
  for (let index = 0; index < 6; index++) {
    const start: ActionBody =
      index === 0
        ? { type: 'startStage', areaId: 'forest', stageIndex: index, seed: 917, party: [] }
        : { type: 'nextStage' }
    const body = withTalker(save, [start], ctx, has, roadTalker)[0]
    if (!body) throw new Error('行動がありません')
    save = step(save, { ...body, seq: save.eventSeq }, ctx)
    expect(save.run?.stageIndex).toBe(index)
    if (index === 3) expect(save.run?.zakoIds).toHaveLength(3)
    const opponent = ['kinokon', undefined, 'hanapyon', 'shibukichi', 'nossori', 'fukuron'][index]
    if (opponent) expect(save.run?.zakoIds[0]).toBe(`${opponent}-forest`)
    expect(decodeSave(save, ctx)).toEqual({ ok: true, save, repairs: [] })
    save = clearStage(save, ctx, () => false)
    expect(save.run?.battle?.phase).toBe('won')
    if (index === 0) save = step(save, { type: 'firstWhistle', seed: 123, seq: save.eventSeq }, ctx)
  }
  expect(save.progress.clearedAreaIds).toContain('forest')
})

describe('第1〜16章の試遊パネル', () => {
  it('92面の道はすべて別の絵で、通常戦は各面3戦以上', () => {
    const stages = ctx.content.areas.slice(0, 12).flatMap((area) => area.stages)
    expect(stages).toHaveLength(92)
    const fields = stages.map((stage) => stage.fields?.[0])
    expect(fields).not.toContain(undefined)
    expect(new Set(fields).size).toBe(stages.length)
    expect(stages.every((stage) => stage.zakoCount >= 3)).toBe(true)
    expect(stages.reduce((sum, stage) => sum + stage.zakoCount, 0)).toBe(339)
  })

  it.each([
    'cave',
    'ruins',
    'fruit',
    'snow',
    'festival',
    'factory',
    'observatory',
    'library',
    'volcano',
    'seatemple',
    'toyland',
    'skytemple',
    'ice',
    'darkforest',
    'castle',
  ])('%s の全ステージで試遊を新規に開始し、試遊セーブを復元できる', (areaId) => {
    const target = ctx.index.areaById.get(areaId)
    if (!target) throw new Error(areaId)
    for (const [index] of target.stages.entries()) {
      const next = forestTrial(state, index, 'trial', 1, areaId).reduce(appReducer, state)
      const save = currentSave(next)
      if (!save) throw new Error('開始できません')
      expect(next.route).toBe('stages')
      expect(next.stageAreaId).toBe(areaId)
      expect(save.progress.party).toHaveLength(3)
      const canSwap = target.order > ctx.balance.spells.koutai.learnAfterClears
      expect(save.progress.companions).toHaveLength(canSwap ? 5 : 3)
      expect(entryScene(save, areaId, has)).toEqual(index === 0 ? { kind: 'entry', areaId } : null)
      expect(save.progress.reachedStage[areaId]).toBe(index)
      expect(save.progress.clearedAreaIds).toHaveLength(target.order - 1)
      expect(decodeSave(save, ctx)).toEqual({ ok: true, save, repairs: [] })
    }
  })
})

it('道を足しても笛で後の場面を先に見せず、ヤシの木陰から石柱へ進む', () => {
  for (const a of ctx.content.areas) {
    expect(whistleField(a, 'zako')).toBe(`${a.id}-field-3`)
    expect(whistleField(a, 'boss')).toBe(a.stages.at(-1)?.fields?.[0])
  }
  expect(walkLineIndex(1, 2, 7, 'ruins-field-5')).toBe(5)
  expect(walkLineIndex(1, 3, 7, 'ruins-field-6')).toBe(3)
  expect(walkLineIndex(1, 2, 7, 'fruit-field-6')).toBe(6)
})
