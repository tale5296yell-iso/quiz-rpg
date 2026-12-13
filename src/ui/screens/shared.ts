// 画面が共通に使うもの（M3 の 2.2）。

import type { Dispatch } from 'react'
import type { Save } from '../../data/saveSchema.ts'
import type { GameContext } from '../../game/context.ts'
import type { ActionBody } from '../../game/run.ts'
import type { DisplayMode } from '../../game/types.ts'
import { areaSeed } from '../device/ids.ts'
import type { Cue } from '../effects/timeline.ts'
import type { GuardOptions } from '../effects/useInputGuard.ts'
import type { AppAction, AppState, Via } from '../state/appState.ts'
import type { StoryUi } from '../story/types.ts'

export type ScreenProps = {
  readonly state: AppState
  readonly dispatch: Dispatch<AppAction>
  /** 入力を受け付けるときだけ fn を呼ぶハンドラを返す（再生中と、場面が切り替わった直後は捨てる。D10） */
  readonly guard: (fn: () => void, options?: GuardOptions) => () => void
  readonly mode: DisplayMode
}

export type PlayProps = ScreenProps & {
  readonly save: Save
  readonly ctx: GameContext
  /** 再生中の cue（なければ null） */
  readonly cue: Cue | null
  readonly cueIndex: number
  /** 今の cue を出し始めた時刻（文字送りの起点。まだなければ null。M9 の D3） */
  readonly cueStartedAt: number | null
  /** 今の cue の文を、タップで全文出した */
  readonly revealed: boolean
  /** 再生中でも、ジャンル・答えを押してよい（スキル・呪文の知らせだけが残っている） */
  readonly interruptible: boolean
  /** 再生を今すぐ終える */
  readonly finishPlayback: () => void
  /** 開発用の ?autonext（正解の結果表示を自動で進める試し。M9 の D6。なければ null） */
  readonly autoNextMs: number | null
  /** 開発ビルドの ?seed（なければ null） */
  readonly fixedSeed: number | null
  /** 出題中の問題の ID を表示する（?debug か、隠しパネルの設定。D28） */
  readonly showQuestionId: boolean
  /** 物語の部品と文（物語を入れた版だけ。本番は null で、今までの画面のまま。M22 の D1） */
  readonly story: StoryUi | null
  /** 物語の場面を出している（地図の知らせなどを待たせる） */
  readonly storyOpen: boolean
  /** プロローグを見終えて、地図へ下りてくる演出の間（M22） */
  readonly arriving: boolean
}

/** ゲームの行動を送る（画面が描いたときの eventSeq で。D18） */
export function sendGame(
  dispatch: Dispatch<AppAction>,
  save: Save,
  bodies: readonly ActionBody[],
  via: Via = 'button',
): void {
  dispatch({ type: 'game', seq: save.eventSeq, bodies, via, now: Date.now() })
}

/** 修行を始める（M21 の D2）。again なら、終わった修行から出てから、すぐ次を始める */
export function enterTraining(
  dispatch: Dispatch<AppAction>,
  save: Save,
  areaId: string,
  fixedSeed: number | null,
  party: readonly string[],
  again = false,
): void {
  const start: ActionBody = {
    type: 'startTraining',
    areaId,
    seed: areaSeed(fixedSeed, save.eventSeq),
    party: [...party],
  }
  sendGame(dispatch, save, again ? [{ type: 'exit' }, start] : [start])
}

/**
 * ステージに入る（シードは画面が作る。D11）。switchRun なら、このエリアの別のステージの run から出てから入る
 * （M13 の D4。出る → 入るを1回の操作で送る）
 */
export function enterStage(
  dispatch: Dispatch<AppAction>,
  save: Save,
  areaId: string,
  stageIndex: number,
  fixedSeed: number | null,
  party: readonly string[],
  switchRun = false,
): void {
  const start: ActionBody = {
    type: 'startStage',
    areaId,
    stageIndex,
    seed: areaSeed(fixedSeed, save.eventSeq),
    party: [...party],
  }
  sendGame(dispatch, save, switchRun ? [{ type: 'exit' }, start] : [start])
}
