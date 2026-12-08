// 画面が共通に使うもの（M3 の 2.2）。

import type { Dispatch } from 'react'
import type { SaveV1 } from '../../data/saveSchema.ts'
import type { GameContext } from '../../game/context.ts'
import type { ActionBody } from '../../game/run.ts'
import type { DisplayMode } from '../../game/types.ts'
import { areaSeed } from '../device/ids.ts'
import type { Cue } from '../effects/timeline.ts'
import type { AppAction, AppState, Via } from '../state/appState.ts'

export type ScreenProps = {
  readonly state: AppState
  readonly dispatch: Dispatch<AppAction>
  /** 入力を受け付けるときだけ fn を呼ぶハンドラを返す（再生中と、場面が切り替わった直後は捨てる。D10） */
  readonly guard: (fn: () => void) => () => void
  readonly mode: DisplayMode
}

export type PlayProps = ScreenProps & {
  readonly save: SaveV1
  readonly ctx: GameContext
  /** 再生中の cue（なければ null） */
  readonly cue: Cue | null
  readonly cueIndex: number
  /** 開発ビルドの ?seed（なければ null） */
  readonly fixedSeed: number | null
  /** 出題中の問題の ID を表示する（?debug か、隠しパネルの設定。D28） */
  readonly showQuestionId: boolean
}

/** ゲームの行動を送る（画面が描いたときの eventSeq で。D18） */
export function sendGame(
  dispatch: Dispatch<AppAction>,
  save: SaveV1,
  bodies: readonly ActionBody[],
  via: Via = 'button',
): void {
  dispatch({ type: 'game', seq: save.eventSeq, bodies, via, now: Date.now() })
}

/** エリアに入る（シードは画面が作る。D11） */
export function enterArea(
  dispatch: Dispatch<AppAction>,
  save: SaveV1,
  areaId: string,
  fixedSeed: number | null,
): void {
  sendGame(dispatch, save, [
    { type: 'startArea', areaId, seed: areaSeed(fixedSeed, save.eventSeq) },
  ])
}
