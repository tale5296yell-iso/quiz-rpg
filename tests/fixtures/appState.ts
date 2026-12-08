// 画面の状態のテスト用の道具（M4）。コンテンツと保存先を読み終えた、プレイヤーのいない状態を作る。

import type { SaveV1 } from '../../src/data/saveSchema.ts'
import { BALANCE } from '../../src/game/balance.ts'
import { DEFAULT_DEVICE } from '../../src/ui/device/deviceSettings.ts'
import { emptyLog } from '../../src/ui/playtest/log.ts'
import { appReducer, initialState } from '../../src/ui/state/appReducer.ts'
import type { AppState } from '../../src/ui/state/appState.ts'
import { type FixtureName, fixtureContent } from './content.ts'

/** コンテンツを読み終え、保存先も読み終えた状態（storage は ready。players は引数のとおり） */
export function readyState(players: readonly SaveV1[] = [], name: FixtureName = 'full'): AppState {
  const loaded = appReducer(initialState(DEFAULT_DEVICE, emptyLog()), {
    type: 'contentLoaded',
    content: fixtureContent(name),
    balance: BALANCE,
  })
  return appReducer(loaded, {
    type: 'savesLoaded',
    players,
    storage: 'ready',
    skippedIds: [],
    droppedRunIds: [],
  })
}
