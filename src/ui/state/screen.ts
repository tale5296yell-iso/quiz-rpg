// 状態から、出す画面を決める（M3 の 2.3・D20・D23）。純粋関数。
// route が play のときだけ run から決める（run が残っていても、マップに「つづきから」を出せるように）。
// 勝利・敗北の画面は、演出の再生が終わってから出す（「たおした！」を戦闘画面で見せる）。

import { spellsLearnedOnWin } from '../../game/save.ts'
import { isStageClearScene, isTrainingClearScene } from '../../game/stages.ts'
import { INPUT_GUARD_MS, LONG_INPUT_GUARD_MS, WIN_INPUT_GUARD_MS } from '../effects/playback.ts'
import { type AppState, currentSave } from './appState.ts'

export type Screen =
  | 'title'
  | 'select'
  | 'create'
  | 'map'
  | 'stages'
  | 'afterClear'
  | 'status'
  | 'zukan'
  | 'companions'
  | 'interlude'
  | 'stageClear'
  | 'battle'
  | 'victory'
  | 'defeat'

export function screenOf(state: AppState, playing: boolean): Screen {
  const save = currentSave(state)
  if (state.content.status !== 'ready' || save === null) {
    return state.route === 'select' || state.route === 'create' ? state.route : 'title'
  }
  switch (state.route) {
    case 'title':
    case 'select':
    case 'create':
    case 'map':
    case 'afterClear':
    case 'status':
    case 'zukan':
    case 'companions':
      return state.route
    case 'stages':
      return state.stageAreaId === null ? 'map' : 'stages'
    case 'play': {
      const run = save.run
      if (run === null) return 'map'
      const battle = run.battle
      if (battle === null) return 'interlude'
      if (battle.phase === 'won') {
        // ザコに勝って呪文を覚えていなければ、戦闘画面のメッセージ欄に結果をまとめて出す（D31・10.10）
        if (playing) return 'battle'
        // ボスのいないステージの最後のザコ：ステージクリアの画面1枚にまとめる（M13 の D4）
        const area = state.content.ctx.index.areaById.get(run.areaId)
        if (area !== undefined && isStageClearScene(save, area)) return 'stageClear'
        // 修行クリアも同じ骨組みの画面（M21 の D5）
        if (isTrainingClearScene(save)) return 'stageClear'
        return battle.isBoss || spellsLearnedOnWin(save).length > 0 ? 'victory' : 'battle'
      }
      if (battle.phase === 'lost') return playing ? 'battle' : 'defeat'
      return 'battle'
    }
  }
}

/**
 * 場面の識別子（入力を捨てる「切り替わった直後」の判定に使う。D10）。
 * 画面・プレイヤー・eventSeq・演出の再生中か・開いているモーダルのどれかが変われば、別の場面とみなす。
 * 再生の終わりも切り替わりにする（結果表示は画面が変わらないので、演出を飛ばす連打が［つぎへ］に当たらないように）。
 */
export function sceneKey(state: AppState, screen: Screen, playing: boolean): string {
  const save = currentSave(state)
  return [
    screen,
    save?.id ?? '-',
    save?.eventSeq ?? '-',
    playing,
    state.settingsOpen,
    state.renameOpen,
    state.spellMenuOpen,
    state.confirmExit,
    state.deletion?.kind ?? '-',
  ].join(':')
}

/**
 * 場面が切り替わった直後に入力を捨てる時間。ザコに勝った後だけ長くする（とどめの［次へ］の連打で、
 * 結果のまとめやスキルの説明を読まずに抜けないように。ぬしに勝ってスキルを覚えた画面は特に長く。T4・10.10）。
 */
export function inputGuardMs(state: AppState, screen: Screen): number {
  const save = currentSave(state)
  const battle = save?.run?.battle
  if (save === null || battle === null || battle === undefined) return INPUT_GUARD_MS
  if (battle.phase !== 'won') return INPUT_GUARD_MS
  // ぬしのクリアの画面は、枚ごとに自分で止める（BossClearScreen.tsx）
  if (battle.isBoss) return INPUT_GUARD_MS
  if (screen === 'victory' && spellsLearnedOnWin(save).length > 0) return LONG_INPUT_GUARD_MS
  // ステージクリア：とどめの連打で［次の ステージへ］に当たらないように
  if (screen === 'stageClear') return WIN_INPUT_GUARD_MS
  return screen === 'battle' ? WIN_INPUT_GUARD_MS : INPUT_GUARD_MS
}
