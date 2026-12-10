// アプリ（PWA）の画面の判断（M18 の D9）：新しい版の知らせを出すか、iPhone のアプリで移し方の一言を出すか。

import { describe, expect, it } from 'vitest'
import { readyState } from '../../../tests/fixtures/appState.ts'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { enter, veteran } from '../../../tests/fixtures/play.ts'
import type { AppState } from '../state/appState.ts'
import { shouldOfferUpdate, showMoveHint, type UpdateOffer } from './pwaView.ts'

const ctx = fixtureContext('full')
const offer: UpdateOffer = {
  needRefresh: true,
  dismissed: false,
  screen: 'map',
  playing: false,
  panelOpen: false,
}

/** プレイヤーを1人選んで地図にいる状態。run は引数のとおり */
function onMap(withRun: boolean): AppState {
  const base = veteran(100)
  const save = withRun ? enter(base, ctx) : base
  return { ...readyState([save]), currentId: save.id, route: 'map' }
}

describe('shouldOfferUpdate（新しい版の知らせ）', () => {
  it('冒険の外（run がない地図）で、保存が使えて、新しい版が待っていれば出す', () => {
    expect(shouldOfferUpdate(onMap(false), offer)).toBe(true)
  })

  it('プレイヤーを選ぶ前（タイトル・選択・作成）でも出す', () => {
    const state = readyState([])
    for (const screen of ['title', 'select', 'create'] as const) {
      expect(shouldOfferUpdate(state, { ...offer, screen })).toBe(true)
    }
  })

  it('新しい版がない・［あとで］を選んだ・演出の再生中・隠しパネルが開いているときは出さない', () => {
    const state = onMap(false)
    expect(shouldOfferUpdate(state, { ...offer, needRefresh: false })).toBe(false)
    expect(shouldOfferUpdate(state, { ...offer, dismissed: true })).toBe(false)
    expect(shouldOfferUpdate(state, { ...offer, playing: true })).toBe(false)
    expect(shouldOfferUpdate(state, { ...offer, panelOpen: true })).toBe(false)
  })

  it('run が残っていれば、地図でも出さない（design.md 8.10「中断中のエリアがある間は提案しない」）', () => {
    expect(shouldOfferUpdate(onMap(true), offer)).toBe(false)
  })

  it('保存が使えない・書けなかったときは出さない（読み込み直すとメモリだけのプレイヤーが消える）', () => {
    const state = onMap(false)
    expect(shouldOfferUpdate({ ...state, storage: 'unavailable' }, offer)).toBe(false)
    expect(shouldOfferUpdate({ ...state, storage: 'writeFailed' }, offer)).toBe(false)
    expect(shouldOfferUpdate({ ...state, storage: 'loading' }, offer)).toBe(false)
    expect(shouldOfferUpdate({ ...state, failedIds: ['x'] }, offer)).toBe(false)
  })

  it('設定の窓・撤退の確かめ・読み込みの確かめ・画面の切り替えの途中は出さない', () => {
    const state = onMap(false)
    const save = state.players[0]
    if (save === undefined) throw new Error('プレイヤーがいない')
    expect(shouldOfferUpdate({ ...state, settingsOpen: true }, offer)).toBe(false)
    expect(shouldOfferUpdate({ ...state, confirmExit: true }, offer)).toBe(false)
    expect(
      shouldOfferUpdate(
        {
          ...state,
          importState: { kind: 'confirm', incoming: save, current: save, runDropped: false },
        },
        offer,
      ),
    ).toBe(false)
    expect(shouldOfferUpdate({ ...state, transition: { key: 'x', from: null } }, offer)).toBe(false)
  })

  it('冒険の画面（戦闘・勝利・負け・クリア）では出さない', () => {
    const state = onMap(false)
    const screens = [
      'battle',
      'victory',
      'defeat',
      'stageClear',
      'interlude',
      'afterClear',
    ] as const
    for (const screen of screens) {
      expect(shouldOfferUpdate(state, { ...offer, screen })).toBe(false)
    }
  })
})

describe('showMoveHint（iPhone のアプリで、Safari からの移し方）', () => {
  it('iPhone のホーム画面のアプリで、プレイヤーが0人のときだけ出す', () => {
    expect(showMoveHint(true, 0)).toBe(true)
    expect(showMoveHint(true, 1)).toBe(false)
    expect(showMoveHint(false, 0)).toBe(false)
  })
})
