// アプリ（PWA）の画面の判断（M18 の D9。design.md 8.10）。純粋関数。

import { type AppState, currentSave } from '../state/appState.ts'
import type { Screen } from '../state/screen.ts'

/** 新しい版の知らせを出してよい画面（冒険の外。戦闘・道中・勝利・クリアの演出の画面では出さない） */
const QUIET_SCREENS: ReadonlySet<Screen> = new Set<Screen>([
  'title',
  'select',
  'create',
  'map',
  'stages',
  'status',
  'zukan',
])

export type UpdateOffer = {
  /** 新しい版の Service Worker が待っている */
  readonly needRefresh: boolean
  /** この起動の間に［あとで］を選んだ */
  readonly dismissed: boolean
  readonly screen: Screen
  /** 演出の再生中 */
  readonly playing: boolean
  /** 大人向けの隠しパネルなど、App の中だけで開く窓が開いている */
  readonly panelOpen: boolean
}

/**
 * 新しい版の知らせ（［新しく する］で読み込み直す）を出すか。
 * - 保存が使えて、書けなかったプレイヤーがないときだけ（メモリにしかないプレイヤーは、読み込み直すと消える。
 *   iPhone では beforeunload が働かず止められない。M18 の計画レビュー）
 * - 今のプレイヤーの冒険（run）がないときだけ（design.md 8.10「中断中のエリアがある間は提案しない」。地図でも run が
 *   残っていれば出さない）
 * - 冒険の外の画面で、演出・設定の窓・撤退の確かめ・読み込みの確かめ・画面の切り替えの途中でないとき
 */
export function shouldOfferUpdate(state: AppState, offer: UpdateOffer): boolean {
  if (!offer.needRefresh || offer.dismissed || offer.playing || offer.panelOpen) return false
  if (state.storage !== 'ready' || state.failedIds.length > 0) return false
  if ((currentSave(state)?.run ?? null) !== null) return false
  if (!QUIET_SCREENS.has(offer.screen)) return false
  return (
    !state.settingsOpen &&
    !state.confirmExit &&
    state.importState === null &&
    state.deletion === null &&
    state.transition === null
  )
}

/**
 * iPhone のホーム画面のアプリで、プレイヤーが0人のときに、Safari からデータを移す方法の一言を出すか（大人向けの欄）。
 * iPhone ではアプリと Safari で保存場所が別なので、子どもが1人で開いて新しいプレイヤーで始める前に、大人が気づけるように。
 * Android（アプリとブラウザで保存が同じ）とブラウザのタブでは出さない
 */
export function showMoveHint(iosStandalone: boolean, playerCount: number): boolean {
  return iosStandalone && playerCount === 0
}
