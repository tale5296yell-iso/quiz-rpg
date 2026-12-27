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
import { loadContent } from '../../data/load.ts'
import type { Save } from '../../data/saveSchema.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { lastStageIndex } from '../../game/stages.ts'
import { appReducer } from '../state/appReducer.ts'
import { currentSave, playKey } from '../state/appState.ts'
import {
  afterBossTalk,
  battleScene,
  endingScene,
  entryScene,
  firstCastleWin,
  letterTip,
  mapTop,
  prologueScene,
  receivedLetters,
  roadAfter,
  type StoryScene,
  sceneId,
  sceneTip,
  withTalker,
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
/** 道中で話すモンスターがいない */
const nobody = () => null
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
  const next = [{ type: 'next' }] as const
  /** 1つのステージの1体目に勝った所 */
  const wonAt = (save: Save, index: number) => {
    const begun = act(save, startAction(save, 1, 'forest', 0), ctx)
    const won = fightUntilEnd(act(begun, { type: 'advance' }, ctx), ctx, true)
    return won.run === null ? won : { ...won, run: { ...won.run, stageIndex: index } }
  }
  it('1体目に勝って次へ進むときに、そのステージの場面を出す。見た後・文がないときは出さない', () => {
    const won = wonAt(veteran(1000), 1)
    const scene = { kind: 'road', areaId: 'forest', stageIndex: 1 }
    expect(roadAfter(won, next, ctx, all, nobody)).toEqual(scene)
    expect(roadAfter(won, next, ctx, none, nobody)).toBeNull()
    expect(roadAfter(withTips(won, ['story:forest:road:1']), next, ctx, all, nobody)).toBeNull()
    expect(roadAfter(won, [{ type: 'exit' }], ctx, all, nobody)).toBeNull()
  })
  it('もう遊んだステージでは出さない（ぬしのステージは、ぬしの記録を見る）', () => {
    const won = wonAt(veteran(1000), 1)
    const played: Save = {
      ...won,
      records: { forest: { clears: 0, stages: { 1: stageRecord }, boss: null } },
    }
    expect(roadAfter(played, next, ctx, all, nobody)).toBeNull()
    const last = wonAt(veteran(1000), LAST)
    const notYet: Save = {
      ...last,
      records: { forest: { clears: 0, stages: { 1: stageRecord }, boss: null } },
    }
    expect(roadAfter(notYet, next, ctx, all, nobody)?.kind).toBe('road')
    const done: Save = {
      ...last,
      records: { forest: { clears: 1, stages: { 1: stageRecord }, boss: stageRecord } },
    }
    expect(roadAfter(done, next, ctx, all, nobody)).toBeNull()
  })
})

describe('道中（B）：モンスターが話すなら、その子に勝った後（いその指摘 2026-12-14）', () => {
  const MOKO = 'mokomoko-forest'
  const talker = (areaId: string, index: number) =>
    areaId === 'forest' && index === 0 ? 'mokomoko' : null
  const start = (save: Save) => startAction(save, 1, 'forest', 0)
  const begin = (save: Save) => {
    const [body] = withTalker(save, [start(save)], ctx, all, talker)
    if (body === undefined) throw new Error('行動がない')
    return act(act(save, body, ctx), { type: 'advance' }, ctx)
  }
  const strong = () => veteran(1000)

  it('最初の相手をその子にする。見た後・文がないときは、いつもの並び', () => {
    const save = strong()
    expect(withTalker(save, [start(save)], ctx, all, talker)[0]).toMatchObject({ firstZako: MOKO })
    const seen = withTips(save, ['story:forest:road:0'])
    expect(withTalker(seen, [start(save)], ctx, all, talker)).toEqual([start(save)])
    expect(withTalker(save, [start(save)], ctx, none, talker)).toEqual([start(save)])
    expect(begin(save).run?.battle?.monsterId).toBe(MOKO)
  })
  it('その子に勝って、次の相手へ進むときに出す（勝負の途中・まとめの前・見た後には出さない）', () => {
    const save = strong()
    const fight = begin(save)
    expect(roadAfter(fight, [{ type: 'next' }], ctx, all, talker)).toBeNull()
    const won = fightUntilEnd(fight, ctx, true)
    expect(won.run?.battle).toMatchObject({ phase: 'won', monsterId: MOKO })
    const scene = { kind: 'road', areaId: 'forest', stageIndex: 0 }
    expect(roadAfter(won, [{ type: 'next' }], ctx, all, talker)).toEqual(scene)
    const seen = withTips(won, ['story:forest:road:0'])
    expect(roadAfter(seen, [{ type: 'next' }], ctx, all, talker)).toBeNull()
    expect(roadAfter(won, [{ type: 'exit' }], ctx, all, talker)).toBeNull()
  })
  it('負けて やり直しても、その子から', () => {
    const fight = begin(strong())
    expect(withTalker(fight, [{ type: 'restartStage' }], ctx, all, talker)).toEqual([
      { type: 'restartStage', firstZako: MOKO },
    ])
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
    expect(scene(withTips(boss, ['story:forest:boss']))).toMatchObject({
      first: false,
      cleared: false,
    })
    const cleared: Save = {
      ...boss,
      progress: { ...boss.progress, clearedAreaIds: ['forest'] },
    }
    expect(scene(cleared)).toMatchObject({ first: false, cleared: true })
  })
  it('13章は勝負前でも手紙を閉じると手紙帳に残り、初戦の中断からは手紙の後に戻る', async () => {
    const full = createGameContext(await loadContent(), BALANCE)
    const original = act(toBossGate(veteran(5000), ctx), { type: 'advance' }, ctx)
    if (!original.run) throw new Error('冒険中ではない')
    const areaId = 'skytemple'
    const save = { ...original, run: { ...original.run, areaId } }
    expect(scene(save)).toEqual({ kind: 'boss', areaId, first: true })
    expect(receivedLetters(save, full, all)).toEqual([])
    const state = appReducer(readyState([save]), { type: 'selectPlayer', id: save.id, now: 1 })
    const next = appReducer(state, { type: 'storySeen', tips: [letterTip(areaId)], now: 2 })
    const read = currentSave(next)
    if (!read) throw new Error('手紙の既読印を保存できない')
    expect(playKey(read)).toBe(playKey(save))
    expect(scene(read)).toEqual({ kind: 'boss', areaId, first: true, afterLetter: true })
    expect(receivedLetters(read, full, all)).toEqual([{ areaId, unread: false }])
    const again = withTips(read, ['story:skytemple:boss'])
    expect(scene(again)).toEqual({ kind: 'boss', areaId, first: false, cleared: false })
    expect(receivedLetters(again, full, all)).toEqual([{ areaId, unread: false }])
  })
  it('部屋が夜のままなのは、ぬしの話を聞いてから、はじめて勝った直後まで', () => {
    const boss = act(toBossGate(veteran(5000), ctx), { type: 'advance' }, ctx)
    const told = withTips(boss, ['story:forest:boss'])
    expect([afterBossTalk(boss, 'forest'), afterBossTalk(told, 'forest')]).toEqual([false, true])
    const progress = { ...told.progress, clearedAreaIds: ['forest'] }
    expect(afterBossTalk({ ...told, progress }, 'forest')).toBe(false)
    const justWon: Save = {
      ...told,
      progress,
      events: [
        {
          type: 'areaCleared',
          areaId: 'forest',
          firstClear: true,
          newRecords: [],
          newMissions: [],
        },
      ],
    }
    expect(afterBossTalk(justWon, 'forest')).toBe(true)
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
  it('章の終わりで渡された手紙だけを並べる。ぬしに会っただけ・勝っただけでは、まだ並べない', () => {
    const save = veteran()
    const cleared: Save = { ...save, progress: { ...save.progress, clearedAreaIds: ['forest'] } }
    expect(receivedLetters(save, ctx, all)).toEqual([])
    expect(receivedLetters(withTips(save, ['story:forest:boss']), ctx, all)).toEqual([])
    const won = withTips(cleared, ['story:forest:boss'])
    expect(receivedLetters(won, ctx, all)).toEqual([])
    expect(receivedLetters(withTips(won, [letterTip('forest')]), ctx, all)).toEqual([
      { areaId: 'forest', unread: false },
    ])
  })
  it('物語の前に勝っていたエリアの手紙は、はじめから並べる（読むまでは未読）', () => {
    const save = veteran()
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
      { kind: 'boss', areaId: 'a', first: false, cleared: true },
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

it('城の初勝利の答え合わせだけを、広間から続く会話の背景にする', () => {
  const boss = act(toBossGate(veteran(5000), ctx), { type: 'advance' }, ctx)
  if (!boss.run?.battle) throw new Error('ぬしがいない')
  const battle = { ...boss.run.battle, phase: 'result' as const, enemyHp: 0 }
  const win = { ...boss, run: { ...boss.run, areaId: 'castle', battle } }
  expect(firstCastleWin(win)).toBe(true)
  expect(firstCastleWin(null)).toBe(false)
  expect(
    firstCastleWin({ ...win, progress: { ...win.progress, clearedAreaIds: ['castle'] } }),
  ).toBe(false)
  expect(firstCastleWin({ ...win, run: { ...win.run, areaId: 'forest' } })).toBe(false)
  expect(firstCastleWin({ ...win, run: { ...win.run, battle: { ...battle, enemyHp: 1 } } })).toBe(
    false,
  )
  expect(
    firstCastleWin({ ...win, run: { ...win.run, battle: { ...battle, isBoss: false } } }),
  ).toBe(false)
})
