// 状態から、出す画面を決める（M3 の 2.3・D20・D23）。純粋関数。
// route が play のときだけ run から決める（run が残っていても、マップに「つづきから」を出せるように）。
// 勝利・敗北の画面は、演出の再生が終わってから出す（「たおした！」を戦闘画面で見せる）。

import type { ActionBody } from '../../game/run.ts'
import { spellsLearnedOnWin } from '../../game/save.ts'
import { INPUT_GUARD_MS, LONG_INPUT_GUARD_MS } from '../effects/playback.ts'
import { type AppState, currentSave, playKey } from './appState.ts'

export type Screen =
  | 'title'
  | 'select'
  | 'create'
  | 'map'
  | 'afterClear'
  | 'interlude'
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
      return state.route
    case 'play': {
      const run = save.run
      if (run === null) return 'map'
      const battle = run.battle
      if (battle === null) return 'interlude'
      if (battle.phase === 'won') {
        // ザコに勝って呪文を覚えていなければ、戦闘画面のまま自動で次へ進む（D31）
        if (playing) return 'battle'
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
    state.spellMenuOpen,
    state.confirmExit,
  ].join(':')
}

/**
 * 場面が切り替わった直後に入力を捨てる時間。呪文を覚えて止まる戦闘の間（ザコの勝利）だけ長くする
 * （自動で進むのに慣れた連打で、呪文の説明を読まずに抜けないように。T4）。
 */
export function inputGuardMs(state: AppState, screen: Screen): number {
  const save = currentSave(state)
  const battle = save?.run?.battle
  const learnedStop =
    screen === 'victory' &&
    save !== null &&
    battle !== null &&
    battle !== undefined &&
    !battle.isBoss &&
    spellsLearnedOnWin(save).length > 0
  return learnedStop ? LONG_INPUT_GUARD_MS : INPUT_GUARD_MS
}

const AUTO_ADVANCE: readonly ActionBody[] = [{ type: 'next' }, { type: 'advance' }]

/**
 * 自動で送る行動（D31）。ザコに勝ち、呪文を覚えておらず、演出を再生し終え（D23 の再生済みの key）、
 * モーダルが閉じているときだけ、次の戦闘へ進む行動を返す。それ以外は null。
 */
export function autoAdvanceOf(state: AppState): readonly ActionBody[] | null {
  const save = currentSave(state)
  if (state.route !== 'play' || state.content.status !== 'ready' || save === null) return null
  if (state.settingsOpen || state.spellMenuOpen || state.confirmExit) return null
  if (state.playedKey !== playKey(save)) return null
  const battle = save.run?.battle
  if (battle === null || battle === undefined) return null
  if (battle.phase !== 'won' || battle.isBoss) return null
  if (spellsLearnedOnWin(save).length > 0) return null
  return AUTO_ADVANCE
}
