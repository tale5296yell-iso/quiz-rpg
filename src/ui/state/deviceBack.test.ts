import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { enter, fresh } from '../../../tests/fixtures/play.ts'
import { DEFAULT_DEVICE } from '../device/deviceSettings.ts'
import { emptyLog } from '../playtest/log.ts'
import { appReducer, initialState } from './appReducer.ts'
import { deviceBackAction } from './deviceBack.ts'

describe('端末の戻る（窓がない場合）', () => {
  it('地図へ戻れる画面と、地図からタイトルへの順を守る', () => {
    for (const screen of ['stages', 'status', 'zukan', 'companions'] as const) {
      expect(deviceBackAction(screen, 1)).toEqual({ type: 'navigate', route: 'map', now: 1 })
    }
    expect(deviceBackAction('map', 2)).toEqual({ type: 'navigate', route: 'select', now: 2 })
    for (const screen of ['select', 'create'] as const) {
      expect(deviceBackAction(screen, 3)).toEqual({ type: 'navigate', route: 'title', now: 3 })
    }
  })

  it('戦闘中・道中は設定を開くだけで、進行と保存データに触れない', () => {
    const save = enter(fresh(), fixtureContext('full'), 1)
    const state = {
      ...initialState(DEFAULT_DEVICE, emptyLog()),
      currentId: save.id,
      players: [save],
      route: 'play' as const,
    }
    for (const screen of ['battle', 'interlude'] as const) {
      const action = deviceBackAction(screen, 1)
      if (action === null) throw new Error('設定が開かない')
      const next = appReducer(state, action)
      expect(next).toEqual({ ...state, settingsOpen: true })
      expect(next.players).toBe(state.players)
    }
  })

  it('タイトルや結果の画面からは、別の画面に進めない', () => {
    for (const screen of ['title', 'afterClear', 'stageClear', 'victory', 'defeat'] as const) {
      expect(deviceBackAction(screen, 1)).toBeNull()
    }
  })
})
