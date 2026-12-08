// 状態から、出す画面を決める（M3 の 2.3・D20・D23）。純粋関数。
// route が play のときだけ run から決める（run が残っていても、マップに「つづきから」を出せるように）。
// 勝利・敗北の画面は、演出の再生が終わってから出す（「たおした！」を戦闘画面で見せる）。

import { type AppState, currentSave } from './appState.ts'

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
      if (battle.phase === 'won') return playing ? 'battle' : 'victory'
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
    state.explanationOpen,
  ].join(':')
}
