// 保存の状態・読み込み・再開まわりの画面の状態（M4 の C7・C10〜C12）。

import { describe, expect, it } from 'vitest'
import { readyState } from '../../../tests/fixtures/appState.ts'
import { fixtureContent, fixtureContext } from '../../../tests/fixtures/content.ts'
import { answerWrong, choose, enter, fightUntilEnd, veteran } from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { BALANCE } from '../../game/balance.ts'
import { DEFAULT_DEVICE } from '../device/deviceSettings.ts'
import { emptyLog } from '../playtest/log.ts'
import { appReducer, initialState } from './appReducer.ts'
import { type AppAction, type AppState, currentSave, isPlaying } from './appState.ts'
import { screenOf } from './screen.ts'
import {
  deleteConfirmView,
  hasSkippedSaves,
  importConfirmView,
  isSaving,
  needsUnloadGuard,
  startRoute,
  storageNotice,
} from './storageView.ts'

const ctx = fixtureContext('full')

function run(state: AppState, ...actions: AppAction[]): AppState {
  return actions.reduce(appReducer, state)
}

function player(id: string, exp = 0, updatedAt = 0): Save {
  const base = veteran(exp)
  return { ...base, id, updatedAt, profile: { ...base.profile, name: `p${id}` } }
}

function contentOnly(): AppState {
  return appReducer(initialState(DEFAULT_DEVICE, emptyLog()), {
    type: 'contentLoaded',
    content: fixtureContent('full'),
    balance: BALANCE,
  })
}

const createAction: AppAction = {
  type: 'createPlayer',
  id: 'new',
  now: 1,
  name: 'はなこ',
  difficulty: 'relaxed',
  display: 'furigana',
}

describe('savesLoaded と、読み込みの前の操作', () => {
  it('読み込む前は、プレイヤーの作成とファイルの読み込みを受け付けない', () => {
    const s = contentOnly()
    expect(s.storage).toBe('loading')
    expect(appReducer(s, createAction)).toBe(s)
    expect(
      appReducer(s, {
        type: 'importLoaded',
        outcome: { ok: true, save: player('x'), runDropped: false },
      }),
    ).toBe(s)
  })

  it('読み込んだプレイヤー・状態・読めなかった ID を入れる。2回目は無視する', () => {
    const players = [player('a'), player('b')]
    const s = run(contentOnly(), {
      type: 'savesLoaded',
      players,
      storage: 'unavailable',
      skippedIds: ['z'],
      droppedRunIds: [],
    })
    expect(s.players).toBe(players)
    expect(s.storage).toBe('unavailable')
    expect(hasSkippedSaves(s)).toBe(true)
    const again = appReducer(s, {
      type: 'savesLoaded',
      players: [],
      storage: 'ready',
      skippedIds: [],
      droppedRunIds: [],
    })
    expect(again).toBe(s)
  })
})

describe('writeResult（C11）', () => {
  const base = readyState([player('a'), player('b')])

  it('失敗で writeFailed、その ID が書けたら ready に戻る', () => {
    const failed = run(base, { type: 'writeResult', id: 'a', ok: false })
    expect(failed.storage).toBe('writeFailed')
    expect(failed.failedIds).toEqual(['a'])
    expect(run(failed, { type: 'writeResult', id: 'a', ok: true }).storage).toBe('ready')
  })

  it('ほかの ID の成功では ready に戻らない', () => {
    const failed = run(base, { type: 'writeResult', id: 'a', ok: false })
    const other = run(failed, { type: 'writeResult', id: 'b', ok: true })
    expect(other).toBe(failed)
    expect(other.storage).toBe('writeFailed')
  })

  it('同じ ID の失敗の繰り返しでは、同じ参照を返す（effect が回り続けない）', () => {
    const failed = run(base, { type: 'writeResult', id: 'a', ok: false })
    expect(appReducer(failed, { type: 'writeResult', id: 'a', ok: false })).toBe(failed)
  })

  it('書けていた ID の成功では何も変えない', () => {
    expect(appReducer(base, { type: 'writeResult', id: 'a', ok: true })).toBe(base)
  })

  it('メモリ版（unavailable）では状態を変えない', () => {
    const s = run(contentOnly(), {
      type: 'savesLoaded',
      players: [],
      storage: 'unavailable',
      skippedIds: [],
      droppedRunIds: [],
    })
    expect(appReducer(s, { type: 'writeResult', id: 'a', ok: false })).toBe(s)
  })
})

describe('storageView（C7）', () => {
  it('ready なら知らせを出さず、「次も ここから」を出す', () => {
    const s = readyState([player('a')])
    expect(storageNotice(s)).toBeNull()
    expect(isSaving(s)).toBe(true)
    expect(needsUnloadGuard(s)).toBe(false)
  })

  it('unavailable なら知らせと、閉じる前の確かめ。「次も ここから」は出さない', () => {
    const s = run(contentOnly(), {
      type: 'savesLoaded',
      players: [player('a')],
      storage: 'unavailable',
      skippedIds: [],
      droppedRunIds: [],
    })
    expect(storageNotice(s)?.adult).toHaveLength(2)
    expect(isSaving(s)).toBe(false)
    expect(needsUnloadGuard(s)).toBe(true)
  })

  it('writeFailed でも「次も ここから」は出さず、閉じる前に確かめる', () => {
    const s = run(readyState([player('a')]), { type: 'writeResult', id: 'a', ok: false })
    expect(storageNotice(s)).not.toBeNull()
    expect(isSaving(s)).toBe(false)
    expect(needsUnloadGuard(s)).toBe(true)
  })

  it('プレイヤーがいなければ、閉じる前の確かめは出さない', () => {
    const s = run(contentOnly(), {
      type: 'savesLoaded',
      players: [],
      storage: 'unavailable',
      skippedIds: [],
      droppedRunIds: [],
    })
    expect(needsUnloadGuard(s)).toBe(false)
  })
})

describe('タイトルの［始める］の移り先', () => {
  it('プレイヤーがいなければ作成、いれば選択', () => {
    expect(startRoute(readyState())).toBe('create')
    expect(startRoute(readyState([player('a')]))).toBe('select')
  })

  it('読めるプレイヤーが0人でも、読めないデータがあれば選択の画面へ（知らせと読み込みを見せる）', () => {
    const s = run(contentOnly(), {
      type: 'savesLoaded',
      players: [],
      storage: 'ready',
      skippedIds: ['z'],
      droppedRunIds: [],
    })
    expect(startRoute(s)).toBe('select')
  })
})

describe('ファイルからの読み込み（C10）', () => {
  it('加えたプレイヤーは、作った順に並ぶ（次に起動したときと同じ並び）', () => {
    const later = { ...player('b'), profile: { ...player('b').profile, createdAt: 50 } }
    const earlier = { ...player('a'), profile: { ...player('a').profile, createdAt: 10 } }
    const s = run(readyState([later]), {
      type: 'importLoaded',
      outcome: { ok: true, save: earlier, runDropped: false },
    })
    expect(s.players.map((p) => p.id)).toEqual(['a', 'b'])
  })

  it('読み込んだファイルの run を修復で捨てたら、そのプレイヤーを選んだときに1回知らせる', () => {
    const s = run(
      readyState(),
      { type: 'importLoaded', outcome: { ok: true, save: player('a'), runDropped: true } },
      { type: 'selectPlayer', id: 'a', now: 1 },
    )
    expect(s.notice).toBe('runDropped')
  })

  it('違う ID なら加えて、選択の画面で「読み込んだよ」', () => {
    const s = run(readyState([player('a')]), {
      type: 'importLoaded',
      outcome: { ok: true, save: player('b', 10), runDropped: false },
    })
    expect(s.players.map((p) => p.id)).toEqual(['a', 'b'])
    expect(s.route).toBe('select')
    expect(s.importState?.kind).toBe('writing')
    const action = {
      type: 'writeResult' as const,
      id: 'b',
      save: s.players.find((p) => p.id === 'b'),
    }
    expect(run(s, { ...action, ok: false }).importState).toEqual({
      kind: 'error',
      reason: 'failed',
    })
    expect(run(s, { ...action, ok: true, localOnly: true }).importState).toEqual({
      kind: 'localOnly',
    })
    expect(run(s, { ...action, ok: true }).importState).toEqual({ kind: 'done', name: 'pb' })
  })

  it('作成の画面（プレイヤーなし）から読み込んでも、選択の画面に移る', () => {
    const s = run(
      readyState(),
      { type: 'navigate', route: 'create', now: 1 },
      { type: 'importLoaded', outcome: { ok: true, save: player('b'), runDropped: false } },
    )
    expect(s.route).toBe('select')
  })

  it('同じ ID なら確かめを出す。やめれば変わらない', () => {
    const base = readyState([player('a', 30, 100)])
    const asked = run(base, {
      type: 'importLoaded',
      outcome: { ok: true, save: player('a', 0, 50), runDropped: false },
    })
    expect(asked.importState?.kind).toBe('confirm')
    expect(asked.players).toBe(base.players)
    const view = importConfirmView(asked, BALANCE)
    expect(view?.older).toBe(true)
    const cancelled = run(asked, { type: 'importResolve', accept: false })
    expect(cancelled.importState).toBeNull()
    expect(cancelled.players).toBe(base.players)
  })

  it('承認で置き換える。今のプレイヤーなら、選び直してもらう（演出の印も初期化）', () => {
    const selected = run(readyState([player('a', 30, 100)]), {
      type: 'selectPlayer',
      id: 'a',
      now: 1,
    })
    expect(selected.currentId).toBe('a')
    const incoming = player('a', 50, 200)
    const s = run(
      selected,
      { type: 'navigate', route: 'select', now: 2 },
      { type: 'importLoaded', outcome: { ok: true, save: incoming, runDropped: false } },
    )
    expect(importConfirmView(s, BALANCE)?.older).toBe(false)
    const replaced = run(s, { type: 'importResolve', accept: true })
    expect(replaced.players).toEqual([incoming])
    expect(replaced.currentId).toBeNull()
    expect(replaced.playedKey).toBeNull()
    expect(replaced.transition).toBeNull()
    expect(replaced.route).toBe('select')
  })

  it('この端末の読めないデータと同じ ID なら、「読めません」とした確かめを出し、承認で加える（D13）', () => {
    const loaded = run(contentOnly(), {
      type: 'savesLoaded',
      players: [],
      storage: 'ready',
      skippedIds: ['a'],
      droppedRunIds: [],
    })
    const asked = run(loaded, {
      type: 'importLoaded',
      outcome: { ok: true, save: player('a'), runDropped: false },
    })
    expect(importConfirmView(asked, BALANCE)).toMatchObject({ current: 'unreadable', older: false })
    const added = run(asked, { type: 'importResolve', accept: true })
    expect(added.players.map((p) => p.id)).toEqual(['a'])
    expect(added.skippedIds).toEqual([])
  })

  it('エラーは importState に入り、閉じると消える', () => {
    const s = run(readyState(), { type: 'importLoaded', outcome: { ok: false, reason: 'newer' } })
    expect(s.importState).toEqual({ kind: 'error', reason: 'newer' })
    expect(run(s, { type: 'importDismiss' }).importState).toBeNull()
  })
})

describe('再開（C12）と、run を捨てたときの知らせ（D5）', () => {
  /** 出題中・不正解の結果表示・ザコに勝った直後の3つの場面 */
  const started = () => enter(player('a', 30), ctx, 2)
  const scenes: Record<string, Save> = {
    question: choose(started(), ctx),
    result: answerWrong(choose(started(), ctx), ctx),
    won: fightUntilEnd(started(), ctx, true),
  }

  for (const [name, save] of Object.entries(scenes)) {
    it(`読み込んで［続きから］で、演出を再生し直さずに同じ場面に戻る（${name}）`, () => {
      const s = run(
        readyState([save]),
        { type: 'navigate', route: 'select', now: 1 },
        { type: 'selectPlayer', id: 'a', now: 2 },
        { type: 'navigate', route: 'play', now: 3 },
      )
      expect(isPlaying(s)).toBe(false)
      expect(currentSave(s)).toBe(save)
      expect(screenOf(s, false)).not.toBe('map')
    })
  }

  it('run を捨てたプレイヤーを選ぶと、マップで1回だけ知らせる', () => {
    const loaded = run(contentOnly(), {
      type: 'savesLoaded',
      players: [player('a'), player('b')],
      storage: 'ready',
      skippedIds: [],
      droppedRunIds: ['a'],
    })
    const selected = run(loaded, { type: 'selectPlayer', id: 'a', now: 1 })
    expect(selected.notice).toBe('runDropped')
    const back = run(
      selected,
      { type: 'navigate', route: 'title', now: 2 },
      { type: 'selectPlayer', id: 'a', now: 3 },
    )
    expect(back.notice).toBeNull()
    expect(run(loaded, { type: 'selectPlayer', id: 'b', now: 1 }).notice).toBeNull()
  })
})

describe('セーブデータを消す', () => {
  const base = () =>
    run(
      contentOnly(),
      {
        type: 'savesLoaded',
        players: [player('a', 0, 1), player('b', 0, 2)],
        storage: 'ready',
        skippedIds: [],
        droppedRunIds: ['a'],
      },
      { type: 'navigate', route: 'select', now: 1 },
    )
  const ask = (s: AppState) => run(s, { type: 'deleteOpen' }, { type: 'deleteChoose', id: 'a' })

  it('選ぶ → 確かめる → 消えたと分かってから、その人だけを一覧から外す', () => {
    const asked = ask(base())
    expect(deleteConfirmView(asked, BALANCE)).toMatchObject({ name: 'pa', updatedAt: 1 })
    const working = run(asked, { type: 'deleteAccept' })
    expect(working.players).toHaveLength(2)
    // 消している間は閉じられない
    expect(run(working, { type: 'deleteClose' })).toBe(working)
    const done = run(working, { type: 'deleteResult', id: 'a', ok: true })
    expect(done.players.map((p) => p.id)).toEqual(['b'])
    expect(done.droppedRunIds).toEqual([])
    expect(done.deletion).toEqual({ kind: 'done', name: 'pa' })
    expect(run(done, { type: 'deleteClose' }).deletion).toBeNull()
  })
  it('やめたら何も変わらない。消せなかったら、一覧に残して知らせる', () => {
    const s = base()
    expect(run(ask(s), { type: 'deleteClose' })).toEqual(s)
    const failed = run(
      ask(s),
      { type: 'deleteAccept' },
      { type: 'deleteResult', id: 'a', ok: false },
    )
    expect(failed.players).toHaveLength(2)
    expect(failed.deletion).toEqual({ kind: 'failed' })
  })
  it('書けなかった人を消したら、保存の知らせも消え、書き直さない。確かめなしでは消えない', () => {
    const s = run(base(), { type: 'writeResult', id: 'a', ok: false })
    expect(s.storage).toBe('writeFailed')
    const done = run(ask(s), { type: 'deleteAccept' }, { type: 'deleteResult', id: 'a', ok: true })
    expect(done).toMatchObject({ storage: 'ready', failedIds: [] })
    expect(run(s, { type: 'deleteResult', id: 'a', ok: true })).toBe(s)
    expect(run(s, { type: 'deleteAccept' })).toBe(s)
  })
  it('遊んでいる途中の画面からは開けない', () => {
    const s = run(base(), { type: 'selectPlayer', id: 'a', now: 2 })
    expect(run(s, { type: 'deleteOpen' })).toBe(s)
  })
})
it('取込の書込失敗では旧一覧と読めないIDに戻し、完了にしない', () => {
  const save = player('a', 30)
  for (const initial of [readyState([player('a', 10)]), { ...readyState(), skippedIds: ['a'] }]) {
    const failed = run(
      initial,
      { type: 'importLoaded', outcome: { ok: true, save, runDropped: true } },
      { type: 'importResolve', accept: true },
      { type: 'writeResult', save, id: 'a', ok: false },
    )
    expect(failed.players).toBe(initial.players)
    expect(failed.skippedIds).toBe(initial.skippedIds)
    expect(failed.droppedRunIds).toBe(initial.droppedRunIds)
    expect(failed.importState?.kind).toBe('error')
  }
})
