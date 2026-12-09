// 画面の切り替えの演出（M10 の実機の指摘、2026-12-09）。どの画面からどの画面へ行くかで、演出の種類を決める。純粋関数。
// 演出は2段：今の画面を覆う（cover）→ 状態を変える → 新しい画面を見せる（reveal）。
// 戦闘と道中どうしの切り替えは、演出の再生（道中の歩き・出会い・戦闘の演出）が受け持つので、ここでは何もしない。

import type { Screen } from '../state/screen.ts'

export type TransitionKind =
  /** 地図 → エリア：目印に向かって近づき、まわりから暗くなる。中では、奥へ進むように開ける */
  | 'enter'
  /** エリア → 地図：暗くなり、地図はそのエリアの目印から引いて見わたす */
  | 'exit'
  /** タイトル → 地図：光に包まれ、空から地図へ降りる */
  | 'depart'
  /** 地図 → 図鑑・ステータス：ページが下から上がってくる */
  | 'open'
  /** 図鑑・ステータス → 地図：ページが下へ下がって閉じる */
  | 'close'
  /** そのほか：暗くして明ける */
  | 'fade'
  /** ボスを倒した後のクリアの画面：白い光から明ける */
  | 'flash'

export type TransitionTiming = {
  /** 覆う長さ（ミリ秒）。0 なら覆わずに、すぐ切り替える */
  readonly cover: number
  /** 見せる長さ（ミリ秒） */
  readonly reveal: number
}

/** 演出の長さ。CSS は、この長さを --tx-ms で受け取る */
export const TRANSITION_MS: Readonly<Record<TransitionKind, TransitionTiming>> = {
  enter: { cover: 620, reveal: 560 },
  exit: { cover: 340, reveal: 640 },
  depart: { cover: 420, reveal: 680 },
  open: { cover: 170, reveal: 320 },
  close: { cover: 220, reveal: 260 },
  fade: { cover: 240, reveal: 320 },
  flash: { cover: 0, reveal: 560 },
}

/** 動きを減らす設定のとき：覆わずに切り替え、短く明けるだけ（opacity だけ） */
export const REDUCED_REVEAL_MS = 200

const PLAY_SCREENS: readonly Screen[] = ['interlude', 'battle', 'victory', 'defeat', 'stageClear']
const MAP_SCREENS: readonly Screen[] = ['map', 'afterClear']
const MENU_SCREENS: readonly Screen[] = ['title', 'select', 'create']
const BOOK_SCREENS: readonly Screen[] = ['status', 'zukan']

const isPlay = (s: Screen) => PLAY_SCREENS.includes(s)
const isMap = (s: Screen) => MAP_SCREENS.includes(s)

/** from から to へ切り替わるときの演出（なければ null） */
export function transitionFor(from: Screen, to: Screen): TransitionKind | null {
  if (from === to) return null
  if (isMap(from) && isMap(to)) return null
  // 地図 → ステージ一覧は入り口に寄り、戻るときは引く（M13 の D4）。一覧 → ステージは奥へ進む
  if (isMap(from) && to === 'stages') return 'enter'
  if (from === 'stages' && isMap(to)) return 'exit'
  if (isPlay(from) && to === 'stages') return 'fade'
  if (isPlay(from) && isPlay(to)) {
    if (to === 'victory') return 'flash'
    if (to === 'stageClear') return 'fade'
    if (to === 'defeat') return 'fade'
    if (from === 'victory' || from === 'defeat') return 'fade'
    return null
  }
  if (isPlay(to)) return 'enter'
  if (isPlay(from)) return isMap(to) ? 'exit' : 'fade'
  if (MENU_SCREENS.includes(from) && isMap(to)) return 'depart'
  if (isMap(from) && BOOK_SCREENS.includes(to)) return 'open'
  if (BOOK_SCREENS.includes(from) && isMap(to)) return 'close'
  return 'fade'
}

/**
 * ボタンで切り替わるとき、今の画面を覆う演出の種類（覆わないなら null）。
 * ゲームの中の画面どうし（答える → 勝ちの画面など）は、演出の再生の後で切り替わるので覆わない
 * （押した時点の予想と、実際に出る画面がずれるため）。
 */
export function coverKind(from: Screen, to: Screen): TransitionKind | null {
  const kind = transitionFor(from, to)
  if (kind === null || TRANSITION_MS[kind].cover === 0) return null
  if (isPlay(from) && isPlay(to)) return null
  return kind
}
