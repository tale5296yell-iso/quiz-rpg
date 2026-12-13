// 物語の場面を出す判断（M22 の D3）

import { describe, expect, it } from 'vitest'
import { readyState } from '../../../tests/fixtures/appState.ts'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import {
  act,
  enter,
  fightUntilEnd,
  fresh,
  startAction,
  toBossGate,
  veteran,
} from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { BALANCE } from '../../game/balance.ts'
import { lastStageIndex } from '../../game/stages.ts'
import { appReducer } from '../state/appReducer.ts'
import { currentSave, playKey } from '../state/appState.ts'
import {
  battleScene,
  endingScene,
  entryScene,
  letterTip,
  mapTop,
  prologueScene,
  receivedLetters,
  roadBefore,
  type StoryScene,
  sceneId,
  sceneTip,
} from './storyView.ts'

const ctx = fixtureContext('full', BALANCE)
const forest = (() => {
  const a = ctx.index.areaById.get('forest')
  if (a === undefined) throw new Error('森がない')
  return a
})()
const LAST = lastStageIndex(forest)
const all = () => true
const none = () => false
const withTips = (save: Save, tips: readonly string[]): Save => ({
  ...save,
  tutorial: { ...save.tutorial, seenTips: [...save.tutorial.seenTips, ...tips] },
})
const stageRecord = {
  clears: 1,
  bestCombo: 1,
  fewestQuestions: 1,
  noDamageClear: false,
  missions: [],
}

describe('プロローグ・入り口（A）', () => {
  it('印がなければ出し、印があるか文がなければ出さない', () => {
    const save = fresh()
    expect(prologueScene(save, all)).toEqual({ kind: 'prologue' })
    expect(prologueScene(withTips(save, ['story:prologue']), all)).toBeNull()
    expect(prologueScene(save, none)).toBeNull()
    expect(entryScene(save, 'forest', all)).toEqual({ kind: 'entry', areaId: 'forest' })
    expect(entryScene(withTips(save, ['story:forest:entry']), 'forest', all)).toBeNull()
    expect(entryScene(save, 'forest', none)).toBeNull()
  })
  it('もう遊んだエリアでは、印がなくても入り口の場面を出さない', () => {
    const played: Save = {
      ...veteran(),
      records: { forest: { clears: 0, stages: {}, boss: null } },
    }
    expect(entryScene(played, 'forest', all)).toBeNull()
  })
})

describe('道中（B）', () => {
  const start = (save: Save, index: number) => startAction(save, 1, 'forest', index)
  it('ステージを始める行動の前に、そのステージの場面を出す（exit の後でも）', () => {
    const save = veteran()
    const scene = { kind: 'road', areaId: 'forest', stageIndex: 1 }
    expect(roadBefore(save, [start(save, 1)], ctx, all)).toEqual(scene)
    expect(roadBefore(save, [{ type: 'exit' }, start(save, 1)], ctx, all)).toEqual(scene)
    expect(roadBefore(save, [{ type: 'exit' }], ctx, all)).toBeNull()
    expect(roadBefore(save, [start(save, 1)], ctx, none)).toBeNull()
    expect(
      roadBefore(withTips(save, ['story:forest:road:1']), [start(save, 1)], ctx, all),
    ).toBeNull()
  })
  it('［次の ステージへ］では、次のステージの場面。最後より先はない', () => {
    const run = enter(veteran(), ctx)
    expect(roadBefore(run, [{ type: 'nextStage' }], ctx, all)).toEqual({
      kind: 'road',
      areaId: 'forest',
      stageIndex: 1,
    })
    const last = enter(veteran(), ctx, 1, 'forest', 0)
    const atLast: Save =
      last.run === null ? last : { ...last, run: { ...last.run, stageIndex: LAST } }
    expect(roadBefore(atLast, [{ type: 'nextStage' }], ctx, all)).toBeNull()
  })
  it('もう遊んだステージでは出さない（ぬしのステージは、ぬしの記録を見る）', () => {
    const save = veteran()
    const played: Save = {
      ...save,
      records: { forest: { clears: 1, stages: { 1: stageRecord }, boss: stageRecord } },
    }
    expect(roadBefore(played, [start(save, 1)], ctx, all)).toBeNull()
    expect(roadBefore(played, [start(save, LAST)], ctx, all)).toBeNull()
    const notYet: Save = {
      ...save,
      records: { forest: { clears: 0, stages: { 1: stageRecord }, boss: null } },
    }
    expect(roadBefore(notYet, [start(save, LAST)], ctx, all)?.kind).toBe('road')
  })
})

describe('戦闘の上の場面（キノコン・D）', () => {
  const scene = (save: Save, seen: string | null = null) =>
    battleScene(save, playKey(save), seen, all)

  it('知恵比べの前は before、仲間になったら after。見終えた演出では、もう出さない', () => {
    const before = enter(fresh(), ctx)
    expect(scene(before)).toEqual({ kind: 'tutorial', areaId: 'forest', part: 'before' })
    expect(scene(before, playKey(before))).toBeNull()
    expect(battleScene(before, playKey(before), null, none)).toBeNull()
    const won = fightUntilEnd(before, ctx, true)
    expect(scene(won)).toEqual({ kind: 'tutorial', areaId: 'forest', part: 'after' })
  })
  it('ぬしに はじめて勝った直後は won（ぬしの部屋での会話）。2回目からと、見終えた後は出さない', () => {
    const save = enter(fresh(), ctx)
    const clear = (firstClear: boolean): Save => ({
      ...save,
      events: [
        { type: 'areaCleared', areaId: 'forest', firstClear, newRecords: [], newMissions: [] },
      ],
    })
    expect(scene(clear(true))).toEqual({ kind: 'won', areaId: 'forest' })
    expect(scene(clear(true), playKey(clear(true)))).toBeNull()
    expect(scene(clear(false))).toBeNull()
  })
  it('チュートリアルのやり直し（キノコンはもう仲間）は again。ふつうのザコでは出さない', () => {
    const save = veteran()
    const again = enter({ ...save, tutorial: { ...save.tutorial, firstBattleDone: false } }, ctx)
    expect(scene(again)).toMatchObject({ part: 'again' })
    expect(scene(enter(save, ctx))).toBeNull()
  })
  it('ぬしの前は、はじめてなら全文。印があるか、クリア済みなら短い1窓', () => {
    const boss = act(toBossGate(veteran(5000), ctx), { type: 'advance' }, ctx)
    expect(scene(boss)).toEqual({ kind: 'boss', areaId: 'forest', first: true })
    expect(scene(withTips(boss, ['story:forest:boss']))).toMatchObject({ first: false })
    const cleared: Save = {
      ...boss,
      progress: { ...boss.progress, clearedAreaIds: ['forest'] },
    }
    expect(scene(cleared)).toMatchObject({ first: false })
  })
  it('run がなければ出さない', () => {
    expect(scene(veteran())).toBeNull()
  })
})

describe('章の終わり', () => {
  it('ぬしの前の物語を見て勝ったエリアで、見るまで出す（アプリを閉じても残る）', () => {
    const save = veteran()
    const cleared: Save = { ...save, progress: { ...save.progress, clearedAreaIds: ['forest'] } }
    expect(endingScene(withTips(save, ['story:forest:boss']), all)).toBeNull()
    const won = withTips(cleared, ['story:forest:boss'])
    expect(endingScene(won, all)).toEqual({ kind: 'ending', areaId: 'forest' })
    expect(endingScene(won, none)).toBeNull()
    expect(endingScene(withTips(won, ['story:forest:ending']), all)).toBeNull()
  })
  it('物語の前に勝っていたエリアでは出さない', () => {
    const save = veteran()
    const cleared: Save = { ...save, progress: { ...save.progress, clearedAreaIds: ['forest'] } }
    expect(endingScene(cleared, all)).toBeNull()
  })
})

describe('手紙', () => {
  it('ぬしに渡された（印）か、クリア済みのエリアの手紙だけを並べる。読むまでは未読', () => {
    const save = veteran()
    expect(receivedLetters(save, ctx, all)).toEqual([])
    const got = withTips(save, ['story:forest:boss'])
    expect(receivedLetters(got, ctx, all)).toEqual([{ areaId: 'forest', unread: true }])
    expect(receivedLetters(withTips(got, [letterTip('forest')]), ctx, all)).toEqual([
      { areaId: 'forest', unread: false },
    ])
    const cleared: Save = { ...save, progress: { ...save.progress, clearedAreaIds: ['forest'] } }
    expect(receivedLetters(cleared, ctx, all)).toEqual([{ areaId: 'forest', unread: true }])
    expect(receivedLetters(cleared, ctx, () => false)).toEqual([])
  })
})

describe('場面の名前と、地図に出すものの順', () => {
  it('場面ごとに違う名前になる（閉じると入力止めの場面が変わる）', () => {
    const scenes: (StoryScene | null)[] = [
      null,
      { kind: 'prologue' },
      { kind: 'entry', areaId: 'a' },
      { kind: 'road', areaId: 'a', stageIndex: 0 },
      { kind: 'road', areaId: 'a', stageIndex: 1 },
      { kind: 'boss', areaId: 'a', first: true },
      { kind: 'boss', areaId: 'a', first: false },
      { kind: 'tutorial', areaId: 'a', part: 'before' },
      { kind: 'tutorial', areaId: 'a', part: 'after' },
      { kind: 'whistle' },
      { kind: 'ending', areaId: 'a' },
    ]
    expect(new Set(scenes.map(sceneId)).size).toBe(scenes.length)
    expect(sceneTip({ kind: 'boss', areaId: 'a', first: false })).toBeNull()
  })
  it('プロローグ → 章の終わり → 笛 → クリア → 行けるように なった → 修行', () => {
    expect(mapTop({})).toBeNull()
    expect(mapTop({ training: true, areaOpen: true })).toBe('areaOpen')
    expect(mapTop({ gift: true, cleared: true, prologue: true })).toBe('prologue')
    expect(mapTop({ gift: true, cleared: true })).toBe('gift')
    expect(mapTop({ ending: true, cleared: true })).toBe('ending')
  })
})

describe('reducer の印', () => {
  it('storySeen は物語の印だけを付け、同じ印では何も変えない。storyPlayed は key を覚える', () => {
    const save = veteran()
    const state = appReducer(readyState([save]), { type: 'selectPlayer', id: save.id, now: 1 })
    const tips = ['story:prologue', 'healIntro']
    const next = appReducer(state, { type: 'storySeen', tips, now: 2 })
    expect(currentSave(next)?.tutorial.seenTips).toEqual(['story:prologue'])
    expect(currentSave(next)?.eventSeq).toBe(save.eventSeq)
    expect(appReducer(next, { type: 'storySeen', tips, now: 3 })).toBe(next)
    const played = appReducer(next, { type: 'storyPlayed', key: 'k' })
    expect(played.storySeenKey).toBe('k')
    expect(appReducer(played, { type: 'storyPlayed', key: 'k' })).toBe(played)
  })
})
