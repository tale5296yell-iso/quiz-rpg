// 画面の状態と、画面からの操作（M3 の 2.2、M4 の 2.2・2.6・2.7）。
// 画面の状態そのものは保存しない。players の SaveV1 は、App の effect が保存先に書く（M4 の D1。reducer は純粋なまま）。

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

/**
 * 保存の状態（M4 の 2.6）。loading：保存先を読み終えるまで。ready：IndexedDB に保存できている。
 * unavailable：IndexedDB を開けない（メモリ版。閉じると消える）。writeFailed：書けなかったプレイヤーがいる。
 */
export type StorageStatus = 'loading' | 'ready' | 'unavailable' | 'writeFailed'

/** ファイルからの読み込みの結果（読む前の大きさの確かめを含む） */
export type ImportOutcome =
  /** runDropped：読み込みの修復で run を捨てた（そのプレイヤーを選んだときに1回知らせる。D5） */
  | { readonly ok: true; readonly save: SaveV1; readonly runDropped: boolean }
  | { readonly ok: false; readonly reason: ImportError }

export type ImportError = 'failed' | 'newer' | 'tooLarge'

/** 読み込みの画面の状態（M4 の 2.7） */
export type ImportState =
  | null
  /** 上書きの確かめ。current が 'unreadable' なら、この端末の読めないデータを上書きする（D13） */
  | {
      readonly kind: 'confirm'
      readonly incoming: SaveV1
      readonly current: SaveV1 | 'unreadable'
      readonly runDropped: boolean
    }
  | { readonly kind: 'error'; readonly reason: ImportError }
  | { readonly kind: 'done'; readonly name: string }

export type AppState = {
  readonly content: ContentState
  readonly players: readonly SaveV1[]
  readonly storage: StorageStatus
  /** 書けなかったプレイヤーの ID（正はここだけ。次の変更で書き直す。M4 の 2.2） */
  readonly failedIds: readonly string[]
  /** この端末の、読めなかった保存データの ID（DB に残っている。D3） */
  readonly skippedIds: readonly string[]
  /** 読み込みの修復で run を捨てたプレイヤー（そのプレイヤーを選んだときに1回知らせる。D5） */
  readonly droppedRunIds: readonly string[]
  /** マップに出す、その起動中だけの知らせ */
  readonly notice: 'runDropped' | null
  readonly importState: ImportState
  /** 設定で書き出した直後（「書き出したよ」を出す。設定を閉じると消える） */
  readonly exported: boolean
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
export type Via = 'shortcut' | 'menu' | 'button'

export type AppAction =
  | { readonly type: 'contentLoaded'; readonly content: Content; readonly balance: Balance }
  | { readonly type: 'contentFailed'; readonly message: string }
  /** 起動時に保存先を読み終えた（players は検証・修復の後。作った順） */
  | {
      readonly type: 'savesLoaded'
      readonly players: readonly SaveV1[]
      readonly storage: 'ready' | 'unavailable'
      readonly skippedIds: readonly string[]
      readonly droppedRunIds: readonly string[]
    }
  /** 1件の put の結果 */
  | { readonly type: 'writeResult'; readonly id: string; readonly ok: boolean }
  /** ファイルを読み込んだ（検証の後） */
  | { readonly type: 'importLoaded'; readonly outcome: ImportOutcome }
  /** 上書きの確かめに答えた */
  | { readonly type: 'importResolve'; readonly accept: boolean }
  /** 読み込みの結果（エラー・完了）を閉じた */
  | { readonly type: 'importDismiss' }
  /** 設定から書き出した */
  | { readonly type: 'exported' }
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
