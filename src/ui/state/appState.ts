// 画面の状態と、画面からの操作（M3 の 2.2、M4 の 2.2・2.6・2.7）。
// 画面の状態そのものは保存しない。players の Save は、App の effect が保存先に書く（M4 の D1。reducer は純粋なまま）。

import type { Save } from '../../data/saveSchema.ts'
import type { Content } from '../../data/schema.ts'
import type { Balance } from '../../game/balance.ts'
import type { GameContext } from '../../game/context.ts'
import type { ActionBody } from '../../game/run.ts'
import type { Difficulty, DisplayMode } from '../../game/types.ts'
import type { DeviceSettings } from '../device/deviceSettings.ts'
import type { CueKind } from '../effects/timeline.ts'
import type { PlaytestLog } from '../playtest/log.ts'

/** run がないときの画面と、遊んでいる最中（play）。play のときだけ run から画面を決める（D20） */
/**
 * 画面の行き先。afterClear は「クリアした直後の地図」（M10 の D6）。status・zukan は地図から開く（D9）。
 * stages はエリアのステージ一覧（M13 の D4。どのエリアかは stageAreaId）
 */
export type Route =
  | 'title'
  | 'select'
  | 'create'
  | 'map'
  | 'stages'
  | 'play'
  | 'afterClear'
  | 'status'
  | 'zukan'
  /** 仲間の一覧（M20 の D8） */
  | 'companions'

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
export type Transition = {
  readonly key: string
  readonly from: Save | null
  readonly fastBattle?: boolean
}

/**
 * 保存の状態（M4 の 2.6）。loading：保存先を読み終えるまで。ready：IndexedDB に保存できている。
 * unavailable：IndexedDB を開けない（メモリ版。閉じると消える）。writeFailed：書けなかったプレイヤーがいる。
 */
export type StorageStatus = 'loading' | 'ready' | 'unavailable' | 'writeFailed'

/** ファイルからの読み込みの結果（読む前の大きさの確かめを含む） */
export type ImportOutcome =
  /** runDropped：読み込みの修復で run を捨てた（そのプレイヤーを選んだときに1回知らせる。D5） */
  | { readonly ok: true; readonly save: Save; readonly runDropped: boolean }
  | { readonly ok: false; readonly reason: ImportError }

export type ImportError = 'failed' | 'newer' | 'tooLarge'

/** 読み込みの画面の状態（M4 の 2.7） */
export type ImportState =
  | { readonly kind: 'localOnly' }
  | {
      readonly kind: 'writing'
      readonly save: Save
      readonly before: {
        players: readonly Save[]
        skippedIds: readonly string[]
        droppedRunIds: readonly string[]
      }
    }
  | null
  /** 上書きの確かめ。current が 'unreadable' なら、この端末の読めないデータを上書きする（D13） */
  | {
      readonly kind: 'confirm'
      readonly incoming: Save
      readonly current: Save | 'unreadable'
      readonly runDropped: boolean
    }
  | { readonly kind: 'error'; readonly reason: ImportError }
  | { readonly kind: 'done'; readonly name: string }

/** セーブデータを消す窓（選ぶ → 確かめ → 消している → 終わり）。消えたことを確かめてから、一覧から外す */
export type DeletionState =
  | null
  | { readonly kind: 'choose' }
  | { readonly kind: 'confirm'; readonly id: string }
  | { readonly kind: 'working'; readonly id: string }
  | { readonly kind: 'failed' }
  | { readonly kind: 'done'; readonly name: string }

export type AppState = {
  readonly content: ContentState
  /** 本番で一時休止中のエリア。セーブには書き込まない。 */
  readonly paused: readonly string[]
  readonly players: readonly Save[]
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
  readonly deletion: DeletionState
  /** 設定で書き出した直後（「書き出したよ」を出す。設定を閉じると消える） */
  readonly exported: boolean
  readonly currentId: string | null
  readonly route: Route
  /** ステージ一覧で開いているエリア（route が stages のとき。M13 の D4）。route が afterClear のときは、ボスに勝ったエリア（M16） */
  readonly stageAreaId: string | null
  readonly settingsOpen: boolean
  /** 名前の編集は設定の中だけ。入力中の名前は保存しない。 */
  readonly renameOpen: boolean
  readonly spellMenuOpen: boolean
  /** 撤退の確かめを開いている（設定のモーダルの上。sceneKey に含めて入力止めを効かせる。M3 の T7） */
  readonly confirmExit: boolean
  readonly device: DeviceSettings
  /** 再生し終えた演出の key（`save.id:eventSeq`）。D23 */
  readonly playedKey: string | null
  /** 見終えた笛の結果の key（`save.id:eventSeq`。M20 の D3・D9。whistleBlown のある save で違えば、笛の演出を出す） */
  readonly whistleSeen: string | null
  /** 同じ一覧で今吹いた笛だけ、結果を閉じたら星を満たす。保存した成長履歴とは分ける。 */
  readonly whistleRefill: string | null
  /** 見終えた物語の場面の key（戦闘の上に出す場面を1回にする。M22 の D3） */
  readonly storySeenKey: string | null
  readonly transition: Transition | null
  readonly playtestLog: PlaytestLog
}

/** 行動を、どこから操作したか（プレイテストの記録に使う） */
export type Via = 'menu' | 'button'

export type AppAction =
  | {
      readonly type: 'contentLoaded'
      readonly content: Content
      readonly balance: Balance
      readonly paused?: readonly string[]
    }
  | { readonly type: 'contentFailed'; readonly message: string }
  /** 起動時に保存先を読み終えた（players は検証・修復の後。作った順） */
  | {
      readonly type: 'savesLoaded'
      readonly players: readonly Save[]
      readonly storage: 'ready' | 'unavailable'
      readonly skippedIds: readonly string[]
      readonly droppedRunIds: readonly string[]
    }
  /** 1件の put の結果 */
  | {
      readonly type: 'writeResult'
      readonly localOnly?: boolean
      readonly save?: Save
      readonly id: string
      readonly ok: boolean
    }
  /** ファイルを読み込んだ（検証の後） */
  | { readonly type: 'importLoaded'; readonly outcome: ImportOutcome }
  /** 上書きの確かめに答えた */
  | { readonly type: 'importResolve'; readonly accept: boolean }
  /** 読み込みの結果（エラー・完了）を閉じた */
  | { readonly type: 'importDismiss' }
  /** セーブデータを消す窓を開く（プレイヤー選択の画面だけ） */
  | { readonly type: 'deleteOpen' }
  /** 消すデータを選んだ（確かめの窓へ） */
  | { readonly type: 'deleteChoose'; readonly id: string }
  /** 確かめに「消す」と答えた */
  | { readonly type: 'deleteAccept' }
  /** 保存先から消した結果 */
  | { readonly type: 'deleteResult'; readonly id: string; readonly ok: boolean }
  /** やめる・閉じる */
  | { readonly type: 'deleteClose' }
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
  | {
      readonly type: 'navigate'
      readonly route: Route
      readonly now: number
      /** route が stages のとき、開くエリア */
      readonly areaId?: string
    }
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
  /** いつもの顔ぶれを決める（ステージ一覧で選び直したとき。M25） */
  | { readonly type: 'setParty'; readonly party: readonly string[]; readonly now: number }
  | { readonly type: 'setDisplay'; readonly display: DisplayMode; readonly now: number }
  | { readonly type: 'spellMenu'; readonly open: boolean; readonly now: number }
  | { readonly type: 'settings'; readonly open: boolean; readonly now: number }
  | { readonly type: 'editName'; readonly open: boolean }
  | {
      readonly type: 'renamePlayer'
      readonly playerId: string
      readonly name: string
      readonly now: number
    }
  | { readonly type: 'confirmExit'; readonly open: boolean }
  | { readonly type: 'resetTutorial'; readonly playerId: string }
  /** 地図の「おぼえた！」の知らせを閉じた（M15 の D4） */
  /**
   * 「行けるように なった！」の印を付ける（M16 の D4）。地図の知らせを閉じたときと、はじめてのクリアの窓を閉じたとき
   * （雲が晴れる遊べる入り口。地図への navigate と同じ操作の中で）
   */
  | { readonly type: 'areaOpenSeen'; readonly areaId: string; readonly now: number }
  /** 地図の「修行 できるよ」の案内を閉じた（M21 の D4） */
  | { readonly type: 'trainingOpenSeen'; readonly now: number }
  | { readonly type: 'setDevice'; readonly device: DeviceSettings }
  | { readonly type: 'clearLog'; readonly playerId: string | 'all' }
  | { readonly type: 'playbackDone'; readonly key: string; readonly now: number }
  /** 笛の演出と結果の窓を閉じた（M20 の D9） */
  | { readonly type: 'whistleSeen'; readonly key: string }
  /** 物語の場面・手紙を見終えた印を付ける（M22 の D9） */
  | { readonly type: 'castleHome'; readonly now: number }
  | { readonly type: 'storySeen'; readonly tips: readonly string[]; readonly now: number }
  /** 戦闘の上に出す場面を見終えた（この演出の間は、もう出さない） */
  | { readonly type: 'storyPlayed'; readonly key: string }
  | { readonly type: 'cueSkipped'; readonly cue: CueKind; readonly now: number }
  /** 開発用パネルから（D21）。reducer は src/dev を import しない */
  /** 開発用の操作。keepEvents なら出来事を残す（笛の演出を出すため。M20 の D13） */
  | { readonly type: 'debug'; readonly apply: (save: Save) => Save; readonly keepEvents?: boolean }

/** 演出の key */
export function playKey(save: Save): string {
  return `${save.id}:${save.eventSeq}`
}

export function currentSave(state: AppState): Save | null {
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
