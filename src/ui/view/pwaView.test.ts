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
  saving: false,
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

  it('冒険の続きが残っていても、地図とステージ一覧では保存が終われば出す', () => {
    const state = onMap(true)
    for (const screen of ['map', 'stages'] as const) {
      const update = { ...offer, screen }
      expect(shouldOfferUpdate(state, { ...update, saving: true })).toBe(false)
      expect(shouldOfferUpdate({ ...state, storage: 'writeFailed' }, update)).toBe(false)
      expect(shouldOfferUpdate({ ...state, settingsOpen: true }, update)).toBe(false)
      expect(shouldOfferUpdate(state, update)).toBe(true)
    }
  })

  it('冒険の続きが残っているときは、地図とステージ一覧以外では出さない', () => {
    const state = onMap(true)
    for (const screen of ['title', 'select', 'create', 'status', 'zukan', 'battle'] as const) {
      expect(shouldOfferUpdate(state, { ...offer, screen })).toBe(false)
    }
  })

  it('冒険の続きがなくても、保存中は出さない', () => {
    expect(shouldOfferUpdate(onMap(false), { ...offer, saving: true })).toBe(false)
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
    const finished = { ...onMap(true), transition: { key: 'x', from: null }, playedKey: 'x' }
    expect(shouldOfferUpdate(finished, { ...offer, playing: true })).toBe(false)
    expect(shouldOfferUpdate(finished, offer)).toBe(true)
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
