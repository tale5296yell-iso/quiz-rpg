// 画面の切り替え（M3 の 2.3・D20・D23）

import { describe, expect, it } from 'vitest'
import { fixtureContent, fixtureContext } from '../../../tests/fixtures/content.ts'
import { act, fresh, runOf } from '../../../tests/fixtures/play.ts'
import type { SaveV1 } from '../../data/saveSchema.ts'
import { BALANCE } from '../../game/balance.ts'
import { DEFAULT_DEVICE } from '../device/deviceSettings.ts'
import { INPUT_GUARD_MS, LONG_INPUT_GUARD_MS, WIN_INPUT_GUARD_MS } from '../effects/playback.ts'
import { emptyLog } from '../playtest/log.ts'
import { appReducer, initialState } from './appReducer.ts'
import type { AppState, Route } from './appState.ts'
import { inputGuardMs, sceneKey, screenOf } from './screen.ts'

const ctx = fixtureContext('full')

function stateWith(save: SaveV1, route: Route): AppState {
  const loaded = appReducer(initialState(DEFAULT_DEVICE, emptyLog()), {
    type: 'contentLoaded',
    content: fixtureContent('full'),
    balance: BALANCE,
  })
  return { ...loaded, players: [save], currentId: save.id, route }
}

const inBattle = act(fresh(), { type: 'startArea', areaId: 'forest', seed: 1 }, ctx)

describe('screenOf', () => {
  it('プレイヤーを選んでいなければ route（title・select・create）', () => {
    const s = initialState(DEFAULT_DEVICE, emptyLog())
    expect(screenOf(s, false)).toBe('title')
    expect(screenOf({ ...s, route: 'select' }, false)).toBe('select')
  })

  it('run があっても route が map ならマップ（つづきからを出せる）', () => {
    expect(screenOf(stateWith(inBattle, 'map'), false)).toBe('map')
  })

  it('route が play なら run から決める', () => {
    expect(screenOf(stateWith(inBattle, 'play'), false)).toBe('battle')
    const interlude: SaveV1 = { ...inBattle, run: { ...runOf(inBattle), battle: null } }
    expect(screenOf(stateWith(interlude, 'play'), false)).toBe('interlude')
    expect(screenOf(stateWith(fresh(), 'play'), false)).toBe('map')
  })

  it('勝利・敗北の画面は、演出の再生中は戦闘画面のまま', () => {
    const run = runOf(inBattle)
    const battle = run.battle
    if (battle === null) throw new Error('戦闘中ではありません')
    const won: SaveV1 = { ...inBattle, run: { ...run, battle: { ...battle, phase: 'won' } } }
    expect(screenOf(stateWith(won, 'play'), true)).toBe('battle')
    // ザコの勝利で呪文を覚えていなければ、戦闘画面のまま（自動で次へ。D31）
    expect(screenOf(stateWith(won, 'play'), false)).toBe('battle')
    const learned: SaveV1 = { ...won, events: [{ type: 'spellLearned', spell: 'iyashi' }] }
    expect(screenOf(stateWith(learned, 'play'), false)).toBe('victory')
    const boss: SaveV1 = {
      ...inBattle,
      run: { ...run, battle: { ...battle, phase: 'won', isBoss: true } },
    }
    expect(screenOf(stateWith(boss, 'play'), false)).toBe('victory')
    const lost: SaveV1 = { ...inBattle, run: { ...run, battle: { ...battle, phase: 'lost' } } }
    expect(screenOf(stateWith(lost, 'play'), false)).toBe('defeat')
  })

  it('場面の識別子は、演出の再生が終わったときにも変わる（D10：連打が［つぎへ］に当たらない）', () => {
    const state = stateWith(inBattle, 'play')
    expect(sceneKey(state, 'battle', true)).not.toBe(sceneKey(state, 'battle', false))
    expect(sceneKey(state, 'battle', false)).toBe(sceneKey(state, 'battle', false))
    expect(sceneKey({ ...state, spellMenuOpen: true }, 'battle', false)).not.toBe(
      sceneKey(state, 'battle', false),
    )
  })
})

describe('inputGuardMs（T4・10.10）', () => {
  const run = runOf(inBattle)
  const battle = run.battle
  if (battle === null) throw new Error('戦闘中ではありません')
  const won: SaveV1 = { ...inBattle, run: { ...run, battle: { ...battle, phase: 'won' } } }

  it('ザコに勝った結果のまとめは少し長く、呪文を覚えた戦闘の間はもっと長い。それ以外はふつう', () => {
    expect(inputGuardMs(stateWith(won, 'play'), 'battle')).toBe(WIN_INPUT_GUARD_MS)
    const learned: SaveV1 = { ...won, events: [{ type: 'spellLearned', spell: 'miyaburu' }] }
    expect(inputGuardMs(stateWith(learned, 'play'), 'victory')).toBe(LONG_INPUT_GUARD_MS)
    const boss: SaveV1 = {
      ...won,
      run: { ...run, battle: { ...battle, phase: 'won', isBoss: true } },
    }
    expect(inputGuardMs(stateWith(boss, 'play'), 'victory')).toBe(INPUT_GUARD_MS)
    expect(inputGuardMs(stateWith(inBattle, 'play'), 'battle')).toBe(INPUT_GUARD_MS)
  })
})
