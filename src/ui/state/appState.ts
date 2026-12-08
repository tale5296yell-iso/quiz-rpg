// 画面の状態と、画面からの操作（M3 の 2.2）。
// 画面の状態は保存しない（M3 のプレイヤーはメモリ上だけ。M4 で players を Dexie に置き換える）。

import type { SaveV1 } from '../../data/saveSchema.ts'
import type { Content } from '../../data/schema.ts'
import type { Balance } from '../../game/balance.ts'
import type { GameContext } from '../../game/context.ts'
import type { ActionBody } from '../../game/run.ts'
import type { Difficulty, DisplayMode } from '../../game/types.ts'
import type { DeviceSettings } from '../device/deviceSettings.ts'
import type { CueKind } from '../effects/timeline.ts'
import type { PlaytestLog } from '../playtest/log.ts'

/** run がないときの画面と、遊んでいる最中（play）。play のときだけ run から画面を決める（D20） */
export type Route = 'title' | 'select' | 'create' | 'map' | 'play' | 'afterClear'

export type ContentState =
  | { readonly status: 'loading' }
  | {
      readonly status: 'ready'
      readonly content: Content
      /** 端末の設定を上書きする前のバランス */
      readonly baseBalance: Balance
      readonly ctx: GameContext
    }
  | { readonly status: 'error'; readonly message: string }

/** 直前の行動の前の save（演出の値を決めるため。D23） */
export type Transition = { readonly key: string; readonly from: SaveV1 | null }

export type AppState = {
  readonly content: ContentState
  readonly players: readonly SaveV1[]
  readonly currentId: string | null
  readonly route: Route
  readonly settingsOpen: boolean
  readonly spellMenuOpen: boolean
  /** 撤退の確かめを開いている（設定のモーダルの上。sceneKey に含めて入力止めを効かせる。M3 の T7） */
  readonly confirmExit: boolean
  readonly device: DeviceSettings
  /** 再生し終えた演出の key（`save.id:eventSeq`）。D23 */
  readonly playedKey: string | null
  readonly transition: Transition | null
  readonly playtestLog: PlaytestLog
}

/** 行動を、どこから操作したか（プレイテストの記録に使う） */
export type Via = 'shortcut' | 'menu' | 'button' | 'auto'

export type AppAction =
  | { readonly type: 'contentLoaded'; readonly content: Content; readonly balance: Balance }
  | { readonly type: 'contentFailed'; readonly message: string }
  | {
      readonly type: 'createPlayer'
      readonly id: string
      readonly now: number
      readonly name: string
      readonly difficulty: Difficulty
      readonly display: DisplayMode
    }
  | { readonly type: 'selectPlayer'; readonly id: string; readonly now: number }
  | { readonly type: 'navigate'; readonly route: Route; readonly now: number }
  | {
      readonly type: 'game'
      /** 画面が描いたときの eventSeq */
      readonly seq: number
      /** 続けて行う行動（2つ目は1つ目の結果の eventSeq で行う。D2） */
      readonly bodies: readonly ActionBody[]
      readonly via: Via
      readonly now: number
    }
  | { readonly type: 'setDifficulty'; readonly difficulty: Difficulty; readonly now: number }
  | { readonly type: 'setDisplay'; readonly display: DisplayMode; readonly now: number }
  | { readonly type: 'spellMenu'; readonly open: boolean; readonly now: number }
  | { readonly type: 'settings'; readonly open: boolean; readonly now: number }
  | { readonly type: 'confirmExit'; readonly open: boolean }
  | { readonly type: 'resetTutorial'; readonly playerId: string }
  | { readonly type: 'setDevice'; readonly device: DeviceSettings }
  | { readonly type: 'clearLog'; readonly playerId: string | 'all' }
  | { readonly type: 'playbackDone'; readonly key: string; readonly now: number }
  | { readonly type: 'cueSkipped'; readonly cue: CueKind; readonly now: number }
  /** 開発用パネルから（D21）。reducer は src/dev を import しない */
  | { readonly type: 'debug'; readonly apply: (save: SaveV1) => SaveV1 }

/** 演出の key */
export function playKey(save: SaveV1): string {
  return `${save.id}:${save.eventSeq}`
}

export function currentSave(state: AppState): SaveV1 | null {
  if (state.currentId === null) return null
  return state.players.find((p) => p.id === state.currentId) ?? null
}

export function readyCtx(state: AppState): GameContext | null {
  return state.content.status === 'ready' ? state.content.ctx : null
}

/** 演出の再生中か（描画の中で決める。cue が0個の行動では reducer が再生済みにしている。D23） */
export function isPlaying(state: AppState): boolean {
  const save = currentSave(state)
  return save !== null && state.route === 'play' && state.playedKey !== playKey(save)
}
