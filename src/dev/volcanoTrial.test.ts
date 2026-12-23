import { describe, expect, it } from 'vitest'
import { readyState } from '../../tests/fixtures/appState.ts'
import { answerRight, battleOf, choose, fresh, runOf } from '../../tests/fixtures/play.ts'
import { loadContent } from '../data/load.ts'
import { decodeSave } from '../db/decode.ts'
import { BALANCE } from '../game/balance.ts'
import { retryBoostActive } from '../game/damage.ts'
import { companionInfo } from '../game/party.ts'
import { skillStatus } from '../game/skills.ts'
import { appReducer } from '../ui/state/appReducer.ts'
import { currentSave, readyCtx } from '../ui/state/appState.ts'
import { planWrites } from '../ui/state/persist.ts'
import { screenOf } from '../ui/state/screen.ts'
import { trialActions } from './volcanoTrial.ts'

const original = fresh()
const state = appReducer(readyState([original]), {
  type: 'contentLoaded',
  content: await loadContent(),
  balance: BALANCE,
})
const ctx = readyCtx(state)
if (!ctx) throw new Error('コンテンツがありません')

describe('タイトルから火山の戦闘を試す', () => {
  for (const kind of ['boss', 'retry', 'road'] as const) {
    it.each([27, 50] as const)(
      `${kind} Lv%d は新規作成したプレイヤーだけで戦闘・回答・再開できる`,
      (level) => {
        const next = trialActions(state, kind, level, 'trial', 1).reduce(appReducer, state)
        const s = currentSave(next)
        if (!s) throw new Error('開始できません')
        expect(screenOf(next, false)).toBe('battle')
        expect(next.players[0]).toBe(original)
        expect(planWrites(state.players, next.players, next.storage, []).writes).toEqual([s])
        expect(battleOf(s).monsterId).toBe(
          kind === 'road' ? 'gotsutokage-volcano' : 'gouen-volcano',
        )
        expect(retryBoostActive(s, ctx.balance)).toBe(kind === 'retry')
        expect(runOf(s).members).toHaveLength(3)
        for (const m of runOf(s).members) {
          expect(companionInfo(s, m.id, ctx)?.level).toBe(level)
          expect(m.cooldown).toBe(0)
        }
        if (kind === 'road') expect(skillStatus(s, 'gouen-volcano', ctx).usable).toBe(true)
        expect(decodeSave(s, ctx)).toEqual({ ok: true, save: s, repairs: [] })
        const result = answerRight(choose(s, ctx), ctx)
        const attack = result.events.find((e) => e.type === 'playerAttack')
        expect(attack?.weakness).toBe(true)
        expect(attack?.hits).toHaveLength(3)
        expect(trialActions(next, kind, level, 'another', 2)).toEqual([])
      },
    )
  }
  it('既存ID・読み込めないID・読み込み中・火山がない場合は追加しない', () => {
    expect(trialActions(state, 'boss', 27, original.id, 1)).toEqual([])
    expect(trialActions({ ...state, skippedIds: ['trial'] }, 'boss', 27, 'trial', 1)).toEqual([])
    expect(trialActions({ ...state, storage: 'loading' }, 'boss', 27, 'trial', 1)).toEqual([])
    expect(trialActions(readyState(), 'boss', 27, 'trial', 1)).toEqual([])
  })
})

describe('海の底の神殿の試遊', () => {
  it.each(['boss', 'road', 'retry', 'entrance'] as const)('%s の新規データで再開できる', (kind) => {
    const entrance = kind === 'entrance'
    const next = trialActions(
      state,
      kind === 'entrance' ? 'boss' : kind,
      28,
      'new',
      1,
      'seatemple',
      entrance,
    ).reduce(appReducer, state)
    const s = currentSave(next)
    if (!s) throw new Error('試遊できません')
    expect(next.players[0]).toBe(original)
    expect(decodeSave(s, ctx)).toEqual({ ok: true, save: s, repairs: [] })
    if (entrance) {
      expect(s.progress.clearedAreaIds).toHaveLength(10)
      expect(screenOf(next, false)).toBe('map')
    } else {
      expect(battleOf(s).monsterId).toBe(
        kind === 'road' ? 'ryugu-seatemple' : 'tamategame-seatemple',
      )
      expect(retryBoostActive(s, ctx.balance)).toBe(kind === 'retry')
      expect(screenOf(next, false)).toBe('battle')
    }
  })
})

describe('おもちゃの国の試遊', () => {
  it.each(['boss', 'road', 'retry', 'entrance'] as const)('%s の新規データで再開できる', (kind) => {
    const entrance = kind === 'entrance'
    const next = trialActions(
      state,
      kind === 'entrance' ? 'boss' : kind,
      28,
      'new',
      1,
      'toyland',
      entrance,
    ).reduce(appReducer, state)
    const s = currentSave(next)
    if (!s) throw new Error('試遊できません')
    expect(next.players[0]).toBe(original)
    expect(decodeSave(s, ctx)).toEqual({ ok: true, save: s, repairs: [] })
    if (entrance) {
      expect(s.progress.clearedAreaIds).toHaveLength(11)
      expect(screenOf(next, false)).toBe('map')
    } else {
      expect(battleOf(s).monsterId).toBe(
        kind === 'road' ? 'burikinaito-toyland' : 'nikoperi-toyland',
      )
      expect(retryBoostActive(s, ctx.balance)).toBe(kind === 'retry')
      if (kind === 'road') expect(skillStatus(s, 'nikoperi-toyland', ctx).usable).toBe(true)
      expect(screenOf(next, false)).toBe('battle')
    }
  })
})
